-- Social images and videos that Buffer fetches by URL, moved off GitHub Pages (founder, 29 Dec 2026:
-- "move the files to Supabase"). Public read by exact URL. No storage.objects policy is added, so
-- the anon and signed-in roles can neither list nor write; uploads go through the
-- site-media-upload function, which only ever adds.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 52428800, array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict (id) do nothing;
