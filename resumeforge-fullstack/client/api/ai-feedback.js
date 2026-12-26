import { callLLM } from '../server/ai.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const resumeData = req.body?.resumeData || {};
  const personal = resumeData.personal || {};
  const experience = resumeData.experience || [];
  const projects = resumeData.projects || [];
  const skills = resumeData.skills || {};

  const prompt = `You are a strict, senior technical recruiter and hiring manager at a top-tier tech company.
Analyze this candidate's resume data in depth and return an honest, highly actionable critique.

Candidate Profile:
- Name: ${personal.fullName || 'Candidate'}
- Title: ${personal.title || 'Not specified'}
- Summary: ${personal.summary || 'None provided'}
- Experience (${experience.length} roles): ${JSON.stringify(experience.map((e) => ({ role: e.role, company: e.company, bullets: e.bullets })))}
- Projects (${projects.length} projects): ${JSON.stringify(projects.map((p) => ({ name: p.name, tech: p.techStack, bullets: p.bullets })))}
- Technical Skills: ${(skills.technical || []).join(', ')}

Return strictly valid JSON with this exact schema:
{
  "score": <number between 5.0 and 9.5 based on impact, metrics, formatting, and ATS readiness>,
  "strengths": [
    "<detailed bullet about a genuine strength in their background, metrics, or technologies>",
    "<another specific strength>"
  ],
  "weaknesses": [
    "<specific, constructive critique about what is missing, vague bullets, or lack of metrics>",
    "<another concrete weakness>"
  ],
  "improvements": [
    "<specific action item candidate should take immediately>",
    "<action item 2>",
    "<action item 3>"
  ]
}`;

  const aiResult = await callLLM('feedback', prompt);

  if (aiResult) {
    return res.json(aiResult);
  }

  return res.json(feedbackFallback(resumeData));
}

export function feedbackFallback(resumeData) {
  const { personal = {}, experience = [], projects = [], skills = {} } = resumeData;
  const techSkills = skills.technical || [];
  const allBullets = [
    ...experience.flatMap((e) => e.bullets || []),
    ...projects.flatMap((p) => p.bullets || [])
  ];
  const hasNumbers = allBullets.some((b) => /\d+%|\d+x|\d+\+|\$\d+|\b\d+\b/.test(b));
  const hasActionVerbs = allBullets.some((b) => /^(architected|engineered|spearheaded|developed|optimized|implemented|deployed|built)/i.test(b.trim()));

  let calculatedScore = 6.2;
  if (techSkills.length >= 6) calculatedScore += 0.8;
  if (hasNumbers) calculatedScore += 1.2;
  if (hasActionVerbs) calculatedScore += 0.6;
  if (experience.length >= 2 || projects.length >= 2) calculatedScore += 0.6;
  calculatedScore = Math.min(9.4, Math.max(5.5, Number(calculatedScore.toFixed(1))));

  const strengths = [];
  if (techSkills.length > 0) {
    strengths.push(`Technical catalog showcases ${techSkills.length} core technologies (${techSkills.slice(0, 4).join(', ')}).`);
  }
  if (experience.length > 0) {
    strengths.push(`Clear chronological career progression aligned with ${personal.title || 'software engineering'}.`);
  } else {
    strengths.push('Clean visual hierarchy optimized for modern ATS parsers.');
  }
  if (hasNumbers) {
    strengths.push('Includes quantitative benchmarks and numerical impact across key bullet points.');
  }

  const weaknesses = [];
  if (!hasNumbers) {
    weaknesses.push('Several experience and project bullets lack quantifiable impact (e.g., % latency reduction, user volume, throughput).');
  }
  if (techSkills.length < 8) {
    weaknesses.push('Technical skills list is relatively lean; consider expanding with testing frameworks and cloud tools.');
  }
  if (!personal.summary || personal.summary.length < 80) {
    weaknesses.push('Professional summary does not clearly state target role, years of experience, or primary value proposition.');
  }

  const improvements = [
    `Format every bullet point using Google's XYZ formula: "Accomplished [X], measured by [Y], by doing [Z]".`,
    'Feature 1-2 end-to-end full-stack projects showcasing architecture complexity.',
    'Run the Tailor to JD tool to inject role-specific keywords prior to final PDF export.'
  ];

  return {
    score: calculatedScore,
    provider: 'Local checks',
    strengths: strengths.slice(0, 3),
    weaknesses: weaknesses.slice(0, 3),
    improvements
  };
}
