import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { callLLM } from './ai.js'
import feedback from '../api/ai-feedback.js'
import rewrite from '../api/improve-line.js'
import tailor from '../api/tailor-resume.js'
import parse from '../api/parse-resume.js'
import ats from '../api/ats-analysis.js'

const bullet = { improvedBullet: 'Designed navigation.' }
const answer = (data, gemini = false) => {
  const text = JSON.stringify(data)
  return Response.json(gemini ? { candidates: [{ content: { parts: [{ text }] } }] }
    : { choices: [{ message: { content: text } }] })
}
const calls = []
let responses
beforeEach(t => {
  calls.length = 0
  responses = []
  const env = process.env
  process.env = { ...env, GROQ_API_KEY: 'groq-test', GEMINI_API_KEY: 'gemini-test', AI_PRIMARY_PROVIDER: 'groq',
    GROQ_MODEL: '', GEMINI_MODEL: '' }
  t.after(() => { process.env = env })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const body = JSON.parse(options.body)
    calls.push({ url, ...options, body })
    const next = responses.shift()
    if (next instanceof Error) throw next
    return next
  })
})

async function invoke(handler) {
  const req = { method: 'POST', body: { resumeData: {}, bulletText: 'Built navigation',
    jobDescription: 'UI engineer', resumeText: 'Taylor Morgan, software engineer' } }
  const res = { status(code) { this.code = code; return this }, json(data) { this.data = data } }
  await handler(req, res)
  return res
}

for (const [handler, expected] of [
  [feedback, { score: 8, strengths: [], weaknesses: [], improvements: ['Explain the project.'] }],
  [rewrite, bullet],
  [tailor, { matchScore: 0, tailoredSummary: 'Designer', missingSkills: [], missingKeywords: [], quickWins: [] }],
  [parse, { personal: { fullName: 'Taylor Morgan' } }],
  [ats, { overallScore: 70, sectionScores: { skills: 70 }, atsChecks: { contactInfo: { score: 90 } } }]
]) {
  test('invalid Groq response falls through to Gemini for ' + Object.keys(expected)[0], async () => {
    responses.push(answer({ unrelated: true }), answer(expected, true))
    const { data } = await invoke(handler)
    assert.match(data.provider, /^Gemini/)
    assert.equal(calls.length, 2)
    assert.equal(calls[0].body.model, 'openai/gpt-oss-120b')
    assert.equal(calls[0].headers.Authorization, 'Bearer groq-test')
    assert.equal(calls[1].headers['x-goog-api-key'], 'gemini-test')
    assert.ok(!calls[1].url.includes('gemini-test'))
  })
}

test('Gemini first with a rate limit uses Groq and stops after success', async () => {
  process.env.AI_PRIMARY_PROVIDER = 'gemini'
  responses.push(new Response('', { status: 429 }), answer(bullet))
  assert.match((await callLLM('rewrite', 'prompt')).provider, /^Groq/)
  assert.equal(calls.length, 2)
  assert.match(calls[0].url, /googleapis/)
})

test('timeout and malformed JSON fall through to a second Groq model', async () => {
  responses.push(new DOMException('timeout', 'TimeoutError'), new Response('{'), answer(bullet))
  assert.match((await callLLM('rewrite', 'prompt')).provider, /llama/)
  assert.equal(calls.length, 3)
  assert.ok(calls.every(c => c.signal instanceof AbortSignal))
})

test('skips missing keys and does not retry unauthorized credentials', async () => {
  process.env.GEMINI_API_KEY = 'your_gemini_api_key_here'
  responses.push(new Response('private provider error', { status: 401 }))
  const result = await invoke(rewrite)
  assert.equal(result.code, 503)
  assert.equal(calls.length, 1)
  assert.doesNotMatch(JSON.stringify(result.data), /private|groq-test/)
})

test('Gemini alone works and no keys use local checks without network calls', async () => {
  delete process.env.GROQ_API_KEY
  responses.push(answer(bullet, true))
  assert.equal((await invoke(rewrite)).data.improvedBullet, bullet.improvedBullet)
  delete process.env.GEMINI_API_KEY
  assert.equal((await invoke(feedback)).data.provider, 'Local checks')
  assert.equal((await invoke(tailor)).code, 503)
  assert.equal(calls.length, 1)
})
