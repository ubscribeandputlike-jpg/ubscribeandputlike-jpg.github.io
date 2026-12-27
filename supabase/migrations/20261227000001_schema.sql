-- ============================================================================
-- US TWO · 0001 · Схема, функции, триггеры
-- ============================================================================
-- Запускать в Supabase SQL Editor или через `supabase db push` строго по порядку:
--   0001_schema.sql -> 0002_rls.sql -> 0003_storage_realtime.sql
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ----------------------------------------------------------------------------
-- 1. Таблицы
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Мечтатель'
    constraint profiles_display_name_len check (char_length(display_name) between 1 and 60),
  avatar_emoji text not null default '💜'
    constraint profiles_avatar_emoji_len check (char_length(avatar_emoji) between 1 and 32),
  avatar_color text not null default 'violet'
    constraint profiles_avatar_color_valid check (avatar_color in ('violet', 'rose', 'amber', 'teal', 'sky', 'fuchsia')),
  default_visibility text not null default 'shared'
    constraint profiles_default_visibility_valid check (default_visibility in ('shared', 'personal')),
  notify_new_wishes boolean not null default true,
  notify_comments boolean not null default true,
  notify_reactions boolean not null default true,
  notify_status boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Публичный профиль участника (виден только самому участнику и его партнёру по паре).';

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Наша история'
    constraint couples_name_len check (char_length(name) between 1 and 80),
  invite_code text not null unique
    constraint couples_invite_code_format check (invite_code ~ '^[A-Z2-9]{8}$'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member'
    constraint couple_members_role_valid check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

-- Один человек может состоять только в одной паре.
create unique index if not exists couple_members_one_couple_per_user
  on public.couple_members (user_id);
create index if not exists couple_members_couple_id_idx
  on public.couple_members (couple_id);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  name text not null
    constraint categories_name_len check (char_length(btrim(name)) between 1 and 40),
  emoji text not null default '✨'
    constraint categories_emoji_len check (char_length(emoji) between 1 and 32),
  color text not null default 'violet'
    constraint categories_color_valid check (color in ('violet', 'rose', 'amber', 'teal', 'sky', 'fuchsia')),
  description text not null default ''
    constraint categories_description_len check (char_length(description) <= 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists categories_couple_sort_idx
  on public.categories (couple_id, sort_order, created_at);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  title text not null,
  description text not null default '',
  visibility text not null default 'shared'
    constraint wishes_visibility_valid check (visibility in ('shared', 'personal')),
  status text not null default 'new'
    constraint wishes_status_valid check (status in ('new', 'discussing', 'planned', 'done', 'postponed')),
  priority text not null default 'medium'
    constraint wishes_priority_valid check (priority in ('low', 'medium', 'high')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint wishes_title_len check (char_length(title) between 1 and 120),
  constraint wishes_description_len check (char_length(description) <= 6000)
);

create index if not exists wishes_couple_created_idx
  on public.wishes (couple_id, created_at desc);
create index if not exists wishes_couple_updated_idx
  on public.wishes (couple_id, updated_at desc);
create index if not exists wishes_author_idx
  on public.wishes (author_id);
create index if not exists wishes_category_idx
  on public.wishes (category_id);

create table if not exists public.wish_photos (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes (id) on delete cascade,
  uploader_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists wish_photos_wish_idx on public.wish_photos (wish_id, created_at);

create table if not exists public.wish_links (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes (id) on delete cascade,
  url text not null
    constraint wish_links_url_format check (url ~* '^https?://' and char_length(url) <= 2048),
  title text not null default ''
    constraint wish_links_title_len check (char_length(title) <= 120),
  created_at timestamptz not null default now()
);

create index if not exists wish_links_wish_idx on public.wish_links (wish_id, created_at);

create table if not exists public.wish_reactions (
  wish_id uuid not null references public.wishes (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  emoji text not null
    constraint wish_reactions_emoji_len check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (wish_id, user_id, emoji)
);

create table if not exists public.wish_comments (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null
    constraint wish_comments_body_len check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists wish_comments_wish_idx on public.wish_comments (wish_id, created_at);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text not null default 'Партнёр',
  type text not null
    constraint notifications_type_valid check (type in ('new_wish', 'comment', 'reaction', 'status')),
  wish_id uuid references public.wishes (id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx
  on public.notifications (user_id) where read_at is null;

-- ----------------------------------------------------------------------------
-- 2. Общие функции и триггеры целостности
-- ----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.wish_status_label(p_status text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_status
    when 'new' then 'Новое'
    when 'discussing' then 'Обсуждается'
    when 'planned' then 'Запланировано'
    when 'done' then 'Исполнено'
    when 'postponed' then 'Отложено'
    else p_status
  end;
$$;

-- Не больше двух участников в паре. Advisory lock защищает от гонки при одновременном join.
create or replace function public.enforce_couple_capacity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.couple_id::text, 0));
  select count(*) into v_count
  from public.couple_members
  where couple_id = new.couple_id;

  if v_count >= 2 then
    raise exception 'COUPLE_FULL' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists couple_members_capacity on public.couple_members;
create trigger couple_members_capacity
  before insert on public.couple_members
  for each row execute function public.enforce_couple_capacity();

-- Валидация желания: категория из той же пары, автор и пара неизменяемы,
-- дата исполнения выставляется автоматически.
create or replace function public.wishes_before_write()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' then
    if new.author_id is distinct from old.author_id then
      raise exception 'WISH_AUTHOR_IMMUTABLE' using errcode = 'P0001';
    end if;
    if new.couple_id is distinct from old.couple_id then
      raise exception 'WISH_COUPLE_IMMUTABLE' using errcode = 'P0001';
    end if;
    new.created_at := old.created_at;
  end if;

  new.title := btrim(new.title);
  if new.title = '' then
    raise exception 'TITLE_REQUIRED' using errcode = '23514';
  end if;

  if new.category_id is not null and not exists (
    select 1
    from public.categories c
    where c.id = new.category_id
      and c.couple_id = new.couple_id
  ) then
    raise exception 'CATEGORY_FROM_OTHER_COUPLE' using errcode = '23514';
  end if;

  if new.status = 'done' then
    if new.completed_at is null then
      new.completed_at := now();
    end if;
  else
    new.completed_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists wishes_validate on public.wishes;
create trigger wishes_validate
  before insert or update on public.wishes
  for each row execute function public.wishes_before_write();

-- updated_at
drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists couples_touch_updated_at on public.couples;
create trigger couples_touch_updated_at
  before update on public.couples
  for each row execute function public.touch_updated_at();

drop trigger if exists categories_touch_updated_at on public.categories;
create trigger categories_touch_updated_at
  before update on public.categories
  for each row execute function public.touch_updated_at();

drop trigger if exists wishes_touch_updated_at on public.wishes;
create trigger wishes_touch_updated_at
  before update on public.wishes
  for each row execute function public.touch_updated_at();

drop trigger if exists wish_comments_touch_updated_at on public.wish_comments;
create trigger wish_comments_touch_updated_at
  before update on public.wish_comments
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Профиль при регистрации
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
  v_colors text[] := array['violet', 'rose', 'amber', 'teal', 'sky', 'fuchsia'];
  v_color text;
begin
  v_name := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  if v_name = '' then
    v_name := split_part(coalesce(new.email, 'dreamer'), '@', 1);
  end if;
  v_name := left(coalesce(nullif(v_name, ''), 'Мечтатель'), 60);
  v_color := v_colors[1 + (abs(hashtext(new.id::text)) % array_length(v_colors, 1))];

  insert into public.profiles (id, display_name, avatar_color)
  values (new.id, v_name, v_color)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. Приглашения и пара
-- ----------------------------------------------------------------------------

create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = public, extensions, pg_temp
as $$
declare
  v_bytes bytea := gen_random_bytes(8);
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_result text := '';
  i integer;
begin
  -- 32 символа без похожих I/O/0/1, по 5 бит на символ = 40 бит энтропии.
  for i in 0..7 loop
    v_result := v_result || substr(v_alphabet, 1 + (get_byte(v_bytes, i) % 32), 1);
  end loop;
  return v_result;
end;
$$;

-- Создаёт пару, добавляет создателя и четыре стартовые категории.
-- Возвращает id новой пары.
create or replace function public.create_couple(p_name text default 'Наша история')
returns uuid
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_couple_id uuid;
  v_code text;
  v_name text;
  v_attempt integer := 0;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.couple_members where user_id = v_uid) then
    raise exception 'ALREADY_IN_COUPLE' using errcode = 'P0001';
  end if;

  insert into public.profiles (id) values (v_uid) on conflict (id) do nothing;

  v_name := left(coalesce(nullif(btrim(coalesce(p_name, '')), ''), 'Наша история'), 80);

  loop
    v_attempt := v_attempt + 1;
    v_code := public.generate_invite_code();
    exit when not exists (select 1 from public.couples where invite_code = v_code);
    if v_attempt >= 25 then
      raise exception 'CODE_GENERATION_FAILED' using errcode = 'P0001';
    end if;
  end loop;

  insert into public.couples (name, invite_code, created_by)
  values (v_name, v_code, v_uid)
  returning id into v_couple_id;

  insert into public.couple_members (couple_id, user_id, role)
  values (v_couple_id, v_uid, 'owner');

  insert into public.categories (couple_id, name, emoji, color, description, sort_order)
  values
    (v_couple_id, 'Фантазии', '😈', 'fuchsia', 'Смелые и личные идеи для вас двоих', 1),
    (v_couple_id, 'Романтика', '🌹', 'rose', 'Свидания, сюрпризы и время вдвоём', 2),
    (v_couple_id, 'Приключения', '🧭', 'amber', 'Путешествия, поездки и новые впечатления', 3),
    (v_couple_id, 'Подарки', '🎁', 'violet', 'Идеи подарков друг другу', 4);

  return v_couple_id;
end;
$$;

-- Присоединение по коду. Возвращает id пары.
create or replace function public.join_couple(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_couple_id uuid;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = 'P0001';
  end if;

  v_code := upper(regexp_replace(coalesce(p_invite_code, ''), '\s+', '', 'g'));
  if v_code !~ '^[A-Z2-9]{8}$' then
    raise exception 'INVALID_INVITE' using errcode = 'P0001';
  end if;

  insert into public.profiles (id) values (v_uid) on conflict (id) do nothing;

  -- Блокируем строку пары, чтобы два одновременных join не превысили лимит.
  select c.id into v_couple_id
  from public.couples c
  where c.invite_code = v_code
  for update;

  if not found then
    raise exception 'INVALID_INVITE' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.couple_members
    where couple_id = v_couple_id and user_id = v_uid
  ) then
    return v_couple_id;
  end if;

  if exists (select 1 from public.couple_members where user_id = v_uid) then
    raise exception 'ALREADY_IN_COUPLE' using errcode = 'P0001';
  end if;

  select count(*) into v_count
  from public.couple_members
  where couple_id = v_couple_id;

  if v_count >= 2 then
    raise exception 'COUPLE_FULL' using errcode = 'P0001';
  end if;

  insert into public.couple_members (couple_id, user_id, role)
  values (v_couple_id, v_uid, 'member');

  return v_couple_id;
end;
$$;

-- Пересоздать код приглашения (только владелец пары).
create or replace function public.regenerate_invite_code()
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_couple_id uuid;
  v_role text;
  v_code text;
  v_attempt integer := 0;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = 'P0001';
  end if;

  select couple_id, role into v_couple_id, v_role
  from public.couple_members
  where user_id = v_uid;

  if not found then
    raise exception 'NOT_IN_COUPLE' using errcode = 'P0001';
  end if;

  if v_role <> 'owner' then
    raise exception 'NOT_OWNER' using errcode = 'P0001';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := public.generate_invite_code();
    exit when not exists (select 1 from public.couples where invite_code = v_code);
    if v_attempt >= 25 then
      raise exception 'CODE_GENERATION_FAILED' using errcode = 'P0001';
    end if;
  end loop;

  update public.couples set invite_code = v_code where id = v_couple_id;
  return v_code;
end;
$$;

-- Покинуть пару. Все желания, созданные участником в этой паре, удаляются
-- (включая общие), чтобы не оставлять данные без владельца. Фото из Storage
-- клиент удаляет до вызова этой функции.
create or replace function public.leave_couple()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_couple_id uuid;
  v_next_owner uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = 'P0001';
  end if;

  select couple_id into v_couple_id
  from public.couple_members
  where user_id = v_uid;

  if not found then
    return;
  end if;

  delete from public.wishes
  where couple_id = v_couple_id and author_id = v_uid;

  delete from public.couple_members
  where couple_id = v_couple_id and user_id = v_uid;

  select user_id into v_next_owner
  from public.couple_members
  where couple_id = v_couple_id
  order by joined_at
  limit 1;

  if v_next_owner is null then
    delete from public.couples where id = v_couple_id;
  else
    update public.couple_members
    set role = 'owner'
    where couple_id = v_couple_id and user_id = v_next_owner and role <> 'owner';
  end if;
end;
$$;

-- Смена статуса: автор меняет напрямую (RLS), партнёр — только статус общей мечты.
create or replace function public.update_wish_status(p_wish_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current text;
begin
  if p_status not in ('new', 'discussing', 'planned', 'done', 'postponed') then
    raise exception 'INVALID_STATUS' using errcode = 'P0001';
  end if;

  if not public.can_view_wish(p_wish_id) then
    raise exception 'WISH_NOT_FOUND' using errcode = 'P0001';
  end if;

  select status into v_current from public.wishes where id = p_wish_id;

  if v_current is null then
    raise exception 'WISH_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_current = p_status then
    return;
  end if;

  update public.wishes set status = p_status where id = p_wish_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Уведомления (in-app, создаются только триггерами)
-- ----------------------------------------------------------------------------

create or replace function public.notify_wish_events()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := coalesce(auth.uid(), new.author_id);
  v_actor_name text;
  v_recipient record;
begin
  select coalesce(nullif(display_name, ''), 'Партнёр') into v_actor_name
  from public.profiles where id = v_actor;
  v_actor_name := coalesce(v_actor_name, 'Партнёр');

  for v_recipient in
    select cm.user_id, p.notify_new_wishes, p.notify_status
    from public.couple_members cm
    join public.profiles p on p.id = cm.user_id
    where cm.couple_id = new.couple_id
      and cm.user_id <> v_actor
  loop
    if tg_op = 'INSERT' then
      if new.visibility = 'shared' and v_recipient.notify_new_wishes then
        insert into public.notifications
          (user_id, couple_id, actor_id, actor_name, type, wish_id, title, body)
        values
          (v_recipient.user_id, new.couple_id, v_actor, v_actor_name, 'new_wish', new.id,
           'Новое желание',
           'В вашей паре появилось желание «' || new.title || '» — ' || v_actor_name);
      end if;

    elsif tg_op = 'UPDATE' then
      -- Личное желание стало общим — для партнёра это новое желание.
      if old.visibility = 'personal' and new.visibility = 'shared' and v_recipient.notify_new_wishes then
        insert into public.notifications
          (user_id, couple_id, actor_id, actor_name, type, wish_id, title, body)
        values
          (v_recipient.user_id, new.couple_id, v_actor, v_actor_name, 'new_wish', new.id,
           'Желание стало общим',
           v_actor_name || ' открыл(а) для вас желание «' || new.title || '»');
      end if;

      -- Статус личного желания партнёру не показываем.
      if old.status is distinct from new.status
         and v_recipient.notify_status
         and (new.visibility = 'shared' or v_recipient.user_id = new.author_id)
      then
        insert into public.notifications
          (user_id, couple_id, actor_id, actor_name, type, wish_id, title, body)
        values
          (v_recipient.user_id, new.couple_id, v_actor, v_actor_name, 'status', new.id,
           'Статус желания изменён',
           '«' || new.title || '» — ' || public.wish_status_label(new.status) || ' · ' || v_actor_name);
      end if;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists wishes_notify on public.wishes;
create trigger wishes_notify
  after insert or update of status, visibility on public.wishes
  for each row execute function public.notify_wish_events();

create or replace function public.notify_comment_events()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := coalesce(auth.uid(), new.author_id);
  v_actor_name text;
  v_wish record;
  v_recipient record;
begin
  select w.id, w.title, w.visibility, w.author_id, w.couple_id
  into v_wish
  from public.wishes w
  where w.id = new.wish_id;

  if not found then
    return new;
  end if;

  select coalesce(nullif(display_name, ''), 'Партнёр') into v_actor_name
  from public.profiles where id = v_actor;
  v_actor_name := coalesce(v_actor_name, 'Партнёр');

  for v_recipient in
    select cm.user_id, p.notify_comments
    from public.couple_members cm
    join public.profiles p on p.id = cm.user_id
    where cm.couple_id = v_wish.couple_id
      and cm.user_id <> v_actor
      and (v_wish.visibility = 'shared' or cm.user_id = v_wish.author_id)
  loop
    if v_recipient.notify_comments then
      insert into public.notifications
        (user_id, couple_id, actor_id, actor_name, type, wish_id, title, body)
      values
        (v_recipient.user_id, v_wish.couple_id, v_actor, v_actor_name, 'comment', v_wish.id,
         'Новый комментарий',
         'Комментарий к «' || v_wish.title || '» от ' || v_actor_name || ': ' || left(new.body, 140));
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists wish_comments_notify on public.wish_comments;
create trigger wish_comments_notify
  after insert on public.wish_comments
  for each row execute function public.notify_comment_events();

create or replace function public.notify_reaction_events()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_name text;
  v_wish record;
  v_notify boolean;
begin
  select w.id, w.title, w.couple_id, w.author_id
  into v_wish
  from public.wishes w
  where w.id = new.wish_id;

  if not found or new.user_id = v_wish.author_id then
    return new;
  end if;

  select notify_reactions into v_notify from public.profiles where id = v_wish.author_id;
  if not coalesce(v_notify, false) then
    return new;
  end if;

  select coalesce(nullif(display_name, ''), 'Партнёр') into v_actor_name
  from public.profiles where id = new.user_id;
  v_actor_name := coalesce(v_actor_name, 'Партнёр');

  insert into public.notifications
    (user_id, couple_id, actor_id, actor_name, type, wish_id, title, body)
  values
    (v_wish.author_id, v_wish.couple_id, new.user_id, v_actor_name, 'reaction', v_wish.id,
     'Новая реакция',
     new.emoji || ' на желание «' || v_wish.title || '» от ' || v_actor_name);

  return new;
end;
$$;

drop trigger if exists wish_reactions_notify on public.wish_reactions;
create trigger wish_reactions_notify
  after insert on public.wish_reactions
  for each row execute function public.notify_reaction_events();
