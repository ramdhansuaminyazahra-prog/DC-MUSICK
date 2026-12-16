import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock } from 'lucide-react';
import { api, formatTime } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer } from '../contexts/PlayerContext';
import { Cover, TiltCard, TrackRow, Spinner, ErrorNote, PlayFab, EmptyState } from '../components/ui';
import { Music2 } from 'lucide-react';

export default function PlaylistPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { playTrack, togglePlay, track, playing } = usePlayer();
  const [playlist, setPlaylist] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      setPlaylist(await api(`/playlists?id=${id}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading && !playlist) return <Spinner label="Memuat playlist..." />;
  if (error && !playlist) return <ErrorNote message={error} onRetry={load} />;

  const tracks = playlist.tracks || [];
  const isOwner = !!user && user.id === playlist.owner_id;
  const total = tracks.reduce((s, t) => s + (t.duration || 0), 0);
  const isPlaylistActive = track && tracks.some((t) => t.id === track.id);

  const onPlayAll = () => {
    if (!tracks.length) return;
    if (isPlaylistActive) togglePlay();
    else playTrack(tracks[0], tracks);
  };

  const removeTrack = async (t) => {
    await api('/playlist-items', { method: 'DELETE', body: { playlistId: playlist.id, trackId: t.id } });
    load();
  };

  return (
    <div className="space-y-8">
      <Link to="/library" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        className="glass-strong relative overflow-hidden rounded-[32px] p-6 md:p-10 flex flex-col md:flex-row gap-8 md:items-end"
      >
        <div className="liquid-blob absolute -right-20 -top-24 w-[420px] h-[420px] opacity-70 pointer-events-none" style={{ background: `linear-gradient(135deg, hsl(0 0% ${40 + ((playlist.hue) % 40)}%), hsl(0 0% ${40 + ((playlist.hue2) % 40)}%))` }} />
        <div className="relative w-56 md:w-64 shrink-0 mx-auto md:mx-0">
          <TiltCard className="p-3">
            <Cover hue={playlist.hue} hue2={playlist.hue2} seed={playlist.id} className="w-full aspect-square shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]" />
          </TiltCard>
        </div>
        <div className="relative min-w-0 text-center md:text-left">
          <p className="text-xs uppercase tracking-[0.3em] text-lime">Playlist</p>
          <h1 className="font-display text-3xl md:text-6xl mt-3 leading-tight">{playlist.title}</h1>
          {playlist.description && <p className="text-white/60 mt-4 max-w-xl">{playlist.description}</p>}
          <p className="text-sm text-white/50 mt-4">
            {playlist.owner_name || 'DC MUSICK'} · {tracks.length} lagu · {formatTime(total)}
          </p>
          <div className="mt-6 flex justify-center md:justify-start">
            <PlayFab onClick={onPlayAll} playing={isPlaylistActive && playing} label="Putar playlist" />
          </div>
        </div>
      </motion.section>

      {error && <ErrorNote message={error} onRetry={load} />}

      {tracks.length === 0 ? (
        <EmptyState icon={Music2} title="Playlist masih kosong" text={isOwner ? 'Tambahkan lagu lewat tombol plus pada daftar lagu.' : 'Belum ada lagu di playlist ini.'} />
      ) : (
        <div className="glass-soft rounded-3xl p-2 md:p-3">
          <div className="hidden md:grid grid-cols-[32px_minmax(0,2fr)_minmax(0,1fr)_64px_auto] gap-3 px-3 py-2 text-xs uppercase tracking-widest text-white/40">
            <span>#</span><span>Judul</span><span>Album</span><span><Clock className="w-3.5 h-3.5" /></span><span />
          </div>
          {tracks.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              index={i}
              list={tracks}
              onRemove={isOwner ? removeTrack : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
