import supabase from '../lib/db-client.js';
import { requireUser } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    if (req.method === 'POST') {
      const message = String(req.body?.message || '').trim();
      const category = String(req.body?.category || 'Lainnya').slice(0, 60);
      if (message.length < 10 || message.length > 1000) {
        return res.status(400).json({ error: 'Laporan harus 10–1000 karakter' });
      }
      const { error } = await supabase.from('reports').insert({ user_id: user.id, category, message });
      if (error) throw error;
      return res.status(201).json({ ok: true });
    }

    // Membaca dan menandai laporan hanya untuk admin
    const { data: me } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    if (!me?.is_admin) return res.status(403).json({ error: 'Halaman ini khusus admin' });

    if (req.method === 'GET') {
      const { data, error } = await supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'PATCH') {
      const { error } = await supabase.from('reports').update({ status: 'selesai' }).eq('id', req.body?.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
