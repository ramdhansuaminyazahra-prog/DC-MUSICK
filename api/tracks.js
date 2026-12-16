import supabase from '../lib/db-client.js';
import { withArtists } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Metode tidak diizinkan' });

    const { id, artistId, q } = req.query;
    const limit = Math.min(Number(req.query.limit) || 60, 100);
    const sortKey = req.query.sort === 'new' ? 'id' : 'plays';
    let query = supabase.from('tracks').select('*').order(sortKey, { ascending: false }).limit(limit);

    if (id) query = query.eq('id', id);
    if (artistId) query = query.eq('artist_id', artistId);
    if (q) {
      const term = String(q).replace(/[%_,()]/g, '').trim();
      if (term) {
        const { data: artistHits, error: aErr } = await supabase
          .from('artists')
          .select('id')
          .ilike('name', `%${term}%`);
        if (aErr) throw aErr;
        const artistIds = (artistHits || []).map((a) => a.id);
        const orFilter = artistIds.length
          ? `title.ilike.%${term}%,artist_id.in.(${artistIds.join(',')})`
          : `title.ilike.%${term}%`;
        query = query.or(orFilter);
      }
    }

    const { data, error } = await query;
    if (error) throw error;
    return res.status(200).json(await withArtists(data || []));
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
