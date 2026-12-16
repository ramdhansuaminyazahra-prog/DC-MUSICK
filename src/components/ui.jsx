import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'framer-motion';
import { Heart, Play, Pause, Plus, X, Loader2, AlertCircle, Trash2, Check, BadgeCheck, Crown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer } from '../contexts/PlayerContext';
import { api, formatTime } from '../lib/api';

export function Cover({ hue = 200, hue2 = 300, seed = 1, className = '', rounded = 'rounded-2xl', src }) {
  const uid = useId().replace(/:/g, '');
  const s = (Number(seed) || 1) % 7;
  if (src) {
    return (
      <div className={`relative overflow-hidden ${rounded} ${className}`}>
        <img src={src} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden ${rounded} ${className}`}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`cg${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={`hsl(0 0% ${40 + ((hue) % 40)}%)`} />
            <stop offset="1" stopColor={`hsl(0 0% ${40 + ((hue2) % 40)}%)`} />
          </linearGradient>
          <radialGradient id={`cr${uid}`} cx="0.3" cy="0.2" r="0.7">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="200" fill={`url(#cg${uid})`} />
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={40 + s * 18} cy={60 + (s % 3) * 40} r={30 + i * 22} fill="none" stroke="white" strokeOpacity={0.16 - i * 0.02} strokeWidth="1.4" />
        ))}
        {[120, 146, 172].map((y, i) => (
          <path key={y} d={`M0 ${y} q 25 ${-18 - i * 4} 50 0 t 50 0 t 50 0 t 50 0`} fill="none" stroke="white" strokeOpacity="0.22" strokeWidth="2" />
        ))}
        <rect width="200" height="200" fill={`url(#cr${uid})`} />
      </svg>
    </div>
  );
}

export function TiltCard({ children, className = '', onClick }) {
  const ref = useRef(null);
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rx = useSpring(useTransform(y, [0, 1], [7, -7]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(x, [0, 1], [-7, 7]), { stiffness: 160, damping: 18 });
  const px = useTransform(x, [0, 1], [0, 100]);
  const py = useTransform(y, [0, 1], [0, 100]);
  const sheen = useMotionTemplate`radial-gradient(circle at ${px}% ${py}%, rgba(255,255,255,0.22), transparent 55%)`;

  const handleMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width);
    y.set((e.clientY - r.top) / r.height);
  };
  const reset = () => { x.set(0.5); y.set(0.5); };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      onClick={onClick}
      style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d', transformPerspective: 900 }}
      className={`glass-card group relative rounded-3xl ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: sheen }}
      />
      <div className="relative" style={{ transform: 'translateZ(28px)' }}>{children}</div>
    </motion.div>
  );
}

export function Reveal({ children, delay = 0, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SectionHead({ title, subtitle, action }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5">
      <div>
        <h2 className="font-display text-xl md:text-2xl text-white">{title}</h2>
        {subtitle && <p className="text-sm text-white/50 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Equalizer({ className = '' }) {
  return (
    <span className={`flex items-end gap-[3px] h-4 ${className}`} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i} className="w-[3px] h-full rounded-full bg-lime origin-bottom animate-eq" style={{ animationDelay: `${i * 0.18}s` }} />
      ))}
    </span>
  );
}

export function Spinner({ label = 'Memuat...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-white/60" role="status">
      <Loader2 className="w-5 h-5 animate-spin text-lime" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`rounded-2xl bg-white/[0.06] animate-shimmer ${className}`} />;
}

export function ErrorNote({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="glass-soft flex items-start gap-3 rounded-2xl p-4 text-sm text-rose-200 border border-rose-400/25" role="alert">
      <AlertCircle className="w-5 h-5 shrink-0 text-rose-300" />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="text-white underline underline-offset-4 text-xs">Coba lagi</button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="glass-soft rounded-3xl p-8 md:p-12 text-center flex flex-col items-center">
      <div className="w-14 h-14 rounded-2xl bg-white/[0.07] border border-white/10 flex items-center justify-center mb-4 animate-pulse-soft">
        <Icon className="w-6 h-6 text-lime" />
      </div>
      <h3 className="font-display text-lg text-white">{title}</h3>
      <p className="text-sm text-white/50 mt-2 max-w-sm">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal"
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.94, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="glass-strong relative w-full max-w-md rounded-3xl p-6"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-lg">{title}</h3>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10" aria-label="Tutup">
                <X className="w-5 h-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function RoleBadge({ role, className = '' }) {
  const isTop = role === 'studio' || role === 'creator';
  const label = { listener: 'Pendengar', premium: 'Premium', creator: 'Kreator', studio: 'Studio' }[role] || role;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide border ${
      role === 'premium' ? 'border-violet/40 bg-violet/15 text-white/70' :
      isTop ? 'border-lime/40 bg-lime/15 text-lime' :
      'border-white/15 bg-white/5 text-white/70'} ${className}`}>
      {isTop ? <Crown className="w-3 h-3" /> : role === 'premium' ? <BadgeCheck className="w-3 h-3" /> : null}
      {label}
    </span>
  );
}

