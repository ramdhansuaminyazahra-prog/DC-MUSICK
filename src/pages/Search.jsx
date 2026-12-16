import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search as SearchIcon, Music2, Youtube } from 'lucide-react';
import { usePlayer } from '../contexts/PlayerContext';
import { api, formatCount } from '../lib/api';
import { Cover, TrackRow, Reveal, SectionHead, Skeleton, EmptyState, ErrorNote } from '../components/ui';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = (params.get('q') || '').trim();
  const [input, setInput] = useState(q);
  const [tracks, setTracks] = useState(null);
  const [artists, setArtists] = useState(null);
  const [genre, setGenre] = useState('Semua');
  const [error, setError] = useState('');
  const [yt, setYt] = useState(null);
  const [ytErr, setYtErr] = useState('');
  const { playTrack } = usePlayer();

  useEffect(() => {
    if (!q) { setYt(null); return; }
    let cancel = false;
    setYt(null);
    setYtErr('');
    api(`/youtube?q=${encodeURIComponent(q)}`)
      .then((r) => { if (!cancel) setYt(r); })
      .catch((e) => { if (!cancel) setYtErr(e.message); });
    return () => { cancel = true; };
  }, [q]);

  useEffect(() => { setInput(q); }, [q]);

  useEffect(() => {
    const t = setTimeout(() => {
      const next = input.trim();
      if (next !== q) setParams(next ? { q: next } : {});
    }, 350);
    return () => clearTimeout(t);
  }, [input, q, setParams]);

  const load = async () => {
    setError('');
    setTracks(null);
    try {
      const [t, a] = await Promise.all([
        api(`/tracks${q ? `?q=${encodeURIComponent(q)}&limit=100` : '?limit=100'}`),
        artists ? Promise.resolve(artists) : api('/artists'),
      ]);
      setTracks(t);
      setArtists(a);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { load(); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const genres = ['Semua', ...new Set((artists || []).map((a) => a.genre).filter(Boolean))];
  const filtered = (tracks || []).filter((t) => genre === 'Semua' || t.artist?.genre === genre);
  const matchedArtists = (artists || []).filter((a) => !q || a.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-10">
      <Reveal>
        <h1 className="font-display text-3xl md:text-5xl">Cari</h1>
        <label className="relative mt-6 block max-w-2xl">
          <span className="sr-only">Cari lagu atau artis</span>
          <SearchIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-lime" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Judul lagu, nama artis..."
            className="glass-strong w-full rounded-full pl-14 pr-6 py-4 text-base placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-lime/50 transition"
            autoFocus
          />
        </label>
      </Reveal>

      {!q && (
        <Reveal>
          <SectionHead title="Jelajahi genre" />
          <div className="flex flex-wrap gap-3">
            {genres.map((g) => (
              <motion.button
                key={g}
                whileTap={{ scale: 0.95 }}
                onClick={() => setGenre(g)}
                className={`rounded-full px-4 py-2 text-sm font-medium border transition ${
                  genre === g ? 'bg-lime text-ink border-lime' : 'glass-soft border-white/10 text-white/75 hover:text-white'}`}
              >
                {g}
              </motion.button>
            ))}
          </div>
        </Reveal>
      )}

      {error && <ErrorNote message={error} onRetry={load} />}

      {q && matchedArtists.length > 0 && (
        <Reveal>
          <SectionHead title="Artis" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {matchedArtists.slice(0, 4).map((a, i) => (
              <motion.button
                key={a.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                whileHover={{ y: -4 }}
                onClick={() => navigate(`/artist/${a.id}`)}
                className="glass-soft flex items-center gap-4 rounded-2xl p-4 text-left"
              >
                <Cover hue={a.hue} hue2={a.hue2} seed={a.id} rounded="rounded-full" className="w-14 h-14 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">{a.name}</p>
                  <p className="text-xs text-white/50 truncate">{a.genre} · {formatCount(a.monthly_listeners)}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal>
        <SectionHead
          title={q ? `Hasil untuk “${q}”` : 'Semua lagu'}
          subtitle={tracks ? `${filtered.length} lagu` : undefined}
        />
        {!tracks && !error ? (
          <div className="space-y-2">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Music2}
            title="Lagu tidak ditemukan"
            text="Coba kata kunci lain atau pilih genre yang berbeda."
          />
        ) : (
          <div className="glass-soft rounded-3xl p-2 md:p-3">
            {filtered.map((t, i) => <TrackRow key={t.id} track={t} index={i} list={filtered} />)}
          </div>
        )}
      </Reveal>

      {q && (
        <Reveal>
          <SectionHead
            title="Dari YouTube"
            subtitle={yt ? `${yt.length} video` : undefined}
          />
          {ytErr ? (
            <p className="text-sm text-red-300">{ytErr}</p>
          ) : !yt ? (
            <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : (
            <div className="glass-soft rounded-3xl p-2 md:p-3">
              {yt.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => playTrack(t, yt)}
                  className="w-full flex items-center gap-3 rounded-2xl p-2 text-left hover:bg-white/10 transition"
                >
                  <img src={t.thumb} alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{t.title}</span>
                    <span className="block truncate text-sm text-white/50">{t.artist.name}</span>
                  </span>
                  <Youtube className="w-4 h-4 text-white/40 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </Reveal>
      )}
    </div>
  );
}
