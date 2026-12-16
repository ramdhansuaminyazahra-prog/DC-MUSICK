import supabase from '../lib/db-client.js';
import { requireUser, ensureProfile } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const profile = await ensureProfile(user);
      return res.status(200).json({
        ...profile,
        email: user.email,
        provider: user.app_metadata?.provider || 'email',
      });
    }

    if (req.method === 'PUT') {
      const { display_name, bio, avatar_hue, settings } = req.body || {};
      const current = await ensureProfile(user);
      const update = {};

      if (display_name !== undefined) {
        const name = String(display_name).trim();
        if (name.length < 2 || name.length > 40) {
          return res.status(400).json({ error: 'Nama tampilan harus 2 sampai 40 karakter' });
        }
        update.display_name = name;
      }
      if (bio !== undefined) update.bio = String(bio).slice(0, 160);
      if (avatar_hue !== undefined) {
        update.avatar_hue = Math.max(0, Math.min(359, Math.round(Number(avatar_hue) || 0)));
      }
      if (settings !== undefined) {
        update.settings = { ...(current.settings || {}), ...settings };
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(update)
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json({ ...data, email: user.email });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
