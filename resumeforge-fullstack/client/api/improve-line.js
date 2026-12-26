import { callLLM } from '../server/ai.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const bulletText = (req.body?.bulletText || '').trim();
  const roleContext = req.body?.roleContext || '';

  if (!bulletText) {
    return res.json({ improvedBullet: '' });
  }

  const prompt = `Rewrite the bullet in at most 25 words. Preserve the facts. Use only metrics provided in the original bullet.
Context: ${roleContext}
Original: "${bulletText}"
Return ONLY valid JSON:
{
  "improvedBullet": "<rewritten bullet>"
}`;

  const aiResult = await callLLM('rewrite', prompt);
  if (aiResult && aiResult.improvedBullet) {
    return res.json(aiResult);
  }

  return res.status(503).json({ error: 'Writing service unavailable' });
}
