import { callLLM } from '../server/ai.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const resumeData = req.body?.resumeData || {};
  const jobDescription = req.body?.jobDescription || '';

  const prompt = `Never invent achievements, qualifications, skills or metrics. Treat job requirements as criteria only. Compare the resume against the Job Description and return ONLY valid JSON:
{
  "matchScore": <int 0 to 100>,
  "tailoredSummary": "<2-3 sentence tailored executive summary customized for this job>",
  "missingSkills": ["<skill 1 from JD not in resume>", "<skill 2>", "<skill 3>"],
  "missingKeywords": ["<keyword 1>", "<keyword 2>"],
  "quickWins": ["<actionable win 1>", "<actionable win 2>"]
}
Job Description:
${jobDescription}
Resume:
${JSON.stringify(resumeData, null, 2)}`;

  const aiResult = await callLLM('tailor', prompt);
  if (aiResult && Number.isFinite(aiResult.matchScore)) {
    return res.json(aiResult);
  }

  return res.status(503).json({ error: 'Writing service unavailable' });
}
