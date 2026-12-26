import { callLLM } from '../server/ai.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const prompt = `Review this resume for applicant tracking systems. Report only supported observations.
Return JSON with overallScore (0-100), grade, sectionScores (numeric scores for personalInfo, professionalSummary,
experience, projects, education, skills, achievements and certifications), atsChecks (objects with score and issues
for keywordDensity, formatCompatibility, sectionCompleteness, actionVerbUsage, quantifiableMetrics and contactInfo),
strengths and criticalIssues as string arrays, recommendedFixes as objects with priority, section, issue and example,
and keywordGaps grouped by role. Resume: ${JSON.stringify(req.body?.resumeData || {})}`
  const result = await callLLM('ats', prompt)
  if (!result) return res.status(503).json({ error: 'ATS analysis unavailable' })
  return res.json(result)
}
