import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Trash2, ListMusic, Heart, History, Music2, Mic2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Cover, TiltCard, TrackRow, Modal, Spinner, EmptyState, ErrorNote, PrimaryButton, GhostButton, Reveal } from '../components/ui';

const TABS = [
  { id: 'playlists', label: 'Playlist saya', icon: ListMusic },
  { id: 'liked', label: 'Disukai', icon: Heart },
  { id: 'artists', label: 'Artis', icon: Mic2 },
  { id: 'history', label: 'Riwayat', icon: History },
];

export default function Library() {
  const { likedTracks, loadLibrary } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('playlists');
  const [lists, setLists] = useState(null);
  const [history, setHistory] = useState(null);
  const [followed, setFollowed] = useState(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', description: '' });
  const [formErr, setFormErr] = useState('');
  const [saving, setSaving] = useState(false);

  const loadLists = async () => {
    setError('');
    try { setLists(await api('/playlists?mine=1')); } catch (e) { setError(e.message); }
  };
  const loadHistory = async () => {
    try { setHistory(await api('/history')); } catch (e) { setError(e.message); }
  };

  useEffect(() => { loadLists(); loadHistory(); loadLibrary(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    api('/follows?details=1').then((d) => setFollowed(d.artists)).catch((e) => setError(e.message));
  }, []);

  const validate = () => {
    const t = form.title.trim();
    if (t.length < 2) return 'Judul playlist minimal 2 karakter';
    if (t.length > 60) return 'Judul playlist maksimal 60 karakter';
    return '';
  };

  const createPlaylist = async (e) => {
    e.preventDefault();
    const msg = validate();
    setFormErr(msg);
    if (msg) return;
    setSaving(true);
    try {
      const p = await api('/playlists', { method: 'POST', body: { title: form.title.trim(), description: form.description.trim() } });
      setCreating(false);
      setForm({ title: '', description: '' });
      navigate(`/playlist/${p.id}`);
    } catch (err) {
      setFormErr(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deletePlaylist = async (id) => {
    if (!window.confirm('Hapus playlist ini? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      await api('/playlists', { method: 'DELETE', body: { id } });
      loadLists();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-8">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-cyan">Koleksi Anda</p>
            <h1 className="font-display text-3xl md:text-5xl mt-2">Pustakaan</h1>
          </div>
          <PrimaryButton onClick={() => setCreating(true)}>
            <Plus className="w-4 h-4" /> Buat playlist
          </PrimaryButton>
        </div>
      </Reveal>

      <div className="glass-soft inline-flex p-1.5 rounded-full gap-1 max-w-full overflow-x-auto" role="tablist">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition ${active ? 'text-ink' : 'text-white/70 hover:text-white'}`}
            >
              {active && <motion.span layoutId="lib-tab" className="absolute inset-0 rounded-full bg-lime" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <Icon className="relative w-4 h-4" />
              <span className="relative">{t.label}</span>
            </button>
          );
        })}
      </div>

      {error && <ErrorNote message={error} />}

      {tab === 'playlists' && (
        !lists ? <Spinner label="Memuat playlist..." /> : lists.length === 0 ? (
          <EmptyState
            icon={ListMusic}
            title="Belum ada playlist"
            text="Buat playlist pertama Anda dan tambahkan lagu favorit dari halaman beranda atau pencarian."
            action={<PrimaryButton onClick={() => setCreating(true)}><Plus className="w-4 h-4" /> Buat playlist</PrimaryButton>}
          />
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {lists.map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <TiltCard className="p-4" onClick={() => navigate(`/playlist/${p.id}`)}>
                  <div className="flex gap-4 items-center">
                    <Cover hue={p.hue} hue2={p.hue2} seed={p.id} className="w-24 h-24 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-lg truncate">{p.title}</p>
                      <p className="text-sm text-white/50 line-clamp-2">{p.description || 'Tanpa deskripsi'}</p>
                      <p className="text-xs text-white/40 mt-2 uppercase tracking-widest">{p.track_count} lagu</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); deletePlaylist(p.id); }}
                      className="p-2 rounded-full text-white/40 hover:text-rose-300 hover:bg-white/10 self-start"
                      aria-label="Hapus playlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        )
      )}

      {tab === 'liked' && (
        likedTracks.length === 0 ? (
          <EmptyState icon={Heart} title="Belum ada lagu disukai" text="Tekan ikon hati pada lagu untuk menyimpannya di sini." action={<Link to="/" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold">Temukan lagu</Link>} />
        ) : (
          <div className="glass-soft rounded-3xl p-2 md:p-3">
            {likedTracks.map((t, i) => <TrackRow key={t.id} track={t} index={i} list={likedTracks} />)}
          </div>
        )
      )}

      {tab === 'artists' && (
        !followed ? <Spinner label="Memuat artis..." /> : followed.length === 0 ? (
          <EmptyState icon={Mic2} title="Belum mengikuti artis" text="Buka halaman artis lalu tekan Ikuti untuk melihatnya di sini." action={<Link to="/search" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold">Cari artis</Link>} />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {followed.map((a) => (
              <TiltCard key={a.id} className="p-5 text-center" onClick={() => navigate(`/artist/${a.id}`)}>
                <Cover hue={a.hue} hue2={a.hue2} seed={a.id} rounded="rounded-full" className="w-28 h-28 mx-auto" />
                <p className="font-semibold mt-4 truncate">{a.name}</p>
                <p className="text-xs text-white/45 mt-1">{a.genre}</p>
              </TiltCard>
            ))}
          </div>
        )
      )}

      {tab === 'history' && (
        !history ? <Spinner label="Memuat riwayat..." /> : history.length === 0 ? (
          <EmptyState icon={Music2} title="Riwayat masih kosong" text="Lagu yang Anda putar akan muncul di sini." />
        ) : (
          <div className="glass-soft rounded-3xl p-2 md:p-3">
            {history.map((t, i) => <TrackRow key={t.id} track={t} index={i} list={history} />)}
          </div>
        )
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="Playlist baru">
        <form onSubmit={createPlaylist} className="space-y-4" noValidate>
          <div>
            <label htmlFor="pl-title" className="text-xs uppercase tracking-widest text-white/50">Judul</label>
            <input
              id="pl-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Musik untuk begadang"
              className="mt-2 w-full rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3 focus:outline-none focus:border-lime/60"
            />
          </div>
          <div>
            <label htmlFor="pl-desc" className="text-xs uppercase tracking-widest text-white/50">Deskripsi</label>
            <textarea
              id="pl-desc"
              rows={3}
              maxLength={200}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-2 w-full rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3 focus:outline-none focus:border-lime/60 resize-none"
            />
          </div>
          <ErrorNote message={formErr} />
          <div className="flex justify-end gap-3 pt-2">
            <GhostButton type="button" onClick={() => setCreating(false)}>Batal</GhostButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Buat'}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
