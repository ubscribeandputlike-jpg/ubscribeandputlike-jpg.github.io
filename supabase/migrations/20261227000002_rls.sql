-- ============================================================================
-- US TWO · 0002 · Row Level Security, права доступа, защитные функции
-- ============================================================================
-- Принцип: всё, что не разрешено явно, запрещено.
-- Личное желание видит только автор. Данные чужой пары недоступны.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Security definer helpers (используются в политиках RLS)
-- ----------------------------------------------------------------------------

create or replace function public.is_couple_member(p_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.couple_members cm
    where cm.couple_id = p_couple_id
      and cm.user_id = auth.uid()
  );
$$;

create or replace function public.shares_couple(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.couple_members me
    join public.couple_members other on other.couple_id = me.couple_id
    where me.user_id = auth.uid()
      and other.user_id = p_user_id
  );
$$;

-- Может ли текущий пользователь видеть желание:
-- он участник пары И (желание общее ИЛИ он автор).
create or replace function public.can_view_wish(p_wish_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.wishes w
    where w.id = p_wish_id
      and public.is_couple_member(w.couple_id)
      and (w.visibility = 'shared' or w.author_id = auth.uid())
  );
$$;

-- Путь к фото: <couple_id>/<wish_id>/<file>
create or replace function public.can_view_wish_photo(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    object_name ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[A-Za-z0-9._-]+$'
    and exists (
      select 1
      from public.wishes w
      where w.id::text = split_part(object_name, '/', 2)
        and w.couple_id::text = split_part(object_name, '/', 1)
        and public.is_couple_member(w.couple_id)
        and (w.visibility = 'shared' or w.author_id = auth.uid())
    );
$$;

-- Загружать/удалять фото может только автор желания и только в своей паре.
create or replace function public.can_manage_wish_photo(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    object_name ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[A-Za-z0-9._-]+$'
    and exists (
      select 1
      from public.wishes w
      where w.id::text = split_part(object_name, '/', 2)
        and w.couple_id::text = split_part(object_name, '/', 1)
        and w.author_id = auth.uid()
        and public.is_couple_member(w.couple_id)
    );
$$;

revoke all on function public.is_couple_member(uuid) from public, anon;
revoke all on function public.shares_couple(uuid) from public, anon;
revoke all on function public.can_view_wish(uuid) from public, anon;
revoke all on function public.can_view_wish_photo(text) from public, anon;
revoke all on function public.can_manage_wish_photo(text) from public, anon;

grant execute on function public.is_couple_member(uuid) to authenticated;
grant execute on function public.shares_couple(uuid) to authenticated;
grant execute on function public.can_view_wish(uuid) to authenticated;
grant execute on function public.can_view_wish_photo(text) to authenticated;
grant execute on function public.can_manage_wish_photo(text) to authenticated;

-- RPC-функции: только для авторизованных.
revoke all on function public.create_couple(text) from public, anon;
revoke all on function public.join_couple(text) from public, anon;
revoke all on function public.regenerate_invite_code() from public, anon;
revoke all on function public.leave_couple() from public, anon;
revoke all on function public.update_wish_status(uuid, text) from public, anon;
revoke all on function public.generate_invite_code() from public, anon, authenticated;

grant execute on function public.create_couple(text) to authenticated;
grant execute on function public.join_couple(text) to authenticated;
grant execute on function public.regenerate_invite_code() to authenticated;
grant execute on function public.leave_couple() to authenticated;
grant execute on function public.update_wish_status(uuid, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 2. Права на таблицы
-- ----------------------------------------------------------------------------
-- anon не имеет доступа к таблицам. authenticated получает базовые права,
-- а RLS ниже ограничивает строки. Отдельные колонки защищены column-level GRANT.

revoke all on all tables in schema public from anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;

-- Название пары может менять любой участник, но не invite_code / created_by.
revoke update on table public.couples from authenticated;
grant update (name) on table public.couples to authenticated;

-- У уведомлений можно менять только read_at.
revoke update on table public.notifications from authenticated;
grant update (read_at) on table public.notifications to authenticated;

-- ----------------------------------------------------------------------------
-- 3. RLS
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.categories enable row level security;
alter table public.wishes enable row level security;
alter table public.wish_photos enable row level security;
alter table public.wish_links enable row level security;
alter table public.wish_reactions enable row level security;
alter table public.wish_comments enable row level security;
alter table public.notifications enable row level security;

-- profiles -------------------------------------------------------------------
drop policy if exists profiles_select_self_or_partner on public.profiles;
create policy profiles_select_self_or_partner
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_couple(id));

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- couples --------------------------------------------------------------------
-- Создание и удаление пары — только через security definer RPC.
drop policy if exists couples_select_member on public.couples;
create policy couples_select_member
  on public.couples for select to authenticated
  using (public.is_couple_member(id));

drop policy if exists couples_update_member on public.couples;
create policy couples_update_member
  on public.couples for update to authenticated
  using (public.is_couple_member(id))
  with check (public.is_couple_member(id));

-- couple_members -------------------------------------------------------------
-- Добавление/удаление — только через RPC (create_couple / join_couple / leave_couple).
drop policy if exists couple_members_select_member on public.couple_members;
create policy couple_members_select_member
  on public.couple_members for select to authenticated
  using (public.is_couple_member(couple_id));

-- categories -----------------------------------------------------------------
drop policy if exists categories_select_member on public.categories;
create policy categories_select_member
  on public.categories for select to authenticated
  using (public.is_couple_member(couple_id));

drop policy if exists categories_insert_member on public.categories;
create policy categories_insert_member
  on public.categories for insert to authenticated
  with check (public.is_couple_member(couple_id));

drop policy if exists categories_update_member on public.categories;
create policy categories_update_member
  on public.categories for update to authenticated
  using (public.is_couple_member(couple_id))
  with check (public.is_couple_member(couple_id));

drop policy if exists categories_delete_member on public.categories;
create policy categories_delete_member
  on public.categories for delete to authenticated
  using (public.is_couple_member(couple_id));

-- wishes ---------------------------------------------------------------------
drop policy if exists wishes_select_visible on public.wishes;
create policy wishes_select_visible
  on public.wishes for select to authenticated
  using (
    public.is_couple_member(couple_id)
    and (visibility = 'shared' or author_id = (select auth.uid()))
  );

drop policy if exists wishes_insert_own on public.wishes;
create policy wishes_insert_own
  on public.wishes for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and public.is_couple_member(couple_id)
  );

-- Редактировать и удалять желание может только автор.
-- Партнёр меняет статус общей мечты через RPC update_wish_status.
drop policy if exists wishes_update_own on public.wishes;
create policy wishes_update_own
  on public.wishes for update to authenticated
  using (author_id = (select auth.uid()) and public.is_couple_member(couple_id))
  with check (author_id = (select auth.uid()) and public.is_couple_member(couple_id));

drop policy if exists wishes_delete_own on public.wishes;
create policy wishes_delete_own
  on public.wishes for delete to authenticated
  using (author_id = (select auth.uid()) and public.is_couple_member(couple_id));

-- wish_photos ----------------------------------------------------------------
drop policy if exists wish_photos_select_visible on public.wish_photos;
create policy wish_photos_select_visible
  on public.wish_photos for select to authenticated
  using (public.can_view_wish(wish_id));

drop policy if exists wish_photos_insert_author on public.wish_photos;
create policy wish_photos_insert_author
  on public.wish_photos for insert to authenticated
  with check (
    uploader_id = (select auth.uid())
    and exists (
      select 1
      from public.wishes w
      where w.id = wish_id
        and w.author_id = (select auth.uid())
        and split_part(storage_path, '/', 2) = w.id::text
    )
    and public.can_manage_wish_photo(storage_path)
  );

drop policy if exists wish_photos_delete_author on public.wish_photos;
create policy wish_photos_delete_author
  on public.wish_photos for delete to authenticated
  using (
    uploader_id = (select auth.uid())
    and exists (
      select 1
      from public.wishes w
      where w.id = wish_id
        and w.author_id = (select auth.uid())
    )
  );

-- wish_links -----------------------------------------------------------------
drop policy if exists wish_links_select_visible on public.wish_links;
create policy wish_links_select_visible
  on public.wish_links for select to authenticated
  using (public.can_view_wish(wish_id));

drop policy if exists wish_links_insert_author on public.wish_links;
create policy wish_links_insert_author
  on public.wish_links for insert to authenticated
  with check (
    exists (
      select 1 from public.wishes w
      where w.id = wish_id and w.author_id = (select auth.uid())
    )
  );

drop policy if exists wish_links_update_author on public.wish_links;
create policy wish_links_update_author
  on public.wish_links for update to authenticated
  using (
    exists (
      select 1 from public.wishes w
      where w.id = wish_id and w.author_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.wishes w
      where w.id = wish_id and w.author_id = (select auth.uid())
    )
  );

drop policy if exists wish_links_delete_author on public.wish_links;
create policy wish_links_delete_author
  on public.wish_links for delete to authenticated
  using (
    exists (
      select 1 from public.wishes w
      where w.id = wish_id and w.author_id = (select auth.uid())
    )
  );

-- wish_reactions -------------------------------------------------------------
drop policy if exists wish_reactions_select_visible on public.wish_reactions;
create policy wish_reactions_select_visible
  on public.wish_reactions for select to authenticated
  using (public.can_view_wish(wish_id));

drop policy if exists wish_reactions_insert_own on public.wish_reactions;
create policy wish_reactions_insert_own
  on public.wish_reactions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_view_wish(wish_id)
  );

