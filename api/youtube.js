import { requireUser } from '../lib/_auth.js';

const decode = (s) => String(s || '')
  .replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>');

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;
    if (req.method !== 'GET') return res.status(405).json({ error: 'Metode tidak diizinkan' });

    const q = String(req.query.q || '').trim().slice(0, 100);
    if (!q) return res.status(400).json({ error: 'Kata kunci kosong' });

    const key = process.env.YOUTUBE_API_KEY;
    if (!key) return res.status(503).json({ error: 'YouTube belum dikonfigurasi di server' });

    const params = new URLSearchParams({
      part: 'snippet', type: 'video', videoCategoryId: '10',
      maxResults: '20', safeSearch: 'moderate', q: q, key: key,
    });
    const r = await fetch('https://www.googleapis.com/youtube/v3/search?' + params);
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: (d.error && d.error.message) || 'Gagal memuat YouTube' });

    const items = (d.items || []).filter((v) => v.id && v.id.videoId).map((v) => ({
      id: 'yt:' + v.id.videoId,
      youtube_id: v.id.videoId,
      title: decode(v.snippet.title),
      artist: { name: decode(v.snippet.channelTitle) },
      thumb: (v.snippet.thumbnails.medium || v.snippet.thumbnails.default).url,
    }));
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.status(200).json(items);
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
