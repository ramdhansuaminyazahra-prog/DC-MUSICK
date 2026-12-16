import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Shuffle, SkipBack, SkipForward, Repeat, Volume2, Heart, Music2 } from 'lucide-react';
import { Cover, PlayFab } from './ui';
import { usePlayer } from '../contexts/PlayerContext';
import { useAuth } from '../contexts/AuthContext';
import { formatTime } from '../lib/api';

export default function PlayerBar() {
  const { track, playing, progress, togglePlay, next, prev, volume, setVolume, shuffle, setShuffle, repeat, setRepeat } = usePlayer();
  const { user, likedIds, toggleLike } = useAuth();

  const duration = track?.duration || 0;
  const pct = duration ? Math.min(100, (progress / duration) * 100) : 0;
  const liked = track ? likedIds.has(track.id) : false;

  return (
    <AnimatePresence>
      {track && (
        <motion.div
          key="player"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          className="fixed z-40 bottom-[86px] md:bottom-4 left-3 right-3 md:left-[276px] glass-strong rounded-[26px] px-4 md:px-6 py-3 md:py-3.5"
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <motion.div key={track.id} initial={{ rotate: -8, scale: 0.8, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
                <Cover hue={track.hue} hue2={track.hue2} seed={track.id} className={`w-12 h-12 shrink-0 ${playing ? 'animate-pulse-soft' : ''}`} rounded="rounded-xl" />
              </motion.div>
              <Link to="/now" className="min-w-0 block" aria-label="Buka pemutar penuh">
                <p className="text-sm font-semibold truncate">{track.title}</p>
                <p className="text-xs text-white/50 truncate">{track.artist?.name}</p>
              </Link>
              {user && (
                <button onClick={() => toggleLike(track.id)} className={`hidden sm:block p-2 rounded-full ${liked ? 'text-lime' : 'text-white/50 hover:text-white'}`} aria-label="Suka">
                  <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>

            <div className="flex flex-col items-center gap-2 md:col-start-auto">
              <div className="flex items-center gap-4 md:gap-5">
                <button onClick={() => setShuffle(!shuffle)} className={`hidden sm:block p-1.5 ${shuffle ? 'text-lime' : 'text-white/50 hover:text-white'}`} aria-label="Acak">
                  <Shuffle className="w-4 h-4" />
                </button>
                <button onClick={prev} className="p-1.5 text-white/80 hover:text-white" aria-label="Sebelumnya">
                  <SkipBack className="w-5 h-5 fill-current" />
                </button>
                <PlayFab onClick={togglePlay} playing={playing} label={playing ? 'Jeda' : 'Putar'} />
                <button onClick={next} className="p-1.5 text-white/80 hover:text-white" aria-label="Berikutnya">
                  <SkipForward className="w-5 h-5 fill-current" />
                </button>
                <button onClick={() => setRepeat(!repeat)} className={`hidden sm:block p-1.5 ${repeat ? 'text-lime' : 'text-white/50 hover:text-white'}`} aria-label="Ulangi">
                  <Repeat className="w-4 h-4" />
                </button>
              </div>
              <div className="hidden md:flex w-full items-center gap-3 text-[11px] tabular-nums text-white/50">
                <span className="w-9 text-right">{formatTime(progress)}</span>
                <div className="relative flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <motion.div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-lime via-cyan to-violet" animate={{ width: `${pct}%` }} transition={{ duration: 0.25, ease: 'linear' }} />
                </div>
                <span className="w-9">{formatTime(duration)}</span>
              </div>
            </div>

            <div className="hidden md:flex items-center justify-end gap-3">
              <Music2 className="w-4 h-4 text-white/40" />
              <Volume2 className="w-4 h-4 text-white/50" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="range w-28"
                style={{ '--val': `${volume * 100}%` }}
              />
            </div>
          </div>
          <div className="md:hidden mt-2 h-1 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-lime via-cyan to-violet" style={{ width: `${pct}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
