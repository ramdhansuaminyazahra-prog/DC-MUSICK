import supabase from '../lib/db-client.js';
import { requireUser, withArtists } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const { data: likes, error } = await supabase
        .from('likes')
        .select('track_id, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const ids = (likes || []).map((l) => l.track_id);
      let tracks = [];
      if (ids.length) {
        const { data: rows, error: tErr } = await supabase.from('tracks').select('*').in('id', ids);
        if (tErr) throw tErr;
        const withA = await withArtists(rows || []);
        const byId = Object.fromEntries(withA.map((t) => [t.id, t]));
        tracks = ids.map((id) => byId[id]).filter(Boolean);
      }
      return res.status(200).json({ ids, tracks });
    }

    const trackId = req.body?.trackId;
    if (!trackId) return res.status(400).json({ error: 'trackId wajib diisi' });

    if (req.method === 'POST') {
      const { data: existing, error: eErr } = await supabase
        .from('likes')
        .select('id')
        .eq('user_id', user.id)
        .eq('track_id', trackId);
      if (eErr) throw eErr;
      if (existing && existing.length) return res.status(200).json({ ok: true });
      const { error } = await supabase.from('likes').insert({ user_id: user.id, track_id: trackId });
      if (error) throw error;
      return res.status(201).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      const { error } = await supabase.from('likes').delete().eq('user_id', user.id).eq('track_id', trackId);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
