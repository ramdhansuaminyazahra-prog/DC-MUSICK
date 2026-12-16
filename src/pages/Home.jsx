import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Play, ArrowRight, Sparkles, Radio } from 'lucide-react';
import { api, greeting, formatCount, formatTime } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer } from '../contexts/PlayerContext';
import { Cover, TiltCard, Reveal, SectionHead, TrackRow, Skeleton, ErrorNote, PlayFab, Equalizer } from '../components/ui';

export default function Home() {
  const { user, profile } = useAuth();
  const { playTrack, track, playing, togglePlay } = usePlayer();
  const navigate = useNavigate();
  const [tracks, setTracks] = useState(null);
  const [playlists, setPlaylists] = useState(null);
  const [artists, setArtists] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [ytRows, setYtRows] = useState(null);
  const { playTrack: playYT } = usePlayer();

  useEffect(() => {
    let cancel = false;
    Promise.allSettled([
      api('/youtube?q=' + encodeURIComponent('lagu indonesia terbaru')),
      api('/youtube?q=' + encodeURIComponent('top hits')),
    ]).then((res) => {
      if (cancel) return;
      const items = res.filter((r) => r.status === 'fulfilled').flatMap((r) => r.value);
      setYtRows(items.slice(0, 12));
    });
    return () => { cancel = true; };
  }, []);
  const heroRef = useRef(null);

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const heroOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.25]);
  const blobY = useTransform(scrollYProgress, [0, 1], [0, -160]);

  const load = async () => {
    setError('');
    try {
      const [t, p, a] = await Promise.all([api('/tracks'), api('/playlists'), api('/artists')]);
      setTracks(t);
      setPlaylists(p);
      setArtists(a);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user) { setHistory([]); return; }
    api('/history').then(setHistory).catch(() => setHistory([]));
  }, [user, track]);

  const featured = tracks?.[0];
  const isFeaturedActive = featured && track?.id === featured.id;

  const onHeroPlay = () => {
    if (!featured) return;
    if (isFeaturedActive) togglePlay();
    else playTrack(featured, tracks);
  };

  const firstName = profile?.display_name?.split(' ')[0];

  return (
    <div className="space-y-14">
      <section ref={heroRef} className="relative">
        <motion.div
          style={{ y: heroY, scale: heroScale, opacity: heroOpacity }}
          className="glass-strong relative overflow-hidden rounded-[36px] min-h-[360px] md:min-h-[420px] p-6 md:p-12 flex items-center"
        >
          <motion.div style={{ y: blobY }} className="absolute inset-0 pointer-events-none">
            <div className="liquid-blob absolute -right-24 -top-28 w-[460px] h-[460px] md:w-[620px] md:h-[620px]" />
            <div className="liquid-blob liquid-blob-2 absolute -left-28 bottom-[-180px] w-[380px] h-[380px]" />
          </motion.div>

          <div className="relative grid md:grid-cols-[1fr_auto] gap-8 items-center w-full">
            <div>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.6 }}
                className="text-xs md:text-sm uppercase tracking-[0.3em] text-lime"
              >
                {greeting()}{firstName ? `, ${firstName}` : ''}
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
                className="font-display text-4xl sm:text-5xl md:text-6xl leading-[1.05] mt-4 max-w-2xl"
              >
                Musik yang <span className="text-gradient">mengalir</span> di setiap detik
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4, duration: 0.8 }}
                className="mt-5 text-white/60 max-w-lg"
              >
                Temukan lagu baru, kumpulkan playlist, dan dengarkan dengan kualitas yang Anda pilih.
              </motion.p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                {featured && (
                  <div className="flex items-center gap-4">
                    <PlayFab onClick={onHeroPlay} playing={isFeaturedActive && playing} label="Putar lagu unggulan" />
                    <div className="text-sm">
                      <p className="font-semibold">{featured.title}</p>
                      <p className="text-white/50">{featured.artist?.name}</p>
                    </div>
                  </div>
                )}
                <Link to="/search" className="glass-soft inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium hover:bg-white/10 transition">
                  Jelajahi musik <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 1, ease: [0.2, 0.9, 0.2, 1], delay: 0.2 }}
              className="hidden md:block"
            >
              <div className="animate-float">
                {featured ? (
                  <TiltCard className="w-[260px] lg:w-[300px] p-4" onClick={onHeroPlay}>
                    <Cover hue={featured.hue} hue2={featured.hue2} seed={featured.id} className="w-full aspect-square shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]" />
                    <div className="mt-4 flex items-center justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{featured.title}</p>
                        <p className="text-xs text-white/50 truncate">{featured.artist?.name}</p>
                      </div>
                      {isFeaturedActive && playing ? <Equalizer /> : <Radio className="w-4 h-4 text-cyan" />}
                    </div>
                  </TiltCard>
                ) : (
                  <Skeleton className="w-[260px] h-[300px]" />
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {error && <ErrorNote message={error} onRetry={load} />}

      {user && history.length > 0 && (
        <Reveal>
          <SectionHead title="Terakhir diputar" subtitle="Lanjutkan dari tempat Anda berhenti" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {history.slice(0, 4).map((t, i) => (
              <motion.button
                key={t.id}
                onClick={() => playTrack(t, history)}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -4 }}
                className="glass-soft group flex items-center gap-3 rounded-2xl p-2.5 text-left hover:bg-white/10 transition"
              >
                <Cover hue={t.hue} hue2={t.hue2} seed={t.id} className="w-14 h-14 shrink-0" rounded="rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{t.title}</p>
                  <p className="text-xs text-white/50 truncate">{t.artist?.name}</p>
                </div>
                <Play className="w-4 h-4 fill-current text-lime opacity-0 group-hover:opacity-100 transition" />
              </motion.button>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal>
        <SectionHead
          title="Playlist unggulan"
          subtitle="Kurasi dari tim DC MUSICK"
          action={<Link to="/library" className="text-sm text-white/60 hover:text-white inline-flex items-center gap-1">Pustakaan <ArrowRight className="w-4 h-4" /></Link>}
        />
        {!playlists ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-64" />)}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {playlists.map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.6 }}>
                <TiltCard className="p-4 h-full" onClick={() => navigate(`/playlist/${p.id}`)}>
                  <Cover hue={p.hue} hue2={p.hue2} seed={p.id} className="w-full aspect-square" />
                  <p className="font-display mt-4 text-lg leading-tight">{p.title}</p>
                  <p className="text-sm text-white/50 mt-1 line-clamp-2">{p.description}</p>
                  <p className="text-xs text-white/40 mt-3 uppercase tracking-widest">{p.owner_name} · {p.track_count} lagu</p>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        )}
      </Reveal>

      {ytRows === null ? null : ytRows.length > 0 && (
        <Reveal>
          <SectionHead title="Dari YouTube" subtitle="Sampul dan video langsung dari YouTube" />
          <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
            {ytRows.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => playYT(t, ytRows)}
                className="snap-start shrink-0 w-40 text-left group"
              >
                <Cover src={t.thumb} className="w-40 aspect-square transition group-hover:scale-[1.03]" />
                <p className="mt-3 truncate text-sm font-medium">{t.title}</p>
                <p className="truncate text-xs text-white/50">{t.artist.name}</p>
              </button>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal>
        <SectionHead title="Artis populer" subtitle="Didengarkan minggu ini" />
        {!artists ? (
          <div className="flex gap-6">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="w-36 h-44 shrink-0" />)}</div>
        ) : (
          <div className="-mx-4 md:-mx-8 px-4 md:px-8 flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 scroll-smooth">
            {artists.map((a, i) => (
              <motion.button
                key={a.id}
                onClick={() => navigate(`/artist/${a.id}`)}
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.5 }}
                whileHover={{ y: -6 }}
                className="snap-start shrink-0 w-40 text-center group"
              >
                <div className="relative mx-auto w-36 h-36 rounded-full overflow-hidden shadow-[0_20px_40px_-18px_rgba(0,0,0,0.8)] ring-1 ring-white/15">
                  <Cover hue={a.hue} hue2={a.hue2} seed={a.id} rounded="rounded-full" className="w-full h-full" />
                </div>
                <p className="mt-4 font-semibold truncate">{a.name}</p>
                <p className="text-xs text-white/50">{a.genre} · {formatCount(a.monthly_listeners)} pendengar</p>
              </motion.button>
            ))}
          </div>
        )}
      </Reveal>

      <Reveal>
        <SectionHead title="Lagu populer" subtitle="Klik dua kali untuk memutar" />
        {!tracks ? (
          <div className="space-y-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : (
          <div className="glass-soft rounded-3xl p-2 md:p-3">
            {tracks.slice(0, 8).map((t, i) => (
              <TrackRow key={t.id} track={t} index={i} list={tracks} />
            ))}
          </div>
        )}
      </Reveal>
    </div>
  );
}
