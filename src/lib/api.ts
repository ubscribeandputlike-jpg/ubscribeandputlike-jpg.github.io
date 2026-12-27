import type {
  AppNotification,
  AvatarColor,
  Category,
  Couple,
  CoupleContext,
  CoupleMember,
  Profile,
  Visibility,
  Wish,
  WishComment,
  WishPhoto,
  WishSavePayload,
  WishStatus,
} from '../types';
import { getErrorMessage } from './errors';
import { extensionForFile } from './images';
import { supabase } from './supabase';

const PHOTO_BUCKET = 'wish-photos';
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 12;

const WISH_SELECT = `
  id, couple_id, author_id, category_id, title, description, visibility, status, priority,
  completed_at, created_at, updated_at,
  category:categories!wishes_category_id_fkey(id, couple_id, name, emoji, color, description, sort_order, created_at, updated_at),
  author:profiles!wishes_author_id_fkey(id, display_name, avatar_emoji, avatar_color),
  photos:wish_photos(id, wish_id, uploader_id, storage_path, created_at),
  links:wish_links(id, wish_id, url, title, created_at),
  reactions:wish_reactions(wish_id, user_id, emoji, created_at),
  comments:wish_comments(id, wish_id, author_id, body, created_at, updated_at, author:profiles!wish_comments_author_id_fkey(id, display_name, avatar_emoji, avatar_color))
`;

function fail(error: unknown, fallback?: string): never {
  if (error instanceof Error && !('code' in error) && !('details' in error)) {
    throw error;
  }
  if (fallback) {
    const mapped = getErrorMessage(error);
    if (mapped !== 'Что-то пошло не так. Попробуйте ещё раз.') throw new Error(mapped);
    throw new Error(fallback);
  }
  throw new Error(getErrorMessage(error));
}

function asObject<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

// ---------------------------------------------------------------------------
// Profile & couple
// ---------------------------------------------------------------------------

export async function updateProfile(
  userId: string,
  patch: Partial<
    Pick<
      Profile,
      | 'display_name'
      | 'avatar_emoji'
      | 'avatar_color'
      | 'default_visibility'
      | 'notify_new_wishes'
      | 'notify_comments'
      | 'notify_reactions'
      | 'notify_status'
    >
  >,
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) fail(error, 'Не удалось сохранить профиль');
  return data as Profile;
}

