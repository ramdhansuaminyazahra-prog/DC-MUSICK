import { createClient } from '@supabase/supabase-js';

// Klien Supabase untuk server (memakai service role, hanya dipakai di api/).
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default supabase;
