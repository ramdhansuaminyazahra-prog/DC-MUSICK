import supabase from '../lib/db-client.js';
import { requireUser, ensureProfile } from '../lib/_auth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('purchases')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const { roleId } = req.body || {};
      const profile = await ensureProfile(user);

      const { data: role, error: rErr } = await supabase.from('roles').select('*').eq('id', roleId).maybeSingle();
      if (rErr) throw rErr;
      if (!role || !role.purchasable) {
        return res.status(400).json({ error: 'Role ini tidak tersedia untuk dibeli' });
      }
      if (profile.role === role.id) {
        return res.status(400).json({ error: 'Role ini sudah aktif di akun Anda' });
      }

      // Role gratis (harga 0): langsung diberikan
      if (!role.price || Number(role.price) <= 0) {
        const { data: updated, error: uErr } = await supabase
          .from('profiles').update({ role: role.id }).eq('id', user.id).select().single();
        if (uErr) throw uErr;
        await supabase.from('purchases').insert({ user_id: user.id, role_id: role.id, amount: 0, status: 'paid' });
        return res.status(201).json({ role, profile: { ...updated, email: user.email } });
      }

      // Role berbayar: buat order pending, lalu arahkan ke Midtrans Snap
      const serverKey = process.env.MIDTRANS_SERVER_KEY;
      if (!serverKey) return res.status(503).json({ error: 'Pembayaran belum dikonfigurasi di server' });

      const amount = Math.round(Number(role.price));
      const orderId = `DCM-${user.id.slice(0, 8)}-${Date.now()}`;
      const { error: pErr } = await supabase.from('purchases').insert({
        user_id: user.id, role_id: role.id, amount: amount, status: 'pending', order_id: orderId,
      });
      if (pErr) throw pErr;

      const base = process.env.MIDTRANS_IS_PRODUCTION === 'true'
        ? 'https://app.midtrans.com'
        : 'https://app.sandbox.midtrans.com';
      const snapRes = await fetch(`${base}/snap/v1/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: 'Basic ' + Buffer.from(serverKey + ':').toString('base64'),
        },
        body: JSON.stringify({
          transaction_details: { order_id: orderId, gross_amount: amount },
          item_details: [{ id: role.id, price: amount, quantity: 1, name: ('Role ' + role.name).slice(0, 50) }],
          customer_details: { first_name: profile.display_name || 'Pengguna', email: user.email },
        }),
      });
      const snap = await snapRes.json();
      if (!snapRes.ok || !snap.redirect_url) {
        throw new Error((snap.error_messages || []).join(', ') || 'Gagal membuat pembayaran');
      }
      return res.status(201).json({ redirect_url: snap.redirect_url, order_id: orderId });
    }

    res.status(405).json({ error: 'Metode tidak diizinkan' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}