export async function fetchCoupleContext(userId: string): Promise<CoupleContext | null> {
  const { data: membership, error: membershipError } = await supabase
    .from('couple_members')
    .select('couple_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (membershipError) fail(membershipError, 'Не удалось загрузить данные пары');
  if (!membership) return null;

  const coupleId = membership.couple_id as string;

  const [coupleRes, membersRes, categoriesRes] = await Promise.all([
    supabase.from('couples').select('*').eq('id', coupleId).single(),
    supabase
      .from('couple_members')
      .select(
        'couple_id, user_id, role, joined_at, profile:profiles!couple_members_user_id_fkey(*)',
      )
      .eq('couple_id', coupleId),
    supabase
      .from('categories')
      .select('*')
      .eq('couple_id', coupleId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (coupleRes.error) fail(coupleRes.error, 'Не удалось загрузить пару');
  if (membersRes.error) fail(membersRes.error, 'Не удалось загрузить участников пары');
  if (categoriesRes.error) fail(categoriesRes.error, 'Не удалось загрузить категории');

  const members = ((membersRes.data ?? []) as Array<Record<string, unknown>>)
    .map((row) => ({
      couple_id: row.couple_id as string,
      user_id: row.user_id as string,
      role: row.role as CoupleMember['role'],
      joined_at: row.joined_at as string,
      profile: asObject<Profile>(row.profile as Profile | Profile[] | null),
    }))
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'owner' ? -1 : 1;
      return new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime();
    });

  return {
    couple: coupleRes.data as Couple,
    members,
    categories: (categoriesRes.data ?? []) as Category[],
  };
}

export async function createCouple(name: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_couple', { p_name: name.trim() });
  if (error) fail(error, 'Не удалось создать пару');
  return data as string;
}

export async function joinCouple(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_couple', { p_invite_code: code });
  if (error) fail(error, 'Не удалось присоединиться к паре');
  return data as string;
}

export async function regenerateInviteCode(): Promise<string> {
  const { data, error } = await supabase.rpc('regenerate_invite_code');
  if (error) fail(error, 'Не удалось обновить код приглашения');
  return data as string;
}

export async function updateCoupleName(coupleId: string, name: string): Promise<Couple> {
  const { data, error } = await supabase
    .from('couples')
    .update({ name: name.trim() })
    .eq('id', coupleId)
    .select('*')
    .single();
  if (error) fail(error, 'Не удалось переименовать пару');
  return data as Couple;
}

export async function leaveCouple(userId: string, coupleId: string): Promise<void> {
  // Сначала убираем фото из Storage (если получится), затем RPC удаляет строки БД.
  const { data: wishes } = await supabase
    .from('wishes')
    .select('id, photos:wish_photos(storage_path)')
    .eq('couple_id', coupleId)
    .eq('author_id', userId);

  const paths: string[] = [];
  for (const wish of (wishes ?? []) as Array<{ photos?: Array<{ storage_path: string }> }>) {
    for (const photo of wish.photos ?? []) {
      if (photo.storage_path) paths.push(photo.storage_path);
    }
  }
  if (paths.length > 0) {
    try {
      await supabase.storage.from(PHOTO_BUCKET).remove(paths);
    } catch {
      // RPC всё равно удалит строки; «осиротевшие» файлы недоступны из-за RLS.
    }
  }

  const { error } = await supabase.rpc('leave_couple');
  if (error) fail(error, 'Не удалось покинуть пару');
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export interface CategoryInput {
  couple_id: string;
  name: string;
  emoji: string;
  color: AvatarColor;
  description: string;
  sort_order: number;
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({ ...input, name: input.name.trim(), description: input.description.trim() })
    .select('*')
    .single();
  if (error) fail(error, 'Не удалось создать категорию');
  return data as Category;
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<Category, 'name' | 'emoji' | 'color' | 'description' | 'sort_order'>>,
): Promise<Category> {
  const clean = {
    ...patch,
    ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
    ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
  };
  const { data, error } = await supabase
    .from('categories')
    .update(clean)
    .eq('id', id)
    .select('*')
    .single();
  if (error) fail(error, 'Не удалось сохранить категорию');
  return data as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  const { data, error } = await supabase.from('categories').delete().eq('id', id).select('id');
  if (error) fail(error, 'Не удалось удалить категорию');
  if (!data || data.length === 0) throw new Error('Категория не найдена или уже удалена');
}

export async function swapCategoryOrder(first: Category, second: Category): Promise<void> {
  // Меняем значения местами. Если sort_order совпадают, сначала разводим их вручную.
  const firstOrder = first.sort_order;
  const secondOrder = second.sort_order === firstOrder ? firstOrder + 1 : second.sort_order;
  const { error: errorA } = await supabase
    .from('categories')
    .update({ sort_order: secondOrder })
    .eq('id', first.id);
  if (errorA) fail(errorA, 'Не удалось изменить порядок категорий');
  const { error: errorB } = await supabase
    .from('categories')
    .update({ sort_order: firstOrder === second.sort_order ? secondOrder - 1 : firstOrder })
    .eq('id', second.id);
  if (errorB) fail(errorB, 'Не удалось изменить порядок категорий');
}

// ---------------------------------------------------------------------------
// Wishes
// ---------------------------------------------------------------------------

async function signPhotoPaths(paths: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths));
  if (unique.length === 0) return {};

  const result: Record<string, string> = {};
  for (let offset = 0; offset < unique.length; offset += 100) {
    const chunk = unique.slice(offset, offset + 100);
    const { data, error } = await supabase.storage
      .from(PHOTO_BUCKET)
      .createSignedUrls(chunk, SIGNED_URL_TTL_SECONDS);
    if (error || !data) continue;
    for (const item of data) {
      if (item.signedUrl && !item.error && item.path) {
        result[item.path] = item.signedUrl;
      }
    }
  }
  return result;
}

export async function fetchWishes(coupleId: string): Promise<Wish[]> {
  const { data, error } = await supabase
    .from('wishes')
    .select(WISH_SELECT)
    .eq('couple_id', coupleId);
  if (error) fail(error, 'Не удалось загрузить желания');

  const rows = (data ?? []) as unknown as Array<Record<string, unknown>>;
  const photoPaths: string[] = [];
  for (const row of rows) {
    for (const photo of (row.photos as WishPhoto[] | null) ?? []) {
      if (photo?.storage_path) photoPaths.push(photo.storage_path);
    }
  }

  const urlMap = await signPhotoPaths(photoPaths);

  const wishes: Wish[] = rows.map((row) => {
    const photos = (((row.photos as WishPhoto[] | null) ?? []).filter(Boolean)).map((photo) => ({
      ...photo,
      url: urlMap[photo.storage_path] ?? null,
    }));
    photos.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const links = (((row.links as Wish['links'] | null) ?? []).filter(Boolean)).slice();
    links.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const reactions = ((row.reactions as Wish['reactions'] | null) ?? []).filter(Boolean);

    const comments = (((row.comments as unknown as Array<Record<string, unknown>> | null) ?? [])
      .filter(Boolean)
      .map((comment) => ({
        id: comment.id as string,
        wish_id: comment.wish_id as string,
        author_id: comment.author_id as string,
        body: comment.body as string,
        created_at: comment.created_at as string,
        updated_at: comment.updated_at as string,
        author: asObject<WishComment['author']>(
          comment.author as WishComment['author'] | WishComment['author'][] | null,
        ),
      })) as WishComment[]);
    comments.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    return {
      id: row.id as string,
      couple_id: row.couple_id as string,
      author_id: row.author_id as string,
      category_id: (row.category_id as string | null) ?? null,
      title: row.title as string,
      description: (row.description as string) ?? '',
      visibility: row.visibility as Visibility,
      status: row.status as WishStatus,
      priority: row.priority as Wish['priority'],
      completed_at: (row.completed_at as string | null) ?? null,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      category: asObject<Category>(row.category as Category | Category[] | null),
      author: asObject<Wish['author']>(row.author as Wish['author'] | Wish['author'][] | null),
      photos,
      links,
      reactions,
      comments,
    };
  });

  wishes.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return wishes;
}

function extensionOrFallback(file: File): string {
  return extensionForFile(file);
}

async function insertLinks(wishId: string, links: Array<{ url: string; title: string }>) {
  if (links.length === 0) return;
  const { error } = await supabase.from('wish_links').insert(
    links.map((link, index) => ({
      wish_id: wishId,
      url: link.url,
      title: link.title.trim(),
      created_at: new Date(Date.now() + index).toISOString(),
    })),
  );
  if (error) fail(error, 'Не удалось сохранить ссылки');
}

async function uploadPhotos(
  coupleId: string,
  wishId: string,
  userId: string,
  files: File[],
  onProgress?: (current: number, total: number) => void,
): Promise<void> {
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    onProgress?.(index + 1, files.length);
    const ext = extensionOrFallback(file);
    const path = `${coupleId}/${wishId}/${crypto.randomUUID()}.${ext}`;
    const contentType = file.type || (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/jpeg');

    const { error: uploadError } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, file, { contentType, cacheControl: '3600', upsert: false });
    if (uploadError) fail(uploadError, `Не удалось загрузить фото «${file.name}»`);

    const { error: photoError } = await supabase.from('wish_photos').insert({
      wish_id: wishId,
      uploader_id: userId,
      storage_path: path,
    });

    if (photoError) {
      try {
        await supabase.storage.from(PHOTO_BUCKET).remove([path]);
      } catch {
        // ignore cleanup error
      }
      fail(photoError, 'Не удалось сохранить фото');
    }
  }
}