drop policy if exists wish_reactions_delete_own on public.wish_reactions;
create policy wish_reactions_delete_own
  on public.wish_reactions for delete to authenticated
  using (
    user_id = (select auth.uid())
    and public.can_view_wish(wish_id)
  );

-- wish_comments --------------------------------------------------------------
drop policy if exists wish_comments_select_visible on public.wish_comments;
create policy wish_comments_select_visible
  on public.wish_comments for select to authenticated
  using (public.can_view_wish(wish_id));

drop policy if exists wish_comments_insert_own on public.wish_comments;
create policy wish_comments_insert_own
  on public.wish_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and public.can_view_wish(wish_id)
  );

drop policy if exists wish_comments_update_own on public.wish_comments;
create policy wish_comments_update_own
  on public.wish_comments for update to authenticated
  using (author_id = (select auth.uid()) and public.can_view_wish(wish_id))
  with check (author_id = (select auth.uid()) and public.can_view_wish(wish_id));

drop policy if exists wish_comments_delete_own on public.wish_comments;
create policy wish_comments_delete_own
  on public.wish_comments for delete to authenticated
  using (author_id = (select auth.uid()) and public.can_view_wish(wish_id));

-- notifications --------------------------------------------------------------
-- Создаются только триггерами (security definer). Пользователь читает и помечает свои.
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists notifications_delete_own on public.notifications;
create policy notifications_delete_own
  on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));
