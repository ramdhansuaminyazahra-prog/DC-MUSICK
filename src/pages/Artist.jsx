import { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, UserCheck, ArrowLeft, Disc3, Headphones } from 'lucide-react';
import { api, formatCount, formatTime } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer } from '../contexts/PlayerContext';
import { Cover, TiltCard, TrackRow, Spinner, ErrorNote, PlayFab, GhostButton, PrimaryButton, Reveal, SectionHead } from '../components/ui';

export default function Artist() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playTrack, togglePlay, track, playing } = usePlayer();
  const [artist, setArtist] = useState(null);
  const [followed, setFollowed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setArtist(await api(`/artists?id=${id}`));
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => { setArtist(null); load(); }, [load]);

  useEffect(() => {
    if (!user) { setFollowed(false); return; }
    api('/follows').then((d) => setFollowed(d.ids.includes(Number(id)))).catch(() => {});
  }, [user, id]);

  if (!artist && !error) return <Spinner label="Memuat artis..." />;
  if (!artist) return <ErrorNote message={error} onRetry={load} />;

  const tracks = artist.tracks || [];
  const albums = [...new Map(tracks.filter((t) => t.album).map((t) => [t.album, t])).values()];
  const isActive = track && tracks.some((t) => t.id === track.id);

  const onPlayAll = () => {
    if (!tracks.length) return;
    if (isActive) togglePlay();
    else playTrack(tracks[0], tracks);
  };

  const toggleFollow = async () => {
    if (!user) { navigate('/login', { state: { from: `/artist/${id}` } }); return; }
    setBusy(true);
    setError('');
    try {
      await api('/follows', { method: followed ? 'DELETE' : 'POST', body: { artistId: artist.id } });
      setFollowed(!followed);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-10">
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
        <div className="relative w-48 md:w-60 shrink-0 mx-auto md:mx-0">
          <Cover hue={artist.hue} hue2={artist.hue2} seed={artist.id} rounded="rounded-full" className="w-full aspect-square shadow-[0_30px_70px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/20" />
        </div>
        <div className="relative min-w-0 text-center md:text-left">
          <p className="text-xs uppercase tracking-[0.3em] text-white/60">Artis · {artist.genre}</p>
          <h1 className="font-display text-4xl md:text-6xl mt-3 leading-tight">{artist.name}</h1>
          <p className="text-sm text-white/50 mt-3 inline-flex items-center gap-2"><Headphones className="w-4 h-4" /> {formatCount(artist.monthly_listeners)} pendengar bulanan</p>
          {artist.bio && <p className="text-white/60 mt-4 max-w-xl">{artist.bio}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-4">
            <PlayFab onClick={onPlayAll} playing={isActive && playing} label="Putar artis" />
            <GhostButton onClick={toggleFollow} disabled={busy} aria-pressed={followed}>
              {followed ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {followed ? 'Mengikuti' : 'Ikuti'}
            </GhostButton>
          </div>
        </div>
      </motion.section>

      {error && <ErrorNote message={error} />}

      <Reveal>
        <SectionHead title="Lagu populer" subtitle="Diurutkan berdasarkan jumlah putar" />
        {tracks.length === 0 ? (
          <div className="glass-soft rounded-3xl p-6 text-sm text-white/55">Belum ada lagu dari artis ini.</div>
        ) : (
          <div className="glass-soft rounded-3xl p-2 md:p-3">
            {tracks.map((t, i) => <TrackRow key={t.id} track={t} index={i} list={tracks} />)}
          </div>
        )}
      </Reveal>

      {albums.length > 0 && (
        <Reveal>
          <SectionHead title="Album" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {albums.map((t, i) => (
              <motion.div key={t.album} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                <TiltCard className="p-4" onClick={() => navigate(`/album/${encodeURIComponent(t.album)}`)}>
                  <Cover hue={t.hue} hue2={t.hue2} seed={t.id} className="w-full aspect-square" />
                  <p className="font-semibold mt-4 truncate">{t.album}</p>
                  <p className="text-xs text-white/45 mt-1 inline-flex items-center gap-1.5"><Disc3 className="w-3.5 h-3.5" /> Album</p>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </Reveal>
      )}
    </div>
  );
}
