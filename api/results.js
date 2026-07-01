import { kv } from '@vercel/kv';

const KEY = 'submissions';
const MAX_STORED = 5000;

function isValidPoints(points) {
  if (!Array.isArray(points) || points.length === 0) return false;
  return points.every(function (p) {
    return p && typeof p.L === 'number' && typeof p.boundary === 'number' &&
      p.L >= 0 && p.L <= 100 && p.boundary >= 0 && p.boundary <= 100;
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    const points = req.body && req.body.points;
    if (!isValidPoints(points)) {
      return res.status(400).json({ error: 'invalid points' });
    }
    await kv.lpush(KEY, JSON.stringify(points));
    await kv.ltrim(KEY, 0, MAX_STORED - 1);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'GET') {
    const raw = await kv.lrange(KEY, 0, -1);
    const submissions = (raw || [])
      .map(function (entry) {
        try {
          const parsed = typeof entry === 'string' ? JSON.parse(entry) : entry;
          return isValidPoints(parsed) ? parsed : null;
        } catch (e) {
          return null;
        }
      })
      .filter(function (v) { return v !== null; });
    return res.status(200).json({ submissions: submissions });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'method not allowed' });
}

