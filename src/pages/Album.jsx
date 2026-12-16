import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock, Music2 } from 'lucide-react';
import { api, formatTime, formatCount } from '../lib/api';
import { usePlayer } from '../contexts/PlayerContext';
import { Cover, TiltCard, TrackRow, Spinner, ErrorNote, PlayFab, EmptyState, Reveal } from '../components/ui';

export default function Album() {
  const { name } = useParams();
  const { playTrack, togglePlay, track, playing } = usePlayer();
  const [album, setAlbum] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setAlbum(await api(`/albums?name=${encodeURIComponent(name)}`));
    } catch (e) {
      setError(e.message);
    }
  }, [name]);

  useEffect(() => { setAlbum(null); load(); }, [load]);

  if (!album && !error) return <Spinner label="Memuat album..." />;
  if (!album) return <ErrorNote message={error} onRetry={load} />;

  const tracks = album.tracks || [];
  const isActive = track && tracks.some((t) => t.id === track.id);
  const onPlayAll = () => {
    if (!tracks.length) return;
    if (isActive) togglePlay();
    else playTrack(tracks[0], tracks);
  };

  return (
    <div className="space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        className="glass-strong relative overflow-hidden rounded-[32px] p-6 md:p-10 flex flex-col md:flex-row gap-8 md:items-end"
      >
        <div className="liquid-blob absolute -right-20 -top-24 w-[420px] h-[420px] opacity-60 pointer-events-none" />
        <div className="relative w-56 md:w-64 shrink-0 mx-auto md:mx-0">
          <TiltCard className="p-3">
            <Cover hue={album.hue} hue2={album.hue2} seed={album.artist_id} className="w-full aspect-square shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]" />
          </TiltCard>
        </div>
        <div className="relative min-w-0 text-center md:text-left">
          <p className="text-xs uppercase tracking-[0.3em] text-white/60">Album</p>
          <h1 className="font-display text-3xl md:text-6xl mt-3 leading-tight">{album.album}</h1>
          <p className="text-sm text-white/55 mt-4">
            {album.artist?.id ? <Link to={`/artist/${album.artist.id}`} className="text-white hover:underline underline-offset-4">{album.artist.name}</Link> : album.artist?.name}
            {' · '}{album.count} lagu · {formatTime(album.duration)} · {formatCount(album.plays)} putaran
          </p>
          <div className="mt-6 flex justify-center md:justify-start">
            <PlayFab onClick={onPlayAll} playing={isActive && playing} label="Putar album" />
          </div>
        </div>
      </motion.section>

      <Reveal>
        {tracks.length === 0 ? (
          <EmptyState icon={Music2} title="Album kosong" text="Belum ada lagu di album ini." />
        ) : (
          <div className="glass-soft rounded-3xl p-2 md:p-3">
            <div className="hidden md:grid grid-cols-[32px_minmax(0,2fr)_minmax(0,1fr)_64px_auto] gap-3 px-3 py-2 text-xs uppercase tracking-widest text-white/40">
              <span>#</span><span>Judul</span><span>Artis</span><span><Clock className="w-3.5 h-3.5" /></span><span />
            </div>
            {tracks.map((t, i) => <TrackRow key={t.id} track={t} index={i} list={tracks} />)}
          </div>
        )}
      </Reveal>
    </div>
  );
}
