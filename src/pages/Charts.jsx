import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Sparkles } from 'lucide-react';
import { api, formatCount } from '../lib/api';
import { usePlayer } from '../contexts/PlayerContext';
import { Cover, TiltCard, TrackRow, Spinner, ErrorNote, Reveal, Skeleton } from '../components/ui';

const TABS = [
  { id: 'top', label: 'Teratas', icon: TrendingUp },
  { id: 'new', label: 'Terbaru', icon: Sparkles },
];

export default function Charts() {
  const [tab, setTab] = useState('top');
  const [tracks, setTracks] = useState(null);
  const [error, setError] = useState('');
  const { playTrack } = usePlayer();

  const load = useCallback(async () => {
    setError('');
    setTracks(null);
    try {
      setTracks(await api(`/tracks?limit=50${tab === 'new' ? '&sort=new' : ''}`));
    } catch (e) {
      setError(e.message);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-10">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-white/50">Tangga lagu</p>
        <h1 className="font-display text-3xl md:text-5xl mt-2">Chart</h1>
      </Reveal>

      <div className="glass-soft inline-flex p-1.5 rounded-full gap-1" role="tablist">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${active ? 'text-ink' : 'text-white/70 hover:text-white'}`}
            >
              {active && <motion.span layoutId="chart-tab" className="absolute inset-0 rounded-full bg-white" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <Icon className="relative w-4 h-4" />
              <span className="relative">{t.label}</span>
            </button>
          );
        })}
      </div>

      <ErrorNote message={error} onRetry={load} />

      {!tracks && !error ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : tracks && tracks.length > 0 && (
        <>
          <div className="grid md:grid-cols-3 gap-5">
            {tracks.slice(0, 3).map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1, duration: 0.6 }}>
                <TiltCard className="p-5 h-full" onClick={() => playTrack(t, tracks)}>
                  <div className="flex items-start gap-4">
                    <span className="font-display text-5xl text-white/90 leading-none">{i + 1}</span>
                    <Cover hue={t.hue} hue2={t.hue2} seed={t.id} className="w-20 h-20 shrink-0" rounded="rounded-2xl" />
                  </div>
                  <p className="font-semibold mt-5 truncate">{t.title}</p>
                  <p className="text-sm text-white/50 truncate">{t.artist?.name}</p>
                  <p className="text-xs text-white/40 mt-3 uppercase tracking-widest">{formatCount(t.plays)} putaran</p>
                </TiltCard>
              </motion.div>
            ))}
          </div>
          <div className="glass-soft rounded-3xl p-2 md:p-3">
            {tracks.slice(3).map((t, i) => <TrackRow key={t.id} track={t} index={i + 3} list={tracks} />)}
          </div>
        </>
      )}
      {tracks && tracks.length === 0 && <div className="glass-soft rounded-3xl p-6 text-sm text-white/55">Belum ada lagu.</div>}
    </div>
  );
}
