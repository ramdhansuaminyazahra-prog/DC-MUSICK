import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { synth } from '../lib/synth';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const PlayerContext = createContext(null);

// Memuat YouTube IFrame API sekali saja
let ytApiPromise = null;
function loadYTApi() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
  }
  return ytApiPromise;
}

export function PlayerProvider({ children }) {
  const { profile } = useAuth();
  const [track, setTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolumeState] = useState(0.6);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const queueRef = useRef(queue);
  const trackRef = useRef(track);
  const volumeRef = useRef(volume);
  const repeatRef = useRef(repeat);
  const audioRef = useRef(null);
  const mutedRef = useRef(null);
  const nextRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytReadyRef = useRef(false);
  const [ytActive, setYtActive] = useState(false);
  queueRef.current = queue;
  trackRef.current = track;
  volumeRef.current = volume;
  repeatRef.current = repeat;

  // Pemutar file audio asli, dipakai jika track punya audio_url
  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('timeupdate', () => setProgress(a.currentTime));
      a.addEventListener('ended', () => {
        if (repeatRef.current) {
          a.currentTime = 0;
          a.play().catch(() => {});
        } else {
          nextRef.current?.();
        }
      });
      a.addEventListener('error', () => setPlaying(false));
      audioRef.current = a;
    }
    return audioRef.current;
  }, []);

  useEffect(() => {
    if (profile?.settings) {
      const v = typeof profile.settings.volume === 'number' ? profile.settings.volume : 0.6;
      setVolumeState(v);
      synth.setVolume(v);
      if (audioRef.current) audioRef.current.volume = v;
      synth.setQuality(profile.settings.quality || 'normal');
    }
  }, [profile]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const t = trackRef.current;
      if (!t) return;
      if (t.youtube_id) {
        const p = ytPlayerRef.current;
        if (p && ytReadyRef.current) setProgress(p.getCurrentTime() || 0);
        return;
      }
      if (t.audio_url) return;
      const elapsed = synth.elapsed();
      const dur = t.duration || 200;
      setProgress(elapsed % dur);
      if (elapsed >= dur && !repeat) {
        clearInterval(id);
        nextRef.current?.();
      }
    }, 250);
    return () => clearInterval(id);
  }, [playing, repeat]);

  const stopYT = useCallback(() => {
    const p = ytPlayerRef.current;
    if (p && ytReadyRef.current) p.pauseVideo();
  }, []);

  const ensureYT = useCallback(async () => {
    await loadYTApi();
    if (!ytPlayerRef.current) {
      ytPlayerRef.current = new window.YT.Player('yt-player', {
        width: '100%',
        height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => {
            ytReadyRef.current = true;
            ytPlayerRef.current.setVolume(Math.round(volumeRef.current * 100));
          },
          onStateChange: (e) => {
            const P = window.YT.PlayerState;
            if (e.data === P.PLAYING) setPlaying(true);
            else if (e.data === P.PAUSED) setPlaying(false);
            else if (e.data === P.ENDED) nextRef.current?.();
          },
        },
      });
    }
    return ytPlayerRef.current;
  }, []);

  const recordPlay = useCallback((t) => {
    api('/history', { method: 'POST', body: { trackId: t.id } }).catch(() => {});
  }, []);

  const playTrack = useCallback((t, list) => {
    if (!t) return;
    if (list) setQueue(list);
    const same = trackRef.current?.id === t.id;

    if (t.youtube_id) {
      synth.stop();
      if (audioRef.current) audioRef.current.pause();
      setYtActive(true);
      setTrack(t);
      setProgress(0);
      setPlaying(true);
      ensureYT()
        .then((p) => {
          if (same && ytReadyRef.current) p.playVideo();
          else p.loadVideoById(t.youtube_id);
        })
        .catch(() => setPlaying(false));
      return;
    }

    stopYT();
    setYtActive(false);

    if (t.audio_url) {
      synth.stop();
      const a = getAudio();
      a.volume = volumeRef.current;
      if (!same || !a.src) {
        a.src = t.audio_url;
        setProgress(0);
      }
      a.play().catch(() => setPlaying(false));
      setTrack(t);
      setPlaying(true);
      if (!same && profile) recordPlay(t);
      return;
    }

    if (audioRef.current) audioRef.current.pause();
    if (same) {
      synth.play(t);
      setPlaying(true);
      return;
    }
    synth.stop();
    setTrack(t);
    setProgress(0);
    synth.play(t);
    setPlaying(true);
    if (profile) recordPlay(t);
  }, [profile, recordPlay, getAudio, ensureYT, stopYT]);

  const togglePlay = useCallback(() => {
    const t = trackRef.current;
    if (!t) return;
    if (t.youtube_id) {
      const p = ytPlayerRef.current;
      if (!p || !ytReadyRef.current) return;
      if (playing) { p.pauseVideo(); setPlaying(false); }
      else { p.playVideo(); setPlaying(true); }
      return;
    }
    if (t.audio_url) {
      const a = getAudio();
      if (playing) {
        a.pause();
        setPlaying(false);
      } else {
        a.play().catch(() => setPlaying(false));
        setPlaying(true);
      }
      return;
    }
    if (playing) {
      synth.pause();
      setPlaying(false);
    } else {
      synth.play(t);
      setPlaying(true);
    }
  }, [playing, getAudio]);

  const next = useCallback(() => {
    const list = queueRef.current;
    const t = trackRef.current;
    if (!list.length || !t) return;
    const idx = list.findIndex((x) => x.id === t.id);
    const nextIdx = shuffle ? Math.floor(Math.random() * list.length) : (idx + 1) % list.length;
    playTrack(list[nextIdx]);
  }, [shuffle, playTrack]);

  nextRef.current = next;

  const prev = useCallback(() => {
    const list = queueRef.current;
    const t = trackRef.current;
    if (!list.length || !t) return;
    const elapsed = t.youtube_id
      ? (ytPlayerRef.current?.getCurrentTime?.() || 0)
      : (t.audio_url ? (audioRef.current?.currentTime || 0) : synth.elapsed());
    if (elapsed > 4) {
      if (t.youtube_id) {
        if (ytReadyRef.current) ytPlayerRef.current.seekTo(0, true);
        setProgress(0);
      } else if (t.audio_url) {
        getAudio().currentTime = 0;
        setProgress(0);
      } else {
        setProgress(0);
        playTrack(t);
      }
      return;
    }
    const idx = list.findIndex((x) => x.id === t.id);
    playTrack(list[(idx - 1 + list.length) % list.length]);
  }, [playTrack, getAudio]);

  const setVolume = useCallback((v) => {
    const n = Math.max(0, Math.min(1, v));
    setVolumeState(n);
    synth.setVolume(n);
    if (audioRef.current) audioRef.current.volume = n;
    if (ytReadyRef.current && ytPlayerRef.current) ytPlayerRef.current.setVolume(Math.round(n * 100));
  }, []);

  const toggleMute = useCallback(() => {
    if (volumeRef.current > 0) {
      mutedRef.current = volumeRef.current;
      setVolume(0);
    } else {
      setVolume(mutedRef.current || 0.6);
    }
  }, [setVolume]);

  const seekBy = useCallback((sec) => {
    const t = trackRef.current;
    if (t?.youtube_id) {
      const p = ytPlayerRef.current;
      if (p && ytReadyRef.current) p.seekTo(Math.max(0, p.getCurrentTime() + sec), true);
      return;
    }
    if (!t?.audio_url || !audioRef.current) return;
    const a = audioRef.current;
    a.currentTime = Math.max(0, Math.min(a.duration || 0, a.currentTime + sec));
  }, []);

  // Pintasan keyboard: spasi, panah, M, N, P (diabaikan saat mengetik)
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      const tag = el && el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === ' ' || k === 'Spacebar') { e.preventDefault(); togglePlay(); }
      else if (k === 'ArrowRight') seekBy(5);
      else if (k === 'ArrowLeft') seekBy(-5);
      else if (k === 'ArrowUp') { e.preventDefault(); setVolume(volumeRef.current + 0.05); }
      else if (k === 'ArrowDown') { e.preventDefault(); setVolume(volumeRef.current - 0.05); }
      else if (k === 'm' || k === 'M') toggleMute();
      else if (k === 'n' || k === 'N') next();
      else if (k === 'p' || k === 'P') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, seekBy, setVolume, toggleMute, next, prev]);

  const value = useMemo(() => ({
    track, queue, playing, progress, volume, shuffle, repeat,
    playTrack, togglePlay, next, prev, setVolume, toggleMute, seekBy,
    setShuffle, setRepeat,
  }), [track, queue, playing, progress, volume, shuffle, repeat, playTrack, togglePlay, next, prev, setVolume, toggleMute, seekBy]);

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {/* Video YouTube tetap terlihat (kecil) saat lagu dari YouTube diputar */}
      <div className={`fixed right-4 bottom-32 z-30 w-72 aspect-video overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl ${ytActive ? '' : 'hidden'}`}>
        <div id="yt-player" className="w-full h-full" />
      </div>
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer harus digunakan di dalam PlayerProvider');
  return ctx;
}
