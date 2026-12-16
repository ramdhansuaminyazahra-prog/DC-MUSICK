import crypto from 'crypto';
import supabase from '../lib/db-client.js';

// Dipanggil oleh Midtrans setelah status pembayaran berubah.
// Role hanya diberikan jika signature valid dan status pembayaran berhasil.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) return res.status(503).end();

    const n = req.body || {};
    const expected = crypto
      .createHash('sha512')
      .update(String(n.order_id) + String(n.status_code) + String(n.gross_amount) + serverKey)
      .digest('hex');
    if (expected !== n.signature_key) return res.status(403).json({ error: 'Signature tidak valid' });

    const { data: p, error } = await supabase.from('purchases').select('*').eq('order_id', n.order_id).maybeSingle();
    if (error) throw error;
    if (!p) return res.status(404).json({ error: 'Order tidak ditemukan' });

    const success = n.transaction_status === 'settlement'
      || (n.transaction_status === 'capture' && n.fraud_status === 'accept');

    if (success && p.status !== 'paid') {
      await supabase.from('purchases').update({ status: 'paid' }).eq('id', p.id);
      await supabase.from('profiles').update({ role: p.role_id }).eq('id', p.user_id);
    } else if (['deny', 'cancel', 'expire'].includes(n.transaction_status) && p.status === 'pending') {
      await supabase.from('purchases').update({ status: n.transaction_status }).eq('id', p.id);
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: err.message });
  }
}
