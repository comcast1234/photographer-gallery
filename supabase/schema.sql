create extension if not exists pgcrypto;

create table if not exists public.galleries (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text not null default '',
  cover_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  title text not null,
  category text not null default 'Highlights',
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

alter table public.galleries enable row level security;
alter table public.photos enable row level security;
-- The application uses its service-role key exclusively on the server. Do not expose it in NEXT_PUBLIC_* variables.
-- Client browsers read galleries only through the server API, which returns published gallery details and public image URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery-photos', 'gallery-photos', true, 26214400, array['image/jpeg','image/png','image/webp','image/gif','image/avif','image/heic'])
on conflict (id) do update set public = true, file_size_limit = 26214400;
