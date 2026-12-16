import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shuffle, SkipBack, SkipForward, Repeat, Heart, Share2, Moon, Music2, Check } from 'lucide-react';
import { usePlayer } from '../contexts/PlayerContext';
import { useAuth } from '../contexts/AuthContext';
import { Cover, PlayFab, Equalizer, EmptyState, GhostButton } from '../components/ui';
import { formatTime } from '../lib/api';

const SLEEP_OPTIONS = [0, 15, 30, 60];

export default function NowPlaying() {
  const { track, queue, playing, progress, togglePlay, next, prev, playTrack, shuffle, setShuffle, repeat, setRepeat } = usePlayer();
  const { user, likedIds, toggleLike } = useAuth();
  const [sleepMin, setSleepMin] = useState(0);
  const [sleepEnd, setSleepEnd] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [note, setNote] = useState('');
  const latest = useRef({ playing, togglePlay });
  latest.current = { playing, togglePlay };

  useEffect(() => {
    if (!sleepEnd) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const stop = setTimeout(() => {
      if (latest.current.playing) latest.current.togglePlay();
      setSleepEnd(null);
      setSleepMin(0);
    }, Math.max(0, sleepEnd - Date.now()));
    return () => { clearInterval(tick); clearTimeout(stop); };
  }, [sleepEnd]);

  if (!track) {
    return (
      <EmptyState
        icon={Music2}
        title="Belum ada lagu diputar"
        text="Pilih lagu dari beranda atau pencarian untuk membuka pemutar penuh."
        action={<Link to="/" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold">Ke beranda</Link>}
      />
    );
  }

  const liked = likedIds.has(track.id);
  const duration = track.duration || 0;
  const pct = duration ? Math.min(100, (progress / duration) * 100) : 0;
  const remaining = sleepEnd ? Math.max(0, Math.ceil((sleepEnd - now) / 1000)) : 0;

  const setSleep = (m) => {
    setSleepMin(m);
    setNow(Date.now());
    setSleepEnd(m ? Date.now() + m * 60000 : null);
  };

  const share = async () => {
    const url = track.album
      ? `${window.location.origin}/album/${encodeURIComponent(track.album)}`
      : `${window.location.origin}/artist/${track.artist?.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setNote('Tautan disalin');
    } catch {
      setNote('Gagal menyalin tautan');
    }
    setTimeout(() => setNote(''), 2400);
  };

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
        className="glass-strong relative overflow-hidden rounded-[36px] p-6 md:p-10 flex flex-col items-center text-center"
      >
        <div className="liquid-blob absolute -left-24 -top-24 w-[420px] h-[420px] opacity-50 pointer-events-none" />
        <div className="relative w-full max-w-sm mx-auto">
          <motion.div
            key={track.id}
            initial={{ scale: 0.9, rotate: -4, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
            className={`${playing ? 'animate-pulse-soft' : ''} rounded-[32px] shadow-[0_40px_90px_-25px_rgba(255,255,255,0.35)] ring-1 ring-white/25`}
          >
            <Cover hue={track.hue} hue2={track.hue2} seed={track.id} className="w-full aspect-square" rounded="rounded-[32px]" />
          </motion.div>
        </div>

        <div className="relative mt-8 min-w-0 w-full">
          <h1 className="font-display text-2xl md:text-4xl truncate">{track.title}</h1>
          <p className="mt-2 text-white/60">
            {track.artist?.id ? <Link to={`/artist/${track.artist.id}`} className="hover:text-white hover:underline underline-offset-4">{track.artist.name}</Link> : track.artist?.name}
            {track.album && <> · {track.album}</>}
          </p>
        </div>

        <div className="relative mt-8 w-full max-w-xl">
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-white via-zinc-300 to-zinc-500 shadow-[0_0_14px_rgba(255,255,255,0.6)]" animate={{ width: `${pct}%` }} transition={{ duration: 0.25, ease: 'linear' }} />
          </div>
          <div className="flex justify-between text-xs tabular-nums text-white/45 mt-2">
            <span>{formatTime(progress)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="relative mt-6 flex items-center gap-5 md:gap-7">
          <button onClick={() => setShuffle(!shuffle)} className={`p-2 ${shuffle ? 'text-white' : 'text-white/45 hover:text-white'}`} aria-label="Acak" aria-pressed={shuffle}>
            <Shuffle className="w-5 h-5" />
          </button>
          <button onClick={prev} className="p-2 text-white/85 hover:text-white" aria-label="Sebelumnya">
            <SkipBack className="w-7 h-7 fill-current" />
          </button>
          <PlayFab onClick={togglePlay} playing={playing} label={playing ? 'Jeda' : 'Putar'} />
          <button onClick={next} className="p-2 text-white/85 hover:text-white" aria-label="Berikutnya">
            <SkipForward className="w-7 h-7 fill-current" />
          </button>
          <button onClick={() => setRepeat(!repeat)} className={`p-2 ${repeat ? 'text-white' : 'text-white/45 hover:text-white'}`} aria-label="Ulangi" aria-pressed={repeat}>
            <Repeat className="w-5 h-5" />
          </button>
        </div>

        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          {user && (
            <button onClick={() => toggleLike(track.id)} className={`glass-soft inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${liked ? 'text-white' : 'text-white/70 hover:text-white'}`}>
              <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} /> {liked ? 'Disukai' : 'Suka'}
            </button>
          )}
          <GhostButton onClick={share}>
            {note === 'Tautan disalin' ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            {note || 'Bagikan'}
          </GhostButton>
          <div className="glass-soft inline-flex items-center gap-1 rounded-full p-1" role="group" aria-label="Timer tidur">
            <Moon className="w-4 h-4 ml-2 text-white/50" />
            {SLEEP_OPTIONS.map((m) => (
              <button
                key={m}
                onClick={() => setSleep(m)}
                aria-pressed={sleepMin === m}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${sleepMin === m ? 'bg-white text-ink' : 'text-white/65 hover:text-white'}`}
              >
                {m === 0 ? 'Mati' : `${m}m`}
              </button>
            ))}
            {sleepEnd && <span className="px-2 text-xs tabular-nums text-white/60">{formatTime(remaining)}</span>}
          </div>
        </div>
      </motion.section>

      <aside className="glass-soft rounded-[32px] p-4 md:p-5 flex flex-col max-h-[80vh] lg:sticky lg:top-28">
        <div className="flex items-center justify-between px-2 pb-3">
          <h2 className="font-display text-lg">Antrean</h2>
          <span className="text-xs text-white/45 uppercase tracking-widest">{queue.length} lagu</span>
        </div>
        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {queue.length === 0 && <p className="px-2 text-sm text-white/50">Antrean kosong.</p>}
          {queue.map((t, i) => {
            const active = t.id === track.id;
            return (
              <motion.button
                key={`${t.id}-${i}`}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                onClick={() => playTrack(t)}
                className={`w-full flex items-center gap-3 rounded-2xl p-2 text-left transition ${active ? 'bg-white/10 ring-1 ring-white/20' : 'hover:bg-white/[0.06]'}`}
              >
                <Cover hue={t.hue} hue2={t.hue2} seed={t.id} className="w-11 h-11 shrink-0" rounded="rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm truncate ${active ? 'text-white font-semibold' : 'text-white/90'}`}>{t.title}</p>
                  <p className="text-xs text-white/45 truncate">{t.artist?.name}</p>
                </div>
                {active && playing ? <Equalizer /> : <span className="text-xs tabular-nums text-white/40">{formatTime(t.duration)}</span>}
              </motion.button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
