import type {
  AvatarColor,
  NotificationType,
  Profile,
  Visibility,
  WishPriority,
  WishStatus,
} from '../types';

export const STATUS_OPTIONS: Array<{ value: WishStatus; label: string; hint: string }> = [
  { value: 'new', label: 'Новое', hint: 'Только появилось в списке' },
  { value: 'discussing', label: 'Обсуждается', hint: 'Вы обсуждаете детали' },
  { value: 'planned', label: 'Запланировано', hint: 'Уже решили, что будете делать' },
  { value: 'done', label: 'Исполнено', hint: 'Мечта сбылась' },
  { value: 'postponed', label: 'Отложено', hint: 'Вернёмся к этому позже' },
];

export const STATUS_META: Record<WishStatus, { label: string; badge: string; dot: string }> = {
  new: {
    label: 'Новое',
    badge: 'border-violet-300/30 bg-violet-500/30 text-violet-50',
    dot: 'bg-violet-300 shadow-[0_0_8px_rgba(196,181,253,0.9)]',
  },
  discussing: {
    label: 'Обсуждается',
    badge: 'border-amber-300/30 bg-amber-500/25 text-amber-50',
    dot: 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]',
  },
  planned: {
    label: 'Запланировано',
    badge: 'border-sky-300/30 bg-sky-500/25 text-sky-50',
    dot: 'bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.9)]',
  },
  done: {
    label: 'Исполнено',
    badge: 'border-emerald-300/30 bg-emerald-500/25 text-emerald-50',
    dot: 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]',
  },
  postponed: {
    label: 'Отложено',
    badge: 'border-slate-300/25 bg-slate-500/30 text-slate-100',
    dot: 'bg-slate-300',
  },
};

export const PRIORITY_OPTIONS: Array<{ value: WishPriority; label: string }> = [
  { value: 'low', label: 'Низкий' },
  { value: 'medium', label: 'Средний' },
  { value: 'high', label: 'Высокий' },
];

export const PRIORITY_META: Record<WishPriority, { label: string; badge: string; bar: string }> = {
  low: {
    label: 'Низкий приоритет',
    badge: 'border-white/10 bg-white/5 text-white/55',
    bar: 'bg-slate-400',
  },
  medium: {
    label: 'Средний приоритет',
    badge: 'border-amber-300/20 bg-amber-400/10 text-amber-100/90',
    bar: 'bg-amber-300',
  },
  high: {
    label: 'Высокий приоритет',
    badge: 'border-rose-400/25 bg-rose-500/15 text-rose-100',
    bar: 'bg-rose-400',
  },
};

export const VISIBILITY_META: Record<
  Visibility,
  { label: string; short: string; description: string; badge: string }
> = {
  shared: {
    label: 'Общее желание',
    short: 'Общее',
    description: 'Увидит второй участник пары. Можно вместе менять статус, комментировать и реагировать.',
    badge: 'border-pink-300/30 bg-pink-500/25 text-pink-50',
  },
  personal: {
    label: 'Личное желание',
    short: 'Личное',
    description: 'Видно только тебе. Ты сможешь открыть его партнёру позже.',
    badge: 'border-white/15 bg-slate-900/50 text-white/80',
  },
};

export const CATEGORY_COLORS: Record<
  AvatarColor,
  {
    label: string;
    gradient: string;
    soft: string;
    chip: string;
    text: string;
    glow: string;
    swatch: string;
  }
