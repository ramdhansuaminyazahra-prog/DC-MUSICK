import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Settings, Heart, ListMusic, Receipt, Crown, CalendarDays } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Cover, TiltCard, Reveal, RoleBadge, Spinner, ErrorNote, PrimaryButton, GhostButton, EmptyState } from '../components/ui';
import { formatRupiah } from '../lib/api';

export default function Profile() {
  const { profile, user, likedTracks } = useAuth();
  const [lists, setLists] = useState(null);
  const [purchases, setPurchases] = useState(null);
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/playlists?mine=1'), api('/purchase'), api('/roles')])
      .then(([l, p, r]) => { setLists(l); setPurchases(p); setRoles(r); })
      .catch((e) => setError(e.message));
  }, []);

  if (!profile) return <Spinner label="Memuat profil..." />;

  const roleName = (id) => roles.find((r) => r.id === id)?.name || id;
  const joined = profile.created_at ? new Date(profile.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-';

  const stats = [
    { label: 'Lagu disukai', value: likedTracks.length, icon: Heart },
    { label: 'Playlist', value: lists ? lists.length : '-', icon: ListMusic },
    { label: 'Pembelian', value: purchases ? purchases.length : '-', icon: Receipt },
  ];

  return (
    <div className="space-y-8">
      <Reveal>
        <section className="glass-strong relative overflow-hidden rounded-[32px] p-6 md:p-10">
          <div className="liquid-blob absolute -right-24 -top-28 w-[420px] h-[420px] opacity-60 pointer-events-none" />
          <div className="relative flex flex-col md:flex-row md:items-center gap-8">
            <motion.div
              initial={{ scale: 0.6, rotate: -10, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 16 }}
              className="shrink-0 mx-auto md:mx-0 w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center font-display text-5xl text-ink animate-pulse-soft"
              style={{ background: `conic-gradient(from 200deg, hsl(0 0% ${40 + ((profile.avatar_hue) % 40)}%), hsl(0 0% ${40 + (((profile.avatar_hue + 120) % 360) % 40)}%), hsl(0 0% ${40 + ((profile.avatar_hue) % 40)}%))`, boxShadow: `0 30px 60px -20px rgba(255,255,255,0.35)` }}
              aria-hidden="true"
            >
              {profile.display_name?.charAt(0).toUpperCase()}
            </motion.div>
            <div className="text-center md:text-left min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <h1 className="font-display text-3xl md:text-5xl">{profile.display_name}</h1>
                <RoleBadge role={profile.role} />
              </div>
              <p className="text-white/55 mt-2 break-all">{profile.email || user?.email}</p>
              <p className="text-white/65 mt-4 max-w-xl mx-auto md:mx-0">{profile.bio || 'Belum ada bio. Tambahkan cerita singkat tentang musik favorit Anda di Setelan.'}</p>
              <p className="inline-flex items-center gap-2 text-xs text-white/45 mt-4"><CalendarDays className="w-3.5 h-3.5" /> Bergabung {joined}</p>
              <div className="mt-6 flex flex-wrap justify-center md:justify-start gap-3">
                <PrimaryButton as="link" to="/settings"><Settings className="w-4 h-4" /> Edit profil</PrimaryButton>
                <Link to="/roles" className="glass-soft inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition"><Crown className="w-4 h-4" /> Kelola role</Link>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      <div className="grid grid-cols-3 gap-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }}>
              <TiltCard className="p-5 md:p-6">
                <Icon className="w-5 h-5 text-cyan" />
                <p className="font-display text-2xl md:text-4xl mt-4">{s.value}</p>
                <p className="text-xs md:text-sm text-white/50 mt-1">{s.label}</p>
              </TiltCard>
            </motion.div>
          );
        })}
      </div>

      {error && <ErrorNote message={error} />}

      <Reveal>
        <h2 className="font-display text-xl md:text-2xl mb-5">Riwayat pembelian role</h2>
        {!purchases ? (
          <Spinner label="Memuat pembelian..." />
        ) : purchases.length === 0 ? (
          <EmptyState icon={Receipt} title="Belum ada pembelian" text="Upgrade role untuk membuka fitur tambahan seperti kualitas audio tinggi." action={<PrimaryButton as="link" to="/roles">Lihat role</PrimaryButton>} />
        ) : (
          <div className="glass-soft rounded-3xl divide-y divide-white/5">
            {purchases.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-semibold">Role {roleName(p.role_id)}</p>
                  <p className="text-xs text-white/45 mt-1">{new Date(p.created_at).toLocaleString('id-ID')}</p>
                </div>
                <p className="font-display text-lime">{formatRupiah(p.amount)}</p>
              </div>
            ))}
          </div>
        )}
      </Reveal>
    </div>
  );
}
