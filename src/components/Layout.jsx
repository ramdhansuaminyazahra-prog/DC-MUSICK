import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Search, Library, User, Settings, Users, Crown, LogIn, LogOut, Menu, X, TrendingUp, Info } from 'lucide-react';
import Logo, { Wordmark } from './Logo';
import PlayerBar from './PlayerBar';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer } from '../contexts/PlayerContext';
import { useState as useLocalState } from 'react';

export const NAV = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/search', label: 'Cari', icon: Search },
  { to: '/charts', label: 'Chart', icon: TrendingUp },
  { to: '/library', label: 'Pustakaan', icon: Library, auth: true },
  { to: '/accounts', label: 'Daftar Akun', icon: Users, auth: true, admin: true },
  { to: '/roles', label: 'Role Akun', icon: Crown, auth: true },
  { to: '/info', label: 'Info', icon: Info },
  { to: '/profile', label: 'Profil', icon: User, auth: true },
  { to: '/settings', label: 'Setelan', icon: Settings, auth: true },
];

function Avatar({ profile, size = 36 }) {
  const hue = profile?.avatar_hue ?? 200;
  const initial = (profile?.display_name || '?').charAt(0).toUpperCase();
  return (
    <div
      className="rounded-full flex items-center justify-center font-display font-semibold text-ink shrink-0"
      style={{
        width: size, height: size, fontSize: size * 0.4,
        background: `conic-gradient(from 200deg, hsl(0 0% ${40 + ((hue) % 40)}%), hsl(0 0% ${40 + (((hue + 120) % 360) % 40)}%), hsl(0 0% ${40 + ((hue) % 40)}%))`,
      }}
    >
      {initial}
    </div>
  );
}

function SideLink({ item, onClick }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors ${
          isActive ? 'text-ink' : 'text-white/65 hover:text-white hover:bg-white/[0.06]'}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="side-active"
              className="absolute inset-0 rounded-2xl bg-lime shadow-[0_8px_30px_-8px_rgba(255,255,255,0.8)]"
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            />
          )}
          <Icon className="relative w-[18px] h-[18px]" />
          <span className="relative">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

function SideContent({ onNavigate }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const items = NAV.filter((n) => (!n.auth || user) && (!n.admin || profile?.is_admin));
  const handleSignOut = async () => {
    await signOut();
    onNavigate?.();
    navigate('/');
  };
  return (
    <div className="flex h-full flex-col gap-6">
      <Link to="/" className="flex items-center gap-3 px-2 pt-2" onClick={onNavigate}>
        <Logo size={38} />
        <Wordmark />
      </Link>

      <nav className="flex flex-col gap-1">
        {items.map((item) => <SideLink key={item.to} item={item} onClick={onNavigate} />)}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        {user ? (
          <div className="glass-soft rounded-2xl p-3 flex items-center gap-3">
            <Avatar profile={profile} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{profile?.display_name || 'Memuat...'}</p>
              <p className="text-[11px] text-white/45 uppercase tracking-widest">{profile?.role || 'listener'}</p>
            </div>
            <button onClick={handleSignOut} className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white" aria-label="Keluar">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="glass-soft rounded-2xl p-4">
            <p className="text-sm text-white/70">Masuk untuk menyimpan playlist dan lagu favorit.</p>
            <Link to="/login" onClick={onNavigate} className="btn-primary mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold">
              <LogIn className="w-4 h-4" /> Masuk
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function TopBar({ onMenu }) {
  const { user, profile } = useAuth();
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <header className="sticky top-0 z-30 px-4 md:px-8 pt-4 pb-2">
      <div className="glass-soft flex items-center gap-3 rounded-full px-3 py-2">
        <button onClick={onMenu} className="md:hidden p-2 rounded-full hover:bg-white/10" aria-label="Menu">
          <Menu className="w-5 h-5" />
        </button>
        <Link to="/" className="md:hidden"><Logo size={28} /></Link>
        <form onSubmit={submit} className="flex-1 max-w-xl">
          <label className="relative block">
            <span className="sr-only">Cari lagu atau artis</span>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/45" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari lagu, artis, atau playlist"
              className="w-full rounded-full bg-white/[0.07] border border-white/10 focus:border-lime/60 focus:outline-none pl-10 pr-4 py-2 text-sm placeholder:text-white/40 transition"
            />
          </label>
        </form>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <Link to="/profile" className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 hover:bg-white/10 transition">
              <Avatar profile={profile} size={30} />
              <span className="hidden sm:block text-sm max-w-[120px] truncate">{profile?.display_name || 'Profil'}</span>
            </Link>
          ) : (
            <Link to="/login" className="btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
              <LogIn className="w-4 h-4" /> Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function MobileNav() {
  const { user } = useAuth();
  const items = [
    { to: '/', label: 'Beranda', icon: Home, end: true },
    { to: '/search', label: 'Cari', icon: Search },
    { to: user ? '/library' : '/login', label: 'Pustakaan', icon: Library },
    { to: user ? '/roles' : '/login', label: 'Role', icon: Crown },
    { to: user ? '/profile' : '/login', label: 'Profil', icon: User },
  ];
  return (
    <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 glass-strong rounded-3xl px-2 py-2 flex justify-around">
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <NavLink key={it.label} to={it.to} end={it.end} className={({ isActive }) =>
            `relative flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl text-[10px] font-medium ${isActive ? 'text-lime' : 'text-white/55'}`}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="mnav" className="absolute inset-0 rounded-2xl bg-white/[0.08]" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <Icon className="relative w-5 h-5" />
                <span className="relative">{it.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function Layout() {
  const [drawer, setDrawer] = useState(false);
  const { track, togglePlay, next, prev } = usePlayer();

  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      if (el.closest?.('input, textarea, select, button, a, [contenteditable="true"]')) return;
      if (e.code === 'Space' && track) {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight' && e.shiftKey) {
        next();
      } else if (e.key === 'ArrowLeft' && e.shiftKey) {
        prev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [track, togglePlay, next, prev]);
  const location = useLocation();
  return (
    <div className="relative min-h-screen text-white">
      <div className="ambient" aria-hidden="true">
        <div className="orb orb-lime w-[520px] h-[520px] -top-40 -left-32 animate-drift" />
        <div className="orb orb-violet w-[600px] h-[600px] top-1/3 -right-48 animate-drift-slow" />
        <div className="orb orb-cyan w-[380px] h-[380px] bottom-0 left-1/3 animate-drift" />
      </div>

      <aside className="hidden md:flex fixed inset-y-4 left-4 z-40 w-[244px] glass-strong rounded-[28px] p-4">
        <SideContent />
      </aside>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div key="scrim" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              key="drawer"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: 'spring', stiffness: 320, damping: 36 }}
              className="fixed inset-y-3 left-3 z-50 w-[272px] glass-strong rounded-[28px] p-4 md:hidden"
            >
              <button onClick={() => setDrawer(false)} className="absolute right-4 top-4 p-2 rounded-full hover:bg-white/10" aria-label="Tutup menu">
                <X className="w-5 h-5" />
              </button>
              <SideContent onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="md:pl-[276px] relative">
        <TopBar onMenu={() => setDrawer(true)} />
        <main className={`px-4 md:px-8 pt-4 ${track ? 'pb-48 md:pb-36' : 'pb-32 md:pb-12'}`}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <PlayerBar />
      <MobileNav />
    </div>
  );
}