export async function createWish(
  coupleId: string,
  userId: string,
  payload: WishSavePayload,
  onProgress?: (current: number, total: number) => void,
): Promise<string> {
  const { data, error } = await supabase
    .from('wishes')
    .insert({
      couple_id: coupleId,
      author_id: userId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category_id: payload.category_id,
      visibility: payload.visibility,
      status: payload.status,
      priority: payload.priority,
    })
    .select('id')
    .single();
  if (error) fail(error, 'Не удалось создать желание');

  const wishId = data.id as string;

  try {
    await insertLinks(wishId, payload.links);
    await uploadPhotos(coupleId, wishId, userId, payload.newPhotos, onProgress);
  } catch (uploadError) {
    // Откатываем созданное желание, чтобы не оставлять «полузаписанные» данные.
    try {
      const { data: photos } = await supabase
        .from('wish_photos')
        .select('storage_path')
        .eq('wish_id', wishId);
      const paths = ((photos ?? []) as Array<{ storage_path: string }>).map((p) => p.storage_path);
      if (paths.length > 0) {
        await supabase.storage.from(PHOTO_BUCKET).remove(paths);
      }
      await supabase.from('wishes').delete().eq('id', wishId);
    } catch {
      // ignore rollback errors — исходная ошибка важнее
    }
    if (uploadError instanceof Error) throw uploadError;
    fail(uploadError, 'Не удалось сохранить желание');
  }

  return wishId;
}

