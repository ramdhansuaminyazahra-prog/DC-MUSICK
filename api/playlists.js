import supabase from '../lib/db-client.js';
import { requireUser, ensureProfile, withArtists } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { id, mine } = req.query;

      if (id) {
        const { data: playlist, error } = await supabase.from('playlists').select('*').eq('id', id).maybeSingle();
        if (error) throw error;
        if (!playlist) return res.status(404).json({ error: 'Playlist tidak ditemukan' });
        const { data: items, error: iErr } = await supabase
          .from('playlist_tracks')
          .select('track_id, position')
          .eq('playlist_id', id)
          .order('position', { ascending: true });
        if (iErr) throw iErr;
        const trackIds = (items || []).map((i) => i.track_id);
        let tracks = [];
        if (trackIds.length) {
          const { data: rows, error: tErr } = await supabase.from('tracks').select('*').in('id', trackIds);
          if (tErr) throw tErr;
          const withA = await withArtists(rows || []);
          const byId = Object.fromEntries(withA.map((t) => [t.id, t]));
          tracks = trackIds.map((tid) => byId[tid]).filter(Boolean);
        }
        return res.status(200).json({ ...playlist, tracks });
      }

      let query = supabase.from('playlists').select('*').order('created_at', { ascending: false });
      if (mine) {
        const user = await requireUser(req, res);
        if (!user) return;
        query = query.eq('owner_id', user.id);
      } else {
        query = query.eq('is_public', true);
      }
      const { data: lists, error: lErr } = await query;
      if (lErr) throw lErr;

      const listIds = (lists || []).map((l) => l.id);
      const counts = {};
      if (listIds.length) {
        const { data: rows, error: cErr } = await supabase
          .from('playlist_tracks')
          .select('playlist_id')
          .in('playlist_id', listIds);
        if (cErr) throw cErr;
        (rows || []).forEach((r) => { counts[r.playlist_id] = (counts[r.playlist_id] || 0) + 1; });
      }
      return res.status(200).json((lists || []).map((l) => ({ ...l, track_count: counts[l.id] || 0 })));
    }

    if (req.method === 'POST') {
      const user = await requireUser(req, res);
      if (!user) return;
      const profile = await ensureProfile(user);
      const title = String(req.body?.title || '').trim();
      const description = String(req.body?.description || '').slice(0, 200);
      if (title.length < 2 || title.length > 60) {
        return res.status(400).json({ error: 'Judul playlist harus 2 sampai 60 karakter' });
      }
      const { data, error } = await supabase
        .from('playlists')
        .insert({
          title,
          description,
          owner_id: user.id,
          owner_name: profile.display_name,
          hue: Math.floor(Math.random() * 360),
          hue2: Math.floor(Math.random() * 360),
          is_public: true,
        })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
      const user = await requireUser(req, res);
      if (!user) return;
      const { id } = req.body || {};
      const { data: playlist, error: pErr } = await supabase.from('playlists').select('owner_id').eq('id', id).maybeSingle();
      if (pErr) throw pErr;
      if (!playlist) return res.status(404).json({ error: 'Playlist tidak ditemukan' });
      if (playlist.owner_id !== user.id) return res.status(403).json({ error: 'Hanya pemilik yang dapat menghapus playlist' });
      const { error: dErr } = await supabase.from('playlist_tracks').delete().eq('playlist_id', id);
      if (dErr) throw dErr;
      const { error } = await supabase.from('playlists').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
