// Server only. A failed provider must leave time for the other key to work.
const timeoutMs = 8000
const text = value => typeof value === 'string' && value.trim().length > 0
const strings = values => Array.isArray(values) && values.every(text)
const score = (value, max) => Number.isFinite(value) && value >= 0 && value <= max
const object = value => value && typeof value === 'object' && !Array.isArray(value)

function valid(task, data) {
  if (!object(data) || data.error) return false
  switch (task) {
    case 'feedback':
      return score(data.score, 10) && strings(data.strengths) && strings(data.weaknesses) &&
        strings(data.improvements) && data.improvements.length > 0
    case 'rewrite':
      return text(data.improvedBullet)
    case 'tailor':
      return score(data.matchScore, 100) && text(data.tailoredSummary) &&
        ['missingSkills', 'missingKeywords', 'quickWins'].every(key => strings(data[key]))
    case 'ats':
      return score(data.overallScore, 100) && object(data.sectionScores) &&
        Object.keys(data.sectionScores).length > 0 && Object.values(data.sectionScores).every(n => score(n, 100)) &&
        object(data.atsChecks) && Object.keys(data.atsChecks).length > 0
    case 'parse':
      return text(data.personal?.fullName) && !/^(full name|applicant name)$/i.test(data.personal.fullName.trim()) &&
        ['education', 'experience', 'projects', 'achievements', 'certifications'].every(key =>
          data[key] == null || (Array.isArray(data[key]) && data[key].every(object)))
    default:
      return false
  }
}

function credentials(name) {
  const value = process.env[name]?.trim()
  return value && !/^your_.*_here$/i.test(value) ? value : null
}

function providers() {
  const groq = credentials('GROQ_API_KEY')
  const gemini = credentials('GEMINI_API_KEY')
  const first = { name: 'Groq', key: groq, model: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b' }
  const second = { name: 'Gemini', key: gemini, model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite' }
  const order = [first, second]
  if (process.env.AI_PRIMARY_PROVIDER?.trim().toLowerCase() === 'gemini') order.reverse()
  if (first.model !== 'llama-3.3-70b-versatile') order.push({ ...first, model: 'llama-3.3-70b-versatile' })
  return order.filter(provider => provider.key)
}

function request({ name, key, model }, prompt, pdfBase64) {
  const headers = { 'Content-Type': 'application/json' }
  let body, url
  if (name === 'Gemini') {
    url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent'
    headers['x-goog-api-key'] = key
    const parts = [{ text: prompt }]
    if (pdfBase64) parts.push({ inlineData: { mimeType: 'application/pdf', data: pdfBase64 } })
    body = { contents: [{ parts }], generationConfig: { responseMimeType: 'application/json' } }
  } else {
    url = 'https://api.groq.com/openai/v1/chat/completions'
    headers.Authorization = 'Bearer ' + key
    body = {
      model, messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      ...(model.startsWith('openai/gpt-oss-') && { reasoning_effort: 'low' })
    }
  }
  return fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) })
}

export async function callLLM(task, prompt, { pdfBase64, pdfOnly = false } = {}) {
  const disabled = new Set()
  for (const provider of providers()) {
    if (disabled.has(provider.name) || (pdfOnly && provider.name !== 'Gemini')) continue
    try {
      const response = await request(provider, prompt, pdfBase64)
      if (!response.ok) {
        if (response.status === 401) disabled.add(provider.name)
        await response.body?.cancel()
        continue
      }
      const payload = await response.json()
      const raw = provider.name === 'Groq'
        ? payload.choices?.[0]?.message?.content
        : payload.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => part.text).join('')
      if (!text(raw)) continue
      const data = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1))
      if (valid(task, data)) return { ...data, provider: provider.name + ' · ' + provider.model }
    } catch {
      // Never expose provider error bodies, request contents or keys.
      continue
    }
  }
  return null
}