function AddToPlaylist({ trackId }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (open && user && !lists) {
      api('/playlists?mine=1').then(setLists).catch((e) => setMsg(e.message));
    }
  }, [open, user, lists]);

  if (!user) return null;

  const add = async (p) => {
    setMsg('');
    try {
      await api('/playlist-items', { method: 'POST', body: { playlistId: p.id, trackId } });
      setMsg(`Ditambahkan ke ${p.title}`);
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        className="p-2 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition"
        aria-label="Tambah ke playlist"
      >
        <Plus className="w-4 h-4" />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              className="glass-strong absolute right-0 top-full mt-2 z-50 w-64 rounded-2xl p-2"
            >
              <p className="px-3 py-2 text-xs uppercase tracking-widest text-white/45">Tambah ke playlist</p>
              <div className="max-h-60 overflow-y-auto">
                {lists === null && !msg && <div className="px-3 py-4 text-sm text-white/50">Memuat...</div>}
                {lists && lists.length === 0 && <div className="px-3 py-4 text-sm text-white/50">Belum ada playlist. Buat di Pustakaan.</div>}
                {(lists || []).map((p) => (
                  <button key={p.id} onClick={() => add(p)} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/10 text-left">
                    <Cover hue={p.hue} hue2={p.hue2} seed={p.id} className="w-8 h-8" rounded="rounded-lg" />
                    <span className="text-sm truncate">{p.title}</span>
                  </button>
                ))}
              </div>
              {msg && <p className="px-3 py-2 text-xs text-lime">{msg}</p>}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TrackRow({ track, index, list, onRemove, onRemoved }) {
  const { track: current, playing, playTrack, togglePlay } = usePlayer();
  const { user, likedIds, toggleLike } = useAuth();
  const [err, setErr] = useState('');
  const active = current?.id === track.id;
  const liked = likedIds.has(track.id);

  const onPlay = () => (active ? togglePlay() : playTrack(track, list));

  const onLike = async (e) => {
    e.stopPropagation();
    setErr('');
    try { await toggleLike(track.id); } catch (ex) { setErr(ex.message); }
  };

  const onDelete = async (e) => {
    e.stopPropagation();
    if (!onRemove) return;
    try { await onRemove(track); onRemoved?.(); } catch (ex) { setErr(ex.message); }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.4) }}
      onDoubleClick={onPlay}
      className={`group grid grid-cols-[28px_minmax(0,1fr)_auto] md:grid-cols-[32px_minmax(0,2fr)_minmax(0,1fr)_64px_auto] items-center gap-3 px-3 py-2.5 rounded-2xl transition-colors duration-300 ${
        active ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05]'}`}
    >
      <button onClick={onPlay} className="w-7 h-7 flex items-center justify-center text-white/60 hover:text-white" aria-label={active && playing ? 'Jeda' : 'Putar'}>
        {active && playing ? (
          <Equalizer />
        ) : (
          <>
            <span className="group-hover:hidden text-sm tabular-nums">{index + 1}</span>
            <Play className="hidden group-hover:block w-4 h-4 fill-current" />
          </>
        )}
      </button>

      <div className="flex items-center gap-3 min-w-0">
        <Cover hue={track.hue} hue2={track.hue2} seed={track.id} className="w-10 h-10 shrink-0" rounded="rounded-xl" />
        <div className="min-w-0">
          <p className={`text-sm font-medium truncate ${active ? 'text-lime' : 'text-white'}`}>
            {track.title}
            {track.explicit && <span className="ml-2 text-[10px] px-1 rounded bg-white/15 text-white/70 align-middle">E</span>}
          </p>
          <p className="text-xs text-white/50 truncate">{track.artist?.id ? <Link to={`/artist/${track.artist.id}`} onClick={(e) => e.stopPropagation()} className="hover:text-white hover:underline underline-offset-4">{track.artist.name}</Link> : track.artist?.name}</p>
          {err && <p className="text-[11px] text-rose-300 truncate">{err}</p>}
        </div>
      </div>

      <p className="hidden md:block text-sm text-white/50 truncate">{track.album ? <Link to={`/album/${encodeURIComponent(track.album)}`} onClick={(e) => e.stopPropagation()} className="hover:text-white hover:underline underline-offset-4">{track.album}</Link> : null}</p>
      <p className="hidden md:block text-sm text-white/50 tabular-nums">{formatTime(track.duration)}</p>

      <div className="flex items-center justify-end gap-1">
        {user && (
          <button onClick={onLike} className={`p-2 rounded-full transition ${liked ? 'text-lime' : 'text-white/40 hover:text-white'}`} aria-label={liked ? 'Hapus dari disukai' : 'Suka'}>
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          </button>
        )}
        {user && <AddToPlaylist trackId={track.id} />}
        {onRemove && (
          <button onClick={onDelete} className="p-2 rounded-full text-white/40 hover:text-rose-300 hover:bg-white/10" aria-label="Hapus dari playlist">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function PrimaryButton({ children, className = '', as = 'button', to, ...rest }) {
  const cls = `btn-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed ${className}`;
  if (as === 'link') return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return <button className={cls} {...rest}>{children}</button>;
}

export function GhostButton({ children, className = '', ...rest }) {
  return (
    <button className={`glass-soft inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition disabled:opacity-50 ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function PlayFab({ onClick, playing, label = 'Putar' }) {
  return (
    <motion.button
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      aria-label={label}
      className="relative w-14 h-14 rounded-full bg-lime text-ink flex items-center justify-center shadow-[0_10px_40px_-6px_rgba(255,255,255,0.7)]"
    >
      {playing && <span className="absolute inset-0 rounded-full bg-lime/50 animate-ping-soft" />}
      {playing ? <Pause className="w-6 h-6 fill-current relative" /> : <Play className="w-6 h-6 fill-current ml-0.5 relative" />}
    </motion.button>
  );
}

export { Check, Heart };
