import supabase from '../lib/db-client.js';
import { requireUser } from '../lib/_auth.js';

async function assertOwner(playlistId, userId) {
  const { data: playlist, error } = await supabase.from('playlists').select('owner_id').eq('id', playlistId).maybeSingle();
  if (error) throw error;
  if (!playlist) return { status: 404, error: 'Playlist tidak ditemukan' };
  if (playlist.owner_id !== userId) return { status: 403, error: 'Hanya pemilik yang dapat mengubah playlist' };
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const { playlistId, trackId } = req.body || {};
    if (!playlistId || !trackId) return res.status(400).json({ error: 'playlistId dan trackId wajib diisi' });

    const denied = await assertOwner(playlistId, user.id);
    if (denied) return res.status(denied.status).json({ error: denied.error });

    if (req.method === 'POST') {
      const { data: existing, error: eErr } = await supabase
        .from('playlist_tracks')
        .select('id')
        .eq('playlist_id', playlistId)
        .eq('track_id', trackId);
      if (eErr) throw eErr;
      if (existing && existing.length) return res.status(400).json({ error: 'Lagu sudah ada di playlist ini' });

      const { data: all, error: cErr } = await supabase.from('playlist_tracks').select('id').eq('playlist_id', playlistId);
      if (cErr) throw cErr;
      const { data, error } = await supabase
        .from('playlist_tracks')
        .insert({ playlist_id: playlistId, track_id: trackId, position: (all || []).length + 1 })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
      const { error } = await supabase
        .from('playlist_tracks')
        .delete()
        .eq('playlist_id', playlistId)
        .eq('track_id', trackId);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
