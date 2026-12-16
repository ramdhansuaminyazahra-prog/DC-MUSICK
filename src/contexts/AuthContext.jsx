import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import supabase from '../lib/supabase';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [likedIds, setLikedIds] = useState(new Set());
  const [likedTracks, setLikedTracks] = useState([]);
  const [loading, setLoading] = useState(true);

  const user = session?.user ?? null;

  const loadLibrary = useCallback(async () => {
    try {
      const { ids, tracks } = await api('/likes');
      setLikedIds(new Set(ids));
      setLikedTracks(tracks);
    } catch (err) {
      console.error('Gagal memuat koleksi:', err);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await api('/me');
      setProfile(data);
      return data;
    } catch (err) {
      console.error('Gagal memuat profil:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLikedIds(new Set());
      setLikedTracks([]);
      return;
    }
    refreshProfile();
    loadLibrary();
  }, [user?.id, refreshProfile, loadLibrary]);

  const updateProfile = async (patch) => {
    const data = await api('/me', { method: 'PUT', body: patch });
    setProfile(data);
    return data;
  };

  const toggleLike = async (trackId) => {
    if (!user) throw new Error('Silakan masuk untuk menyukai lagu');
    const liked = likedIds.has(trackId);
    await api('/likes', { method: liked ? 'DELETE' : 'POST', body: { trackId } });
    await loadLibrary();
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const value = useMemo(() => ({
    user,
    session,
    profile,
    loading,
    likedIds,
    likedTracks,
    refreshProfile,
    updateProfile,
    toggleLike,
    loadLibrary,
    signOut,
  }), [user, session, profile, loading, likedIds, likedTracks, refreshProfile, loadLibrary]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
