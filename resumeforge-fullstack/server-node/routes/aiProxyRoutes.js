import express from 'express';
import feedback, { feedbackFallback } from '../../client/api/ai-feedback.js';
import rewrite from '../../api/improve-line.js';
import tailor from '../../api/tailor-resume.js';
import analyze from '../../api/ats-analysis.js';
import parseResume from '../../api/parse-resume.js';

const router = express.Router();
router.post('/parse-resume', parseResume);
const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://127.0.0.1:8000';

async function forwardToPython(endpoint, payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 27000);
  try {
    const response = await fetch(`${PYTHON_SERVICE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (response.status === 503) return null;
    if (!response.ok) throw new Error(`Status ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

// If Python isn't running, use the same routes as the serverless deployment.
// A 503 means Python already tried the configured providers. Avoid billing duplicate calls.
for (const [route, endpoint, local] of [
  ['/ai-feedback', '/ai/feedback', feedback],
  ['/improve-line', '/ai/improve-line', rewrite],
  ['/tailor-resume', '/ai/tailor-resume', tailor],
  ['/ats-analysis', '/ai/ats-analysis', analyze]
]) {
  router.post(route, async (req, res, next) => {
    try {
      const data = await forwardToPython(endpoint, req.body);
      if (data) return res.json(data);
      if (route === '/ai-feedback') return res.json(feedbackFallback(req.body?.resumeData || {}));
      return res.status(503).json({ error: 'AI service unavailable' });
    } catch {
      return local(req, res).catch(next);
    }
  });
}

router.post('/export-docx', async (req, res) => {
  try {
    const response = await fetch(`${PYTHON_SERVICE_URL}/ai/export-docx`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    if (!response.ok) throw new Error('Python DOCX error');
    const buffer = Buffer.from(await response.arrayBuffer());
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', 'attachment; filename="ResumeForge.docx"');
    return res.send(buffer);
  } catch {
    const { default: exportLocal } = await import('../../client/api/export-docx.js');
    return exportLocal(req, res);
  }
});

export default router;
