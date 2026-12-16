import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import supabase from '../lib/supabase';

export default function ResetPassword() {
  const nav = useNavigate();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (pw.length < 6) return setError('Kata sandi minimal 6 karakter');
    if (pw !== pw2) return setError('Konfirmasi kata sandi tidak cocok');
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (err) return setError(err.message);
    nav('/', { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="glass-soft w-full max-w-sm rounded-3xl p-6 space-y-4">
        <h1 className="font-display text-xl">Atur kata sandi baru</h1>
        <input type="password" placeholder="Kata sandi baru" value={pw} onChange={(e) => setPw(e.target.value)}
          className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white" />
        <input type="password" placeholder="Ulangi kata sandi" value={pw2} onChange={(e) => setPw2(e.target.value)}
          className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white" />
        {error && <p className="text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full rounded-full py-3 font-semibold">
          {busy ? 'Memproses...' : 'Simpan'}
        </button>
      </form>
    </div>
  );
}
