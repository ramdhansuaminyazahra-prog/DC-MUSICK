import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Users, Crown, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { Reveal, RoleBadge, Spinner, ErrorNote, EmptyState, TiltCard } from '../components/ui';

const ROLE_ORDER = ['studio', 'creator', 'premium', 'listener'];

export default function Accounts() {
  const [accounts, setAccounts] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('semua');

  const load = async () => {
    setError('');
    try { setAccounts(await api('/accounts')); } catch (e) { setError(e.message); }
  };

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => {
    const c = { listener: 0, premium: 0, creator: 0, studio: 0 };
    (accounts || []).forEach((a) => { c[a.role] = (c[a.role] || 0) + 1; });
    return c;
  }, [accounts]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (accounts || [])
      .filter((a) => roleFilter === 'semua' || a.role === roleFilter)
      .filter((a) => !term || a.display_name.toLowerCase().includes(term) || (a.bio || '').toLowerCase().includes(term))
      .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
  }, [accounts, q, roleFilter]);

  if (!accounts && !error) return <Spinner label="Memuat daftar akun..." />;

  return (
    <div className="space-y-8">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-cyan">Komunitas</p>
        <h1 className="font-display text-3xl md:text-5xl mt-2">Daftar akun</h1>
        <p className="text-white/55 mt-3 max-w-2xl">Semua akun yang terdaftar di DC MUSICK beserta role aktifnya. Alamat email disembunyikan demi privasi.</p>
      </Reveal>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { k: 'semua', l: 'Total akun', v: accounts?.length || 0, icon: Users },
          { k: 'studio', l: 'Studio', v: counts.studio, icon: Crown },
          { k: 'creator', l: 'Kreator', v: counts.creator, icon: Crown },
          { k: 'premium', l: 'Premium', v: counts.premium, icon: ShieldCheck },
        ].map((s, i) => {
          const Icon = s.icon;
          const active = roleFilter === s.k;
          return (
            <motion.button
              key={s.k}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setRoleFilter(s.k)}
              className={`glass-soft rounded-3xl p-5 text-left transition ${active ? 'ring-1 ring-lime/60 bg-white/10' : ''}`}
            >
              <Icon className="w-5 h-5 text-cyan" />
              <p className="font-display text-3xl mt-4">{s.v}</p>
              <p className="text-xs text-white/50 mt-1 uppercase tracking-widest">{s.l}</p>
            </motion.button>
          );
        })}
      </div>

      <div className="flex flex-col md:flex-row gap-3 md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Cari akun</span>
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/45" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau bio..."
            className="w-full rounded-full bg-white/[0.06] border border-white/10 pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-lime/60"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto">
          {['semua', 'studio', 'creator', 'premium', 'listener'].map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)} className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-widest whitespace-nowrap border transition ${roleFilter === r ? 'bg-lime text-ink border-lime' : 'glass-soft border-white/10 text-white/70'}`}>{r}</button>
          ))}
        </div>
      </div>

      <ErrorNote message={error} onRetry={load} />

      {filtered.length === 0 && accounts ? (
        <EmptyState icon={Users} title="Akun tidak ditemukan" text="Ubah kata kunci atau filter role untuk melihat akun lain." />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((a, i) => (
            <motion.div key={a.created_at + a.display_name + i} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.4) }}>
              <TiltCard className="p-5 h-full">
                <div className="flex items-center gap-4">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center font-display text-xl text-ink shrink-0"
                    style={{ background: `conic-gradient(from 200deg, hsl(0 0% ${40 + ((a.avatar_hue) % 40)}%), hsl(0 0% ${40 + (((a.avatar_hue + 120) % 360) % 40)}%), hsl(0 0% ${40 + ((a.avatar_hue) % 40)}%))` }}
                  >
                    {a.display_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate flex items-center gap-2">
                      {a.display_name}
                      {a.is_self && <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan/15 text-cyan border border-cyan/30">Anda</span>}
                    </p>
                    <p className="text-xs text-white/45 mt-0.5">Bergabung {new Date(a.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  </div>
                </div>
                <p className="text-sm text-white/55 mt-4 min-h-[40px] line-clamp-2">{a.bio || 'Belum ada bio.'}</p>
                <div className="mt-4"><RoleBadge role={a.role} /></div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
