import supabase from '../lib/db-client.js';
import { withArtists } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Metode tidak diizinkan' });
    const name = req.query.name;

    if (name) {
      const { data: rows, error } = await supabase
        .from('tracks')
        .select('*')
        .eq('album', String(name))
        .order('id', { ascending: true });
      if (error) throw error;
      if (!rows || !rows.length) return res.status(404).json({ error: 'Album tidak ditemukan' });
      const tracks = await withArtists(rows);
      const first = tracks[0];
      return res.status(200).json({
        album: String(name),
        artist: first.artist,
        artist_id: first.artist_id,
        hue: first.hue,
        hue2: first.hue2,
        tracks,
        count: tracks.length,
        duration: tracks.reduce((s, t) => s + (t.duration || 0), 0),
        plays: tracks.reduce((s, t) => s + (t.plays || 0), 0),
      });
    }

    const { data: rows, error } = await supabase
      .from('tracks')
      .select('album, artist_id, hue, hue2, duration, plays')
      .not('album', 'is', null);
    if (error) throw error;

    const map = {};
    (rows || []).forEach((r) => {
      if (!map[r.album]) {
        map[r.album] = { album: r.album, artist_id: r.artist_id, hue: r.hue, hue2: r.hue2, count: 0, duration: 0, plays: 0 };
      }
      map[r.album].count += 1;
      map[r.album].duration += r.duration || 0;
      map[r.album].plays += r.plays || 0;
    });

    const list = await withArtists(Object.values(map));
    list.sort((a, b) => b.plays - a.plays);
    return res.status(200).json(list.map(({ artist, ...rest }) => ({ ...rest, artist })));
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
