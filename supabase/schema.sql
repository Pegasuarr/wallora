-- Run this entire file in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.wallpapers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  image_url text not null,
  storage_path text,
  variants jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.wallpaper_categories (
  wallpaper_id uuid not null references public.wallpapers(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (wallpaper_id, category_id)
);

alter table public.categories enable row level security;
alter table public.wallpapers enable row level security;
alter table public.wallpaper_categories enable row level security;

-- Public visitors can read the gallery. Only authenticated admins can write.
create policy "Public can read categories" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all to authenticated using (true) with check (true);
create policy "Public can read wallpapers" on public.wallpapers for select using (true);
create policy "Admins manage wallpapers" on public.wallpapers for all to authenticated using (true) with check (true);
create policy "Public can read wallpaper categories" on public.wallpaper_categories for select using (true);
create policy "Admins manage wallpaper categories" on public.wallpaper_categories for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wallpapers', 'wallpapers', true, 20971520, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true;

create policy "Public can view wallpaper files" on storage.objects
for select using (bucket_id = 'wallpapers');
create policy "Authenticated admins upload wallpaper files" on storage.objects
for insert to authenticated with check (bucket_id = 'wallpapers');
create policy "Authenticated admins update wallpaper files" on storage.objects
for update to authenticated using (bucket_id = 'wallpapers') with check (bucket_id = 'wallpapers');
create policy "Authenticated admins delete wallpaper files" on storage.objects
for delete to authenticated using (bucket_id = 'wallpapers');

insert into public.categories(name) values
('C-Drama'),('K-Drama'),('Anime'),('Historical'),('Modern'),('Fantasy'),('Romance'),('School')
on conflict (name) do nothing;

-- IMPORTANT: These policies allow any signed-in account to administer content.
-- For a single-owner site, only create your own admin account in Supabase Auth
-- and do not enable public sign-up. For a multi-admin site, add an admin role
-- table and restrict write policies to that role before inviting other users.