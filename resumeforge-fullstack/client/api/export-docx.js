import { Packer } from 'docx'
import { createResumeDocument } from '../src/utils/exportDocx.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  try {
    const document = createResumeDocument(req.body.resumeData)
    const buffer = await Packer.toBuffer(document)
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    res.setHeader('Content-Disposition', 'attachment; filename="ResumeForge.docx"')
    return res.send(buffer)
  } catch {
    return res.status(400).json({ error: 'Could not create a Word document from this resume' })
  }
}