> = {
  violet: {
    label: 'Фиолетовый',
    gradient: 'from-violet-500 via-purple-500 to-indigo-500',
    soft: 'bg-violet-500/15',
    chip: 'border-violet-400/25 bg-violet-500/15 text-violet-100',
    text: 'text-violet-200',
    glow: 'shadow-[0_18px_50px_-20px_rgba(139,92,246,0.8)]',
    swatch: 'bg-gradient-to-br from-violet-400 to-indigo-600',
  },
  rose: {
    label: 'Розовый',
    gradient: 'from-rose-500 via-pink-500 to-fuchsia-500',
    soft: 'bg-rose-500/15',
    chip: 'border-rose-400/25 bg-rose-500/15 text-rose-100',
    text: 'text-rose-200',
    glow: 'shadow-[0_18px_50px_-20px_rgba(244,63,94,0.8)]',
    swatch: 'bg-gradient-to-br from-rose-400 to-pink-600',
  },
  amber: {
    label: 'Янтарный',
    gradient: 'from-amber-400 via-orange-500 to-rose-500',
    soft: 'bg-amber-500/15',
    chip: 'border-amber-400/25 bg-amber-500/15 text-amber-100',
    text: 'text-amber-200',
    glow: 'shadow-[0_18px_50px_-20px_rgba(245,158,11,0.75)]',
    swatch: 'bg-gradient-to-br from-amber-300 to-orange-600',
  },
  teal: {
    label: 'Изумрудный',
    gradient: 'from-teal-400 via-emerald-500 to-cyan-500',
    soft: 'bg-teal-500/15',
    chip: 'border-teal-400/25 bg-teal-500/15 text-teal-100',
    text: 'text-teal-200',
    glow: 'shadow-[0_18px_50px_-20px_rgba(20,184,166,0.75)]',
    swatch: 'bg-gradient-to-br from-teal-300 to-emerald-600',
  },
  sky: {
    label: 'Небесный',
    gradient: 'from-sky-400 via-blue-500 to-indigo-500',
    soft: 'bg-sky-500/15',
    chip: 'border-sky-400/25 bg-sky-500/15 text-sky-100',
    text: 'text-sky-200',
    glow: 'shadow-[0_18px_50px_-20px_rgba(56,189,248,0.75)]',
    swatch: 'bg-gradient-to-br from-sky-300 to-blue-600',
  },
  fuchsia: {
    label: 'Фуксия',
    gradient: 'from-fuchsia-500 via-pink-500 to-purple-600',
    soft: 'bg-fuchsia-500/15',
    chip: 'border-fuchsia-400/25 bg-fuchsia-500/15 text-fuchsia-100',
    text: 'text-fuchsia-200',
    glow: 'shadow-[0_18px_50px_-20px_rgba(217,70,239,0.8)]',
    swatch: 'bg-gradient-to-br from-fuchsia-400 to-purple-600',
  },
};

export const COLOR_KEYS = Object.keys(CATEGORY_COLORS) as AvatarColor[];

export const AVATAR_EMOJIS = ['💜', '🌙', '🦊', '🐰', '🐼', '🦋', '🌸', '⭐', '🔥', '🍓', '🐱', '🐻'];

export const CATEGORY_EMOJIS = [
  '😈',
  '🌹',
  '🧭',
  '🎁',
  '✨',
  '💫',
  '🏡',
  '🍿',
  '✈️',
  '🎨',
  '🎮',
  '💆',
  '🥂',
  '🎂',
  '📸',
  '🌊',
  '🏕️',
  '💌',
];

export const REACTION_EMOJIS = ['❤️', '🔥', '😍', '🥰', '😈', '✨', '🙌', '😂'];

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  new_wish: 'Новые желания',
  comment: 'Комментарии',
  reaction: 'Реакции',
  status: 'Изменения статуса',
};

export type PreferenceKey =
  | 'notify_new_wishes'
  | 'notify_comments'
  | 'notify_reactions'
  | 'notify_status';

export const NOTIFICATION_PREFERENCES: Array<{
  key: PreferenceKey;
  type: NotificationType;
  title: string;
  description: string;
}> = [
  {
    key: 'notify_new_wishes',
    type: 'new_wish',
    title: 'Новые желания',
    description: 'Когда партнёр добавляет общее желание или открывает личное',
  },
  {
    key: 'notify_comments',
    type: 'comment',
    title: 'Комментарии',
    description: 'Когда партнёр комментирует ваши общие желания',
  },
  {
    key: 'notify_reactions',
    type: 'reaction',
    title: 'Реакции',
    description: 'Когда партнёр реагирует на ваши желания',
  },
  {
    key: 'notify_status',
    type: 'status',
    title: 'Статусы',
    description: 'Когда статус общего желания меняется',
  },
];

export function notificationTypeEnabled(
  profile: Pick<Profile, PreferenceKey> | null | undefined,
  type: NotificationType,
): boolean {
  if (!profile) return false;
  switch (type) {
    case 'new_wish':
      return profile.notify_new_wishes;
    case 'comment':
      return profile.notify_comments;
    case 'reaction':
      return profile.notify_reactions;
    case 'status':
      return profile.notify_status;
  }
}

export const MAX_PHOTOS_PER_WISH = 8;
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
