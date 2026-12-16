import supabase from '../lib/db-client.js';
import { requireUser, withArtists } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const { data: rows, error } = await supabase
        .from('history')
        .select('track_id, played_at')
        .eq('user_id', user.id)
        .order('played_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      const ids = [...new Set((rows || []).map((r) => r.track_id))].slice(0, 12);
      let tracks = [];
      if (ids.length) {
        const { data: tRows, error: tErr } = await supabase.from('tracks').select('*').in('id', ids);
        if (tErr) throw tErr;
        const withA = await withArtists(tRows || []);
        const byId = Object.fromEntries(withA.map((t) => [t.id, t]));
        tracks = ids.map((id) => byId[id]).filter(Boolean);
      }
      return res.status(200).json(tracks);
    }

    if (req.method === 'POST') {
      const trackId = req.body?.trackId;
      if (!trackId) return res.status(400).json({ error: 'trackId wajib diisi' });
      const { error } = await supabase.from('history').insert({ user_id: user.id, track_id: trackId });
      if (error) throw error;
      const { data: track, error: tErr } = await supabase.from('tracks').select('plays').eq('id', trackId).maybeSingle();
      if (tErr) throw tErr;
      if (track) {
        await supabase.from('tracks').update({ plays: (track.plays || 0) + 1 }).eq('id', trackId);
      }
      return res.status(201).json({ ok: true });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
