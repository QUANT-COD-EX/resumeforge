export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001'}/api/ats-analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });

    if (!response.ok) throw new Error(`Status ${response.status}`);
    const data = await response.json();
    return res.json(data);
  } catch (err) {
    console.error('ATS analysis proxy error:', err);
    return res.status(503).json({ error: 'ATS analysis service unavailable' });
  }
}