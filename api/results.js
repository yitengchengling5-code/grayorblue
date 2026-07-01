import { Redis } from '@upstash/redis';

const KEY = 'submissions';
const MAX_STORED = 5000;

// Redis.fromEnv() は UPSTASH_REDIS_REST_URL と UPSTASH_REDIS_REST_TOKEN を
// 環境変数から自動で読む。Vercel Marketplace で Upstash Redis を入れると
// これらが自動注入されるので、追加設定なしで動く。
const redis = Redis.fromEnv();

function isValidPoints(points) {
  if (!Array.isArray(points) || points.length === 0) return false;
  return points.every(function (p) {
    return p && typeof p.L === 'number' && typeof p.boundary === 'number' &&
      p.L >= 0 && p.L <= 100 && p.boundary >= 0 && p.boundary <= 100;
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (req.method === 'POST') {
      const points = req.body && req.body.points;
      if (!isValidPoints(points)) {
        return res.status(400).json({ error: 'invalid points' });
      }
      await redis.lpush(KEY, JSON.stringify(points));
      await redis.ltrim(KEY, 0, MAX_STORED - 1);
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'GET') {
      const raw = await redis.lrange(KEY, 0, -1);
      const submissions = (raw || [])
        .map(function (entry) {
          try {
            // @upstash/redis は JSON っぽい文字列を自動デシリアライズすることが
            // あるので、既に配列ならそのまま、文字列なら JSON.parse する。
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
  } catch (err) {
    console.error('api/results error:', err);
    return res.status(500).json({ error: 'server error', detail: String(err && err.message || err) });
  }
}
