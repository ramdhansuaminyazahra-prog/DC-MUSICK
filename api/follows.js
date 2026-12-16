import supabase from '../lib/db-client.js';
import { requireUser } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const { data: rows, error } = await supabase
        .from('follows')
        .select('artist_id, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const ids = (rows || []).map((r) => r.artist_id);

      if (req.query.details) {
        let artists = [];
        if (ids.length) {
          const { data, error: aErr } = await supabase
            .from('artists')
            .select('id,name,genre,hue,hue2,monthly_listeners')
            .in('id', ids);
          if (aErr) throw aErr;
          const byId = Object.fromEntries((data || []).map((a) => [a.id, a]));
          artists = ids.map((i) => byId[i]).filter(Boolean);
        }
        return res.status(200).json({ ids, artists });
      }
      return res.status(200).json({ ids });
    }

    const artistId = req.body?.artistId;
    if (!artistId) return res.status(400).json({ error: 'artistId wajib diisi' });

    if (req.method === 'POST') {
      const { data: existing, error: eErr } = await supabase
        .from('follows')
        .select('id')
        .eq('user_id', user.id)
        .eq('artist_id', artistId);
      if (eErr) throw eErr;
      if (existing && existing.length) return res.status(200).json({ ok: true });
      const { error } = await supabase.from('follows').insert({ user_id: user.id, artist_id: artistId });
      if (error) throw error;
      return res.status(201).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      const { error } = await supabase.from('follows').delete().eq('user_id', user.id).eq('artist_id', artistId);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
