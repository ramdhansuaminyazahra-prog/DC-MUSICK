import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';

const CATEGORIES = ['Lagu tidak bisa diputar', 'Konten tidak pantas', 'Bug tampilan', 'Lainnya'];

export default function Laporan() {
  const { profile } = useAuth();
  const isAdmin = !!profile?.is_admin;
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [list, setList] = useState([]);

  useEffect(() => {
    if (!isAdmin) return;
    api('/reports').then(setList).catch((e) => setError(e.message));
  }, [isAdmin]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api('/reports', { method: 'POST', body: { category, message } });
      setMessage('');
      setNotice('Terima kasih, laporan kamu sudah terkirim.');
    } catch (err) {
      setError(err.message);
    }
  };

  const resolve = async (id) => {
    try {
      await api('/reports', { method: 'PATCH', body: { id } });
      setList((l) => l.map((r) => (r.id === id ? { ...r, status: 'selesai' } : r)));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-0 py-6 space-y-6">
      <h1 className="font-display text-2xl">Laporan</h1>

      <form onSubmit={submit} className="glass-soft rounded-3xl p-6 space-y-4">
        <label className="block text-sm text-white/60">
          Jenis laporan
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-sm text-white/60">
          Ceritakan masalahnya
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} maxLength={1000}
            className="mt-2 w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white" />
        </label>
        {error && <p className="text-sm text-red-300">{error}</p>}
        {notice && <p className="text-sm text-white/80">{notice}</p>}
        <button type="submit" className="btn-primary rounded-full px-6 py-3 font-semibold">Kirim laporan</button>
      </form>

      {isAdmin && (
        <section className="space-y-3">
          <h2 className="font-display text-lg">Laporan masuk</h2>
          {list.length === 0 && <p className="text-sm text-white/50">Belum ada laporan.</p>}
          {list.map((r) => (
            <div key={r.id} className="glass-soft rounded-2xl p-4 space-y-2">
              <p className="text-sm font-semibold">{r.category} <span className="text-white/40 font-normal">· {r.status}</span></p>
              <p className="text-sm text-white/70">{r.message}</p>
              {r.status !== 'selesai' && (
                <button onClick={() => resolve(r.id)} className="text-sm underline underline-offset-4 text-white/80">Tandai selesai</button>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
