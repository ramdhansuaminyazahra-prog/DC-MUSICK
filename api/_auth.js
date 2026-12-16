import supabase from './db-client.js';

export const DEFAULT_SETTINGS = {
  quality: 'normal',
  volume: 0.6,
  reduceMotion: false,
  explicit: true,
  crossfade: false,
};

export async function requireUser(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu' });
    return null;
  }
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    res.status(401).json({ error: 'Sesi tidak valid, silakan masuk ulang' });
    return null;
  }
  return user;
}

export async function ensureProfile(user) {
  const { data, error: findErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  if (findErr) throw findErr;
  if (data) return data;

  const base = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Pengguna';
  const { data: created, error } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      email: user.email,
      display_name: String(base).slice(0, 40),
      role: 'listener',
      bio: '',
      avatar_hue: Math.floor(Math.random() * 360),
      settings: DEFAULT_SETTINGS,
    })
    .select()
    .single();
  if (error) throw error;
  return created;
}

export async function withArtists(tracks) {
  const ids = [...new Set(tracks.map((t) => t.artist_id).filter(Boolean))];
  let map = {};
  if (ids.length) {
    const { data, error } = await supabase
      .from('artists')
      .select('id,name,genre,hue,hue2')
      .in('id', ids);
    if (error) throw error;
    map = Object.fromEntries(data.map((a) => [a.id, a]));
  }
  return tracks.map((t) => ({
    ...t,
    artist: map[t.artist_id] || { id: null, name: 'Tidak diketahui', genre: '', hue: 200, hue2: 300 },
  }));
}
