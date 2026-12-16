-- Jalankan di Supabase → SQL Editor (sekali saja)

alter table purchases add column if not exists status text not null default 'paid';
alter table purchases add column if not exists order_id text unique;
alter table profiles add column if not exists is_admin boolean not null default false;
alter table tracks add column if not exists audio_url text;
alter table tracks add column if not exists lyrics text;

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null,
  message text not null,
  status text not null default 'baru',
  created_at timestamptz not null default now()
);
alter table reports enable row level security;
create policy "buat laporan sendiri" on reports for insert to authenticated with check (auth.uid() = user_id);

-- Jadikan akunmu admin (ganti UUID dengan id akunmu dari tabel profiles):
-- update profiles set is_admin = true where id = 'UUID-KAMU';
