import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Music4, Palette, ShieldCheck, LogOut, Check, Save } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer } from '../contexts/PlayerContext';
import { Cover, ErrorNote, PrimaryButton, Reveal, Spinner } from '../components/ui';

const SECTIONS = [
  { id: 'akun', label: 'Akun', icon: User },
  { id: 'pemutaran', label: 'Pemutaran', icon: Music4 },
  { id: 'tampilan', label: 'Tampilan', icon: Palette },
  { id: 'keamanan', label: 'Keamanan', icon: ShieldCheck },
];

function Toggle({ checked, onChange, label, desc }) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div>
        <p className="font-medium">{label}</p>
        {desc && <p className="text-sm text-white/50 mt-1">{desc}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative w-14 h-8 rounded-full transition-colors duration-300 shrink-0 ${checked ? 'bg-lime' : 'bg-white/15'}`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className={`absolute top-1 w-6 h-6 rounded-full bg-ink shadow-md ${checked ? 'left-7' : 'left-1'}`}
        />
      </button>
    </div>
  );
}

function Field({ label, error, children, hint }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-white/50">{label}</label>
      <div className="mt-2">{children}</div>
      {error ? <p className="text-xs text-rose-300 mt-1.5">{error}</p> : hint ? <p className="text-xs text-white/40 mt-1.5">{hint}</p> : null}
    </div>
  );
}

const inputCls = 'w-full rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3 focus:outline-none focus:border-lime/60 transition';

export default function Settings() {
  const { profile, user, updateProfile, signOut } = useAuth();
  const { setVolume } = usePlayer();
  const [section, setSection] = useState('akun');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);
  const [pw, setPw] = useState({ next: '', confirm: '' });
  const [pwErr, setPwErr] = useState({});

  useEffect(() => {
    if (profile && !form) {
      setForm({
        display_name: profile.display_name || '',
        bio: profile.bio || '',
        avatar_hue: profile.avatar_hue ?? 200,
        settings: { quality: 'normal', volume: 0.6, reduceMotion: false, explicit: true, crossfade: false, ...(profile.settings || {}) },
      });
    }
  }, [profile, form]);

  if (!form) return <Spinner label="Memuat setelan..." />;

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 3200);
  };

  const setS = (key, val) => setForm((f) => ({ ...f, settings: { ...f.settings, [key]: val } }));

  const saveAccount = async (e) => {
    e.preventDefault();
    const name = form.display_name.trim();
    if (name.length < 2 || name.length > 40) return flash('error', 'Nama tampilan harus 2 sampai 40 karakter');
    if (form.bio.length > 160) return flash('error', 'Bio maksimal 160 karakter');
    setSaving(true);
    try {
      await updateProfile({ display_name: name, bio: form.bio, avatar_hue: form.avatar_hue });
      flash('ok', 'Profil berhasil disimpan');
    } catch (err) {
      flash('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const savePlayback = async () => {
    setSaving(true);
    try {
      await updateProfile({ settings: form.settings });
      setVolume(form.settings.volume);
      flash('ok', 'Setelan pemutaran disimpan');
    } catch (err) {
      flash('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleMotion = async (val) => {
    setS('reduceMotion', val);
    document.documentElement.classList.toggle('reduce-motion', val);
    try {
      await updateProfile({ settings: { ...form.settings, reduceMotion: val } });
    } catch (err) {
      flash('error', err.message);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (pw.next.length < 6) errs.next = 'Kata sandi minimal 6 karakter';
    if (pw.confirm !== pw.next) errs.confirm = 'Konfirmasi kata sandi tidak cocok';
    setPwErr(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: pw.next });
    setSaving(false);
    if (error) return flash('error', error.message);
    setPw({ next: '', confirm: '' });
    flash('ok', 'Kata sandi berhasil diubah');
  };

  return (
    <div className="space-y-8">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-white/70">Preferensi</p>
        <h1 className="font-display text-3xl md:text-5xl mt-2">Setelan</h1>
      </Reveal>

      <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-6">
        <nav className="glass-soft rounded-3xl p-2 flex lg:flex-col gap-1 overflow-x-auto" aria-label="Bagian setelan">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                onClick={() => { setSection(s.id); setMsg({ type: '', text: '' }); }}
                className={`relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium whitespace-nowrap transition ${active ? 'text-ink' : 'text-white/70 hover:text-white hover:bg-white/[0.06]'}`}
              >
                {active && <motion.span layoutId="set-tab" className="absolute inset-0 rounded-2xl bg-lime" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <Icon className="relative w-4 h-4" />
                <span className="relative">{s.label}</span>
              </button>
            );
          })}
          <button onClick={signOut} className="lg:mt-6 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-rose-300 hover:bg-rose-400/10 whitespace-nowrap">
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </nav>

        <div className="glass-strong rounded-[28px] p-6 md:p-9 min-h-[420px]">
          {msg.text && (
            msg.type === 'ok' ? (
              <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="glass-soft mb-6 flex items-center gap-2 rounded-2xl p-4 text-sm text-lime"><Check className="w-4 h-4" /> {msg.text}</motion.p>
            ) : (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6"><ErrorNote message={msg.text} /></motion.div>
            )
          )}

          {section === 'akun' && (
            <form onSubmit={saveAccount} className="space-y-7" noValidate>
              <div className="flex items-center gap-5">
                <Cover hue={form.avatar_hue} hue2={(form.avatar_hue + 120) % 360} seed={3} rounded="rounded-full" className="w-20 h-20 shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold">Warna avatar</p>
                  <input
                    type="range" min="0" max="359" value={form.avatar_hue}
                    onChange={(e) => setForm({ ...form, avatar_hue: Number(e.target.value) })}
                    className="range mt-3 w-full" style={{ '--val': `${(form.avatar_hue / 359) * 100}%` }}
                    aria-label="Warna avatar"
                  />
                </div>
              </div>
              <Field label="Nama tampilan" error={null} hint="2 sampai 40 karakter">
                <input className={inputCls} value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={40} />
              </Field>
              <Field label="Bio" hint={`${form.bio.length}/160`}>
                <textarea className={`${inputCls} resize-none`} rows={3} maxLength={160} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
              </Field>
              <Field label="Email" hint="Email tidak dapat diubah">
                <input className={`${inputCls} opacity-60`} value={profile.email || user?.email || ''} disabled readOnly />
              </Field>
              <PrimaryButton type="submit" disabled={saving}><Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan profil'}</PrimaryButton>
            </form>
          )}

          {section === 'pemutaran' && (
            <div className="space-y-7">
              <Field label="Kualitas audio" hint="Kualitas tinggi tersedia untuk role Premium ke atas">
                <div className="grid grid-cols-2 gap-3">
                  {[{ v: 'normal', l: 'Normal' }, { v: 'high', l: 'Tinggi' }].map((q) => (
                    <button
                      key={q.v}
                      type="button"
                      onClick={() => setS('quality', q.v)}
                      className={`rounded-2xl border px-4 py-4 text-sm font-semibold transition ${form.settings.quality === q.v ? 'bg-lime text-ink border-lime' : 'border-white/10 bg-white/[0.04] hover:bg-white/10'}`}
                    >
                      {q.l}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={`Volume (${Math.round(form.settings.volume * 100)}%)`}>
                <input
                  type="range" min="0" max="1" step="0.01" value={form.settings.volume}
                  onChange={(e) => setS('volume', Number(e.target.value))}
                  className="range w-full" style={{ '--val': `${form.settings.volume * 100}%` }}
                  aria-label="Volume"
                />
              </Field>
              <div className="divide-y divide-white/5">
                <Toggle label="Crossfade" desc="Transisi halus antar lagu (Premium)" checked={form.settings.crossfade} onChange={(v) => setS('crossfade', v)} />
                <Toggle label="Tampilkan lagu eksplisit" desc="Lagu dengan label E tetap ditampilkan" checked={form.settings.explicit} onChange={(v) => setS('explicit', v)} />
              </div>
              <PrimaryButton onClick={savePlayback} disabled={saving}><Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan pemutaran'}</PrimaryButton>
            </div>
          )}

          {section === 'tampilan' && (
            <div className="space-y-4">
              <div className="divide-y divide-white/5">
                <Toggle
                  label="Kurangi animasi"
                  desc="Matikan efek denyut, gerak 3D, dan transisi meluncur"
                  checked={form.settings.reduceMotion}
                  onChange={toggleMotion}
                />
              </div>
              <div className="glass-soft rounded-2xl p-5 text-sm text-white/60 leading-relaxed">
                Efek kaca cair, kedalaman 3D, dan denyut pada tombol putar dapat dinikmati di perangkat dengan performa memadai. Pilihan ini berlaku untuk semua halaman.
              </div>
            </div>
          )}

          {section === 'keamanan' && (
            <form onSubmit={changePassword} className="space-y-6" noValidate>
              <Field label="Kata sandi baru" error={pwErr.next}>
                <input type="password" autoComplete="new-password" className={inputCls} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              </Field>
              <Field label="Konfirmasi kata sandi" error={pwErr.confirm}>
                <input type="password" autoComplete="new-password" className={inputCls} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </Field>
              <PrimaryButton type="submit" disabled={saving}><ShieldCheck className="w-4 h-4" /> {saving ? 'Memproses...' : 'Ubah kata sandi'}</PrimaryButton>
              <p className="text-xs text-white/40">Masuk melalui: {profile.provider === 'google' ? 'Google' : 'Email dan kata sandi'}</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
