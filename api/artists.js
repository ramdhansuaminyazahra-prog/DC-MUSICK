import supabase from '../lib/db-client.js';
import { withArtists } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Metode tidak diizinkan' });
    const { id } = req.query;

    if (id) {
      const { data: artist, error } = await supabase.from('artists').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      if (!artist) return res.status(404).json({ error: 'Artis tidak ditemukan' });
      const { data: tracks, error: tErr } = await supabase
        .from('tracks')
        .select('*')
        .eq('artist_id', id)
        .order('plays', { ascending: false });
      if (tErr) throw tErr;
      return res.status(200).json({ ...artist, tracks: await withArtists(tracks || []) });
    }

    const { data, error } = await supabase
      .from('artists')
      .select('*')
      .order('monthly_listeners', { ascending: false });
    if (error) throw error;
    return res.status(200).json(data || []);
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
