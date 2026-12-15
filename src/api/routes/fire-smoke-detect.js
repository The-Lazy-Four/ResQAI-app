import express from 'express';

const router = express.Router();
const inferenceUrl = process.env.FIRE_SMOKE_SERVICE_URL || 'http://127.0.0.1:8000/detect';

router.post('/detect', async (req, res) => {
  const { image_b64 } = req.body || {};
  if (typeof image_b64 !== 'string' || !image_b64) return res.status(400).json({ error: 'image_b64 required' });
  if (image_b64.length > 8_000_000) return res.status(413).json({ error: 'Frame exceeds 6 MB limit' });
  try {
    const upstream = await fetch(inferenceUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image_b64 }), signal: AbortSignal.timeout(15000) });
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch (error) {
    console.error('[FireSmokeDetect]', error.message);
    return res.status(502).json({ error: 'Fire/smoke inference service unavailable' });
  }
});

export default router;
