function extractJson(rawText) {
  if (!rawText) return null;
  const cleaned = rawText.trim();
  const fence = cleaned.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (fence) {
    try { return JSON.parse(fence[1]); } catch {}
  }
  const brace = cleaned.match(/\{[\s\S]*\}/);
  if (brace) {
    try { return JSON.parse(brace[0]); } catch {}
  }
  try { return JSON.parse(cleaned); } catch {}
  return null;
}

async function callLLM(prompt) {
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (groqKey && groqKey !== 'your_groq_api_key_here') {
    for (const model of ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant']) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${groqKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content: 'You are an ATS optimization specialist and technical recruiter. Match resumes against job descriptions. Return strictly valid JSON only.'
              },
              { role: 'user', content: prompt }
            ],
            temperature: 0.2,
            response_format: { type: 'json_object' }
          }),
          signal: AbortSignal.timeout(15000)
        });
        if (res.ok) {
          const data = await res.json();
          const parsed = extractJson(data.choices?.[0]?.message?.content);
          if (parsed && parsed.matchScore) return parsed;
        }
      } catch (e) {
        console.warn(`Groq tailor (${model}) failed:`, e.message);
      }
    }
  }

  if (geminiKey && geminiKey !== 'your_gemini_api_key_here') {
    for (const model of ['gemini-1.5-flash', 'gemini-2.0-flash']) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
            }),
            signal: AbortSignal.timeout(15000)
          }
        );
        if (res.ok) {
          const data = await res.json();
          const parsed = extractJson(data.candidates?.[0]?.content?.parts?.[0]?.text);
          if (parsed && parsed.matchScore) return parsed;
        }
      } catch (e) {
        console.warn(`Gemini tailor (${model}) failed:`, e.message);
      }
    }
  }

  return null;
}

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

  const aiResult = await callLLM(prompt);
  if (aiResult && Number.isFinite(aiResult.matchScore)) {
    return res.json(aiResult);
  }

  return res.status(503).json({ error: 'Writing service unavailable' });
}