export async function updateWish(
  wishId: string,
  payload: WishSavePayload,
  onProgress?: (current: number, total: number) => void,
): Promise<void> {
  const { error } = await supabase
    .from('wishes')
    .update({
      title: payload.title.trim(),
      description: payload.description.trim(),
      category_id: payload.category_id,
      visibility: payload.visibility,
      status: payload.status,
      priority: payload.priority,
    })
    .eq('id', wishId);
  if (error) fail(error, 'Не удалось сохранить изменения');

  // Удаляем отмеченные фото (сначала строку БД, потом файл).
  if (payload.removedPhotoIds.length > 0) {
    const { data: photos, error: photosError } = await supabase
      .from('wish_photos')
      .delete()
      .in('id', payload.removedPhotoIds)
      .select('storage_path');
    if (photosError) fail(photosError, 'Не удалось удалить фото');
    const paths = ((photos ?? []) as Array<{ storage_path: string }>).map((p) => p.storage_path);
    if (paths.length > 0) {
      try {
        await supabase.storage.from(PHOTO_BUCKET).remove(paths);
      } catch {
        // ignore: строка БД уже удалена, файл станет недоступен
      }
    }
  }

  // Ссылки сохраняем полным набором.
  const { error: deleteLinksError } = await supabase.from('wish_links').delete().eq('wish_id', wishId);
  if (deleteLinksError) fail(deleteLinksError, 'Не удалось обновить ссылки');
  await insertLinks(wishId, payload.links);

  if (payload.newPhotos.length > 0) {
    // Для загрузки нужен couple_id из самого желания.
    const { data: wishRow, error: wishError } = await supabase
      .from('wishes')
      .select('couple_id, author_id')
      .eq('id', wishId)
      .single();
    if (wishError) fail(wishError, 'Не удалось загрузить фото');
    await uploadPhotos(
      wishRow.couple_id as string,
      wishId,
      wishRow.author_id as string,
      payload.newPhotos,
      onProgress,
    );
  }
}

export async function deleteWish(wishId: string): Promise<void> {
  const { data: photos } = await supabase
    .from('wish_photos')
    .select('storage_path')
    .eq('wish_id', wishId);
  const paths = ((photos ?? []) as Array<{ storage_path: string }>).map((p) => p.storage_path);

  const { data, error } = await supabase.from('wishes').delete().eq('id', wishId).select('id');
  if (error) fail(error, 'Не удалось удалить желание');
  if (!data || data.length === 0) throw new Error('Желание не найдено или уже удалено');

  if (paths.length > 0) {
    try {
      await supabase.storage.from(PHOTO_BUCKET).remove(paths);
    } catch {
      // Строки БД удалены; недоступные файлы не видны из-за RLS.
    }
  }
}

export async function updateWishStatus(wishId: string, status: WishStatus): Promise<void> {
  const { error } = await supabase.rpc('update_wish_status', {
    p_wish_id: wishId,
    p_status: status,
  });
  if (error) fail(error, 'Не удалось изменить статус');
}

export async function updateWishVisibility(wishId: string, visibility: Visibility): Promise<void> {
  const { data, error } = await supabase
    .from('wishes')
    .update({ visibility })
    .eq('id', wishId)
    .select('id');
  if (error) fail(error, 'Не удалось изменить приватность желания');
  if (!data || data.length === 0) throw new Error('Желание не найдено');
}

export async function toggleReaction(
  wishId: string,
  userId: string,
  emoji: string,
  isActive: boolean,
): Promise<void> {
  if (isActive) {
    const { error } = await supabase
      .from('wish_reactions')
      .delete()
      .eq('wish_id', wishId)
      .eq('user_id', userId)
      .eq('emoji', emoji);
    if (error) fail(error, 'Не удалось убрать реакцию');
    return;
  }

  const { error } = await supabase
    .from('wish_reactions')
    .insert({ wish_id: wishId, user_id: userId, emoji });
  // 23505 — реакция уже стоит (например, двойной тап). Это не ошибка.
  if (error && error.code !== '23505') fail(error, 'Не удалось поставить реакцию');
}

export async function addComment(wishId: string, userId: string, body: string): Promise<void> {
  const text = body.trim();
  if (!text) throw new Error('Напишите комментарий');
  const { error } = await supabase.from('wish_comments').insert({
    wish_id: wishId,
    author_id: userId,
    body: text,
  });
  if (error) fail(error, 'Не удалось отправить комментарий');
}

export async function deleteComment(commentId: string): Promise<void> {
  const { data, error } = await supabase
    .from('wish_comments')
    .delete()
    .eq('id', commentId)
    .select('id');
  if (error) fail(error, 'Не удалось удалить комментарий');
  if (!data || data.length === 0) throw new Error('Комментарий не найден или уже удалён');
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(40);
  if (error) fail(error, 'Не удалось загрузить уведомления');
  return (data ?? []) as AppNotification[];
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .is('read_at', null);
  if (error) fail(error, 'Не удалось отметить уведомление');
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null);
  if (error) fail(error, 'Не удалось отметить уведомления');
}

export async function deleteNotification(notificationId: string): Promise<void> {
  const { error } = await supabase.from('notifications').delete().eq('id', notificationId);
  if (error) fail(error, 'Не удалось удалить уведомление');
}
