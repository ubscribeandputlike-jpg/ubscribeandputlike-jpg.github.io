-- ============================================================================
-- US TWO · 0003 · Storage (приватные фото), Realtime
-- ============================================================================
-- Bucket wish-photos приватный. Доступ к файлам — только через политики ниже
-- и только для участников пары (общие желания) или автора (личные желания).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Приватный bucket
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wish-photos',
  'wish-photos',
  false,
  10485760, -- 10 MB на файл (клиент дополнительно сжимает фото)
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- 2. Политики Storage
-- ----------------------------------------------------------------------------

drop policy if exists "wish_photos_select_visible" on storage.objects;
create policy "wish_photos_select_visible"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'wish-photos'
    and public.can_view_wish_photo(name)
  );

drop policy if exists "wish_photos_insert_author" on storage.objects;
create policy "wish_photos_insert_author"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'wish-photos'
    and public.can_manage_wish_photo(name)
  );

drop policy if exists "wish_photos_delete_author" on storage.objects;
create policy "wish_photos_delete_author"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'wish-photos'
    and public.can_manage_wish_photo(name)
  );

-- ----------------------------------------------------------------------------
-- 3. Realtime: публикация и replica identity
-- ----------------------------------------------------------------------------

alter table public.profiles replica identity full;
alter table public.couples replica identity full;
alter table public.couple_members replica identity full;
alter table public.categories replica identity full;
alter table public.wishes replica identity full;
alter table public.wish_photos replica identity full;
alter table public.wish_links replica identity full;
alter table public.wish_reactions replica identity full;
alter table public.wish_comments replica identity full;
alter table public.notifications replica identity full;

do $$
declare
  t text;
  tables text[] := array[
    'profiles',
    'couples',
    'couple_members',
    'categories',
    'wishes',
    'wish_photos',
    'wish_links',
    'wish_reactions',
    'wish_comments',
    'notifications'
  ];
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array tables loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;
