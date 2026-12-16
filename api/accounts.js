import supabase from '../lib/db-client.js';
import { requireUser } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;
    if (req.method !== 'GET') return res.status(405).json({ error: 'Metode tidak diizinkan' });

    const { data: me } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    if (!me?.is_admin) return res.status(403).json({ error: 'Halaman ini khusus admin' });

    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, role, avatar_hue, bio, created_at')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;

    return res.status(200).json(
      (data || []).map(({ id, ...rest }) => ({ ...rest, is_self: id === user.id }))
    );
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
