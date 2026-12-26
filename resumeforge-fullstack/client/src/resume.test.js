import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeResume } from './defaultData.js'
import { useCompletion } from './hooks/useCompletion.js'
import { Packer } from 'docx'
import { createResumeDocument } from './utils/exportDocx.js'

test('empty entries and optional sections do not inflate core progress', () => {
  const data = normalizeResume({ personal: { fullName: ' ' }, education: [{}], achievements: [{ title: 'Award' }] })
  const { completed, sections } = useCompletion(data)
  assert.equal(completed, 0)
  assert.equal(sections[5], true)
})

test('progress checks every entry and accepts either contact method', () => {
  const data = normalizeResume({
    personal: { fullName: 'Morgan', phone: '555' },
    education: [{}, { institution: 'College' }], skills: { tools: ['Git'] },
    experience: [{ company: 'Studio' }], projects: [{ name: 'Portfolio' }]
  })
  assert.equal(useCompletion(data).percent, 100)
  assert.deepEqual(data.experience[0].bullets, [])
  assert.equal(data.meta.template, 'modern')
})

test('Word export creates a ZIP package with a Word document part', async () => {
  const data = normalizeResume({ personal: { fullName: 'Morgan & Lee' } })
  const doc = createResumeDocument(data)
  const buffer = await Packer.toBuffer(doc)
  assert.equal(buffer.subarray(0, 2).toString(), 'PK')
  assert.ok(buffer.includes('word/document.xml'))
})
