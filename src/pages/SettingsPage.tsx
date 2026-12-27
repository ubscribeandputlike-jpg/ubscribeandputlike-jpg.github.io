import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FolderHeart,
  HeartCrack,
  HeartHandshake,
  KeyRound,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Save,
  Share,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react';
import type { Category, Couple, CoupleMember, Profile, Visibility, Wish } from '../types';
import {
  AVATAR_EMOJIS,
  CATEGORY_COLORS,
  COLOR_KEYS,
  NOTIFICATION_PREFERENCES,
  type PreferenceKey,
} from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAppData } from '../hooks/useAppData';
import { coupleQueryKey } from '../hooks/useCouple';
import { notificationsQueryKey } from '../hooks/useNotifications';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { wishesQueryKey } from '../hooks/useWishes';
import {
  deleteCategory,
  leaveCouple,
  swapCategoryOrder,
  updateCoupleName,
  updateProfile,
} from '../lib/api';
import { emailToLogin } from '../lib/auth';
import { getErrorMessage } from '../lib/errors';
import { cn, pluralize } from '../lib/utils';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { InviteCard } from '../components/InviteCard';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Toggle } from '../components/ui/Toggle';

type ProfilePatch = Partial<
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
>;

// ---------------------------------------------------------------------------
// Общие элементы
// ---------------------------------------------------------------------------

function SettingsCard({
  icon: Icon,
  title,
  description,
  children,
  tone = 'default',
}: {
  icon: typeof UserRound;
  title: string;
  description?: string;
  children: ReactNode;
  tone?: 'default' | 'danger';
}) {
  return (
    <section className="glass rounded-[1.85rem] p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-2xl border',
            tone === 'danger'
              ? 'border-rose-300/20 bg-rose-500/12 text-rose-200'
              : 'border-white/10 bg-gradient-to-br from-violet-500/25 to-pink-500/20 text-pink-100',
          )}
        >
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-white">{title}</h2>
          {description ? (
            <p className="mt-1 text-xs leading-relaxed text-white/48">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function IconButton({
  label,
  onClick,
  disabled = false,
  tone = 'default',
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'pressable flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/8 bg-white/[0.04] text-white/60 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35',
        tone === 'danger' && 'hover:border-rose-300/25 hover:bg-rose-500/15 hover:text-rose-200',
      )}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Профиль
// ---------------------------------------------------------------------------

function ProfileSection({
  profile,
  onSaved,
}: {
  profile: Profile;
  onSaved: (updated: Profile) => void;
}) {
  const { showToast } = useToast();
  const [name, setName] = useState(profile.display_name);
  const [emoji, setEmoji] = useState(profile.avatar_emoji);
  const [color, setColor] = useState(profile.avatar_color);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanName = name.trim();
  const changed =
    cleanName !== profile.display_name ||
    emoji !== profile.avatar_emoji ||
    color !== profile.avatar_color;

  const handleSave = async () => {
    if (saving) return;
    setError(null);
    if (!cleanName) {
      setError('Имя не может быть пустым.');
      return;
    }
    if (cleanName.length > 60) {
      setError('Имя — не длиннее 60 символов.');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile(profile.id, {
        display_name: cleanName,
        avatar_emoji: emoji,
        avatar_color: color,
      });
      setName(updated.display_name);
      onSaved(updated);
      showToast({ title: 'Профиль сохранён', tone: 'success' });
    } catch (saveError) {
      const message = getErrorMessage(saveError);
      setError(message);
      showToast({ title: 'Не удалось сохранить профиль', description: message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsCard
      icon={UserRound}
      title="Твой профиль"
      description="Имя и аватар видны партнёру в желаниях, комментариях и уведомлениях."
    >
      <div className="flex items-center gap-4">
        <Avatar emoji={emoji} color={color} size="xl" />
        <div className="min-w-0 flex-1">
          <label htmlFor="settings-name" className="mb-2 block text-[13px] font-semibold text-white/80">
            Как тебя зовут
          </label>
          <input
            id="settings-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            maxLength={60}
            placeholder="Имя или ник"
            autoComplete="nickname"
            disabled={saving}
            className="glass-input min-h-12 px-4 text-base"
          />
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-[13px] font-semibold text-white/80">Эмодзи-аватар</p>
        <div className="grid grid-cols-6 gap-2">
          {AVATAR_EMOJIS.map((item) => {
            const active = emoji === item;
            return (
              <button
                key={item}
                type="button"
                aria-label={`Выбрать эмодзи ${item}`}
                aria-pressed={active}
                disabled={saving}
                onClick={() => setEmoji(item)}
                className={cn(
                  'pressable flex aspect-square min-h-11 items-center justify-center rounded-2xl border text-xl leading-none transition',
                  active
                    ? 'border-pink-300/50 bg-gradient-to-br from-violet-500/35 to-pink-500/35 shadow-[0_10px_26px_-14px_rgba(236,72,153,0.9)]'
                    : 'border-white/8 bg-white/[0.04] hover:bg-white/8',
                )}
              >
                <span aria-hidden="true">{item}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-[13px] font-semibold text-white/80">Цвет аватара</p>
        <div className="flex flex-wrap gap-2.5">
          {COLOR_KEYS.map((key) => {
            const palette = CATEGORY_COLORS[key];
            const active = color === key;
            return (
              <button
                key={key}
                type="button"
                aria-label={`Цвет: ${palette.label}`}
                aria-pressed={active}
                disabled={saving}
                onClick={() => setColor(key)}
                className={cn(
                  'pressable flex size-11 items-center justify-center rounded-2xl border-2 bg-gradient-to-br transition',
                  palette.swatch,
                  active
                    ? 'border-white shadow-[0_0_0_3px_rgba(244,114,182,0.28)]'
                    : 'border-white/10 opacity-65 hover:opacity-100',
                )}
              >
                {active ? <Check className="size-4 text-white" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
        >
          {error}
        </p>
      ) : null}

      <Button
        fullWidth
        className="mt-5"
        loading={saving}
        disabled={!changed}
        onClick={() => void handleSave()}
        leftIcon={<Save className="size-4" aria-hidden />}
      >
        {changed ? 'Сохранить профиль' : 'Профиль сохранён'}
      </Button>
    </SettingsCard>
  );
}

// ---------------------------------------------------------------------------
// Пара
// ---------------------------------------------------------------------------

function PairSection({
  couple,
  members,
  userId,
}: {
  couple: Couple;
  members: CoupleMember[];
  userId: string;
}) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState(couple.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanName = name.trim();
  const changed = cleanName !== couple.name && cleanName.length > 0;

  const handleSave = async () => {
    if (saving) return;
    setError(null);
    if (!cleanName) {
      setError('Название пары не может быть пустым.');
      return;
    }
    if (cleanName.length > 80) {
      setError('Название пары — не длиннее 80 символов.');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateCoupleName(couple.id, cleanName);
      setName(updated.name);
      await queryClient.invalidateQueries({ queryKey: coupleQueryKey(userId) });
      showToast({ title: 'Название пары обновлено', tone: 'success' });
    } catch (saveError) {
      const message = getErrorMessage(saveError);
      setError(message);
      showToast({ title: 'Не удалось переименовать пару', description: message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsCard
      icon={HeartHandshake}
      title="Ваша пара"
      description="Название пары, участники и приглашение для второй половинки."
    >
      <div className="space-y-2.5">
        {members.map((member) => {
          const isMe = member.user_id === userId;
          return (
            <div
              key={member.user_id}
              className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.035] px-3.5 py-3"
            >
              <Avatar
                emoji={member.profile?.avatar_emoji}
                color={member.profile?.avatar_color}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">
                  {member.profile?.display_name ?? 'Участник'}
                  {isMe ? (
                    <span className="ml-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-pink-200/60">
                      ты
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-[11px] text-white/42">
                  {member.role === 'owner' ? 'Создатель(ница) пары' : 'Участник пары'}
                </p>
              </div>
              {member.role === 'owner' ? (
                <span className="shrink-0 rounded-full border border-amber-300/20 bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold text-amber-100/90">
                  основатель(ница)
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      {members.length < 2 ? (
        <InviteCard couple={couple} className="mt-4" />
      ) : (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-300/15 bg-emerald-500/8 px-4 py-3">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-200" aria-hidden />
          <p className="text-xs leading-relaxed text-emerald-50/70">
            В паре уже два участника — приглашение больше не нужно. Если партнёр захочет уйти, он
            сможет сделать это в своих настройках.
          </p>
        </div>
      )}

      <div className="mt-4">
        <label htmlFor="settings-couple-name" className="mb-2 block text-[13px] font-semibold text-white/80">
          Название пары
        </label>
        <div className="flex flex-col gap-2.5 min-[420px]:flex-row">
          <input
            id="settings-couple-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            maxLength={80}
            placeholder="Наша история"
            autoComplete="off"
            disabled={saving}
            className="glass-input min-h-12 flex-1 px-4 text-base"
          />
          <Button
            variant="secondary"
            className="shrink-0"
            loading={saving}
            disabled={!changed}
            onClick={() => void handleSave()}
          >
            Сохранить
          </Button>
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-2 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
          >
            {error}
          </p>
        ) : null}
      </div>
    </SettingsCard>
  );
}

// ---------------------------------------------------------------------------
// Категории
// ---------------------------------------------------------------------------

function CategoriesSection({
  couple,
  categories,
  wishes,
  userId,
}: {
  couple: Couple;
  categories: Category[];
  wishes: Wish[];
  userId: string;
}) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [modal, setModal] = useState<{ category: Category | null } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reorderPending, setReorderPending] = useState(false);

  const nextSortOrder = useMemo(
    () => categories.reduce((max, category) => Math.max(max, category.sort_order), 0) + 1,
    [categories],
  );

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: coupleQueryKey(userId) }),
      queryClient.invalidateQueries({ queryKey: wishesQueryKey(couple.id) }),
    ]);
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (reorderPending) return;
    const current = categories[index];
    const neighbor = categories[index + direction];
    if (!current || !neighbor) return;
    setReorderPending(true);
    try {
      await swapCategoryOrder(current, neighbor);
      await queryClient.invalidateQueries({ queryKey: coupleQueryKey(userId) });
    } catch (error) {
      showToast({
        title: 'Не удалось изменить порядок категорий',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setReorderPending(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget.id);
      await invalidateAll();
      setDeleteTarget(null);
      showToast({
        title: 'Категория удалена',
        description: 'Желания из неё остались — теперь они без категории.',
        tone: 'success',
      });
    } catch (error) {
      showToast({
        title: 'Не удалось удалить категорию',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SettingsCard
      icon={FolderHeart}
      title="Категории желаний"
      description="Фантазии, романтика, приключения, подарки — переименовывайте, меняйте порядок, добавляйте свои."
    >
      {categories.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 px-4 py-5 text-center text-xs leading-relaxed text-white/45">
          Категорий пока нет. Создайте первую — например, «Романтика» или «Приключения».
        </p>
      ) : (
        <ul className="space-y-2.5">
          {categories.map((category, index) => {
            const count = wishes.filter((wish) => wish.category_id === category.id).length;
            return (
              <li
                key={category.id}
                className="rounded-2xl border border-white/8 bg-white/[0.035] p-3"
              >
                <div className="flex items-center gap-3">
                  <CategoryIcon emoji={category.emoji} color={category.color} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{category.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-white/42">
                      {category.description || 'Без описания'}
                      {' · '}
                      {count} {pluralize(count, ['желание', 'желания', 'желаний'])}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/6 pt-2.5">
                  <div className="flex items-center gap-1">
                    <IconButton
                      label={`Поднять категорию «${category.name}» выше`}
                      disabled={index === 0 || reorderPending}
                      onClick={() => void handleMove(index, -1)}
                    >
                      <ChevronUp className="size-4" aria-hidden />
                    </IconButton>
                    <IconButton
                      label={`Опустить категорию «${category.name}» ниже`}
                      disabled={index === categories.length - 1 || reorderPending}
                      onClick={() => void handleMove(index, 1)}
                    >
                      <ChevronDown className="size-4" aria-hidden />
                    </IconButton>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="soft"
                      size="sm"
                      onClick={() => setModal({ category })}
                      leftIcon={<Pencil className="size-3.5" aria-hidden />}
                    >
                      Изменить
                    </Button>
                    <IconButton
                      label={`Удалить категорию «${category.name}»`}
                      tone="danger"
                      onClick={() => setDeleteTarget(category)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Button
        variant="secondary"
        fullWidth
        className="mt-4"
        onClick={() => setModal({ category: null })}
        leftIcon={<Plus className="size-[18px]" aria-hidden />}
      >
        Добавить категорию
      </Button>

      {modal ? (
        <CategoryFormModal
          key={modal.category?.id ?? 'new'}
          open
          onClose={() => setModal(null)}
          coupleId={couple.id}
          category={modal.category}
          nextSortOrder={nextSortOrder}
          onSaved={() => {
            setModal(null);
            void invalidateAll();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Удалить категорию?"
        confirmLabel="Удалить категорию"
        description={
          <>
            Категория{' '}
            <span className="font-semibold text-white">«{deleteTarget?.name ?? ''}»</span> исчезнет у
            обоих участников. Желания из неё не удалятся — они останутся без категории, и вы сможете
            назначить им новую при редактировании.
          </>
        }
      />
    </SettingsCard>
  );
}

// ---------------------------------------------------------------------------
// Приватность и уведомления
// ---------------------------------------------------------------------------

const VISIBILITY_OPTIONS: Array<{ value: Visibility; label: string; icon: typeof Users }> = [
  { value: 'shared', label: 'Общее', icon: Users },
  { value: 'personal', label: 'Личное', icon: Lock },
];

function PreferencesSection({ profile }: { profile: Profile }) {
  const { applyProfile } = useAuth();
  const { showToast } = useToast();
  const [visibilityPending, setVisibilityPending] = useState<Visibility | null>(null);
  const [pendingKey, setPendingKey] = useState<PreferenceKey | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });
  const [requesting, setRequesting] = useState(false);

  const savePatch = async (patch: ProfilePatch): Promise<boolean> => {
    try {
      const updated = await updateProfile(profile.id, patch);
      applyProfile(updated);
      return true;
    } catch (error) {
      showToast({
        title: 'Не удалось сохранить настройку',
        description: getErrorMessage(error),
        tone: 'error',
      });
      return false;
    }
  };

  const handleVisibility = async (next: Visibility) => {
    if (visibilityPending || next === profile.default_visibility) return;
    setVisibilityPending(next);
    const ok = await savePatch({ default_visibility: next });
    setVisibilityPending(null);
    if (ok) {
      showToast({
        title: 'Приватность по умолчанию обновлена',
        description:
          next === 'shared'
            ? 'Новые желания будут общими, если не поменять видимость в форме.'
            : 'Новые желания будут личными, если не поменять видимость в форме.',
        tone: 'success',
      });
    }
  };

  const handleToggle = async (key: PreferenceKey, next: boolean) => {
    if (pendingKey) return;
    setPendingKey(key);
    await savePatch({ [key]: next } as ProfilePatch);
    setPendingKey(null);
  };

  const requestPermission = async () => {
    if (permission === 'unsupported' || requesting) return;
    setRequesting(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        showToast({
          title: 'Системные уведомления включены',
          description: 'Они будут появляться, пока приложение открыто.',
          tone: 'success',
        });
      } else if (result === 'denied') {
        showToast({
          title: 'Уведомления запрещены',
          description: 'Разрешить их можно в настройках браузера или телефона.',
          tone: 'info',
        });
      }
    } catch (error) {
      showToast({
        title: 'Не удалось запросить разрешение',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setRequesting(false);
    }
  };

  return (
    <SettingsCard
      icon={SlidersHorizontal}
      title="Приватность и уведомления"
      description="Что происходит с новыми желаниями и о чём присылать уведомления."
    >
      <div>
        <p className="mb-2 text-[13px] font-semibold text-white/80">
          Приватность новых желаний по умолчанию
        </p>
        <SegmentedControl
          options={VISIBILITY_OPTIONS}
          value={visibilityPending ?? profile.default_visibility}
          onChange={(next) => void handleVisibility(next)}
          ariaLabel="Приватность новых желаний по умолчанию"
          disabled={visibilityPending !== null}
        />
        <p className="mt-2 text-[11px] leading-relaxed text-white/42">
          {profile.default_visibility === 'shared'
            ? 'Новое желание увидит партнёр. В форме создания видимость можно поменять на «Личное».'
            : 'Новое желание будет видно только тебе. В форме создания видимость можно поменять на «Общее».'}
        </p>
      </div>

      <div className="divider my-4" />

      <p className="mb-1 text-[13px] font-semibold text-white/80">Уведомления в приложении</p>
      <p className="mb-3 text-[11px] leading-relaxed text-white/42">
        Отображаются в колокольчике и всплывающими карточками, пока приложение открыто.
      </p>
      <ul className="space-y-1">
        {NOTIFICATION_PREFERENCES.map((preference) => (
          <li
            key={preference.key}
            className="flex items-center justify-between gap-3 rounded-2xl px-1 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-white/88">{preference.title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-white/42">
                {preference.description}
              </p>
            </div>
            <Toggle
              checked={profile[preference.key]}
              onChange={(next) => void handleToggle(preference.key, next)}
              disabled={pendingKey !== null}
              label={`Уведомления: ${preference.title}`}
            />
          </li>
        ))}
      </ul>

      <div className="mt-3 rounded-2xl border border-white/8 bg-white/[0.035] p-3.5">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-xl border',
              permission === 'granted'
                ? 'border-emerald-300/20 bg-emerald-500/12 text-emerald-200'
                : 'border-white/10 bg-white/[0.05] text-pink-100',
            )}
          >
            {permission === 'granted' ? (
              <BellRing className="size-4" aria-hidden />
            ) : (
              <Bell className="size-4" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-white/88">Системные уведомления браузера</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-white/42">
              {permission === 'granted'
                ? 'Разрешены. Пока US TWO открыто, вы увидите системное уведомление о новых событиях.'
                : permission === 'denied'
                  ? 'Запрещены в настройках браузера или телефона. Разрешите их для этого сайта вручную.'
                  : permission === 'unsupported'
                    ? 'Этот браузер не поддерживает системные уведомления. На iPhone они доступны только у приложения, установленного на экран «Домой» (iOS 16.4+).'
                    : 'Можно разрешить системные уведомления — они приходят, только пока приложение открыто.'}
            </p>
            {permission === 'default' ? (
              <Button
                variant="secondary"
                size="sm"
                className="mt-2.5"
                loading={requesting}
                onClick={() => void requestPermission()}
              >
                Разрешить уведомления
              </Button>
            ) : null}
          </div>
        </div>
        <p className="mt-3 border-t border-white/6 pt-2.5 text-[11px] leading-relaxed text-white/35">
          Фоновая отправка (web-push) не подключена: уведомления приходят, только когда приложение
          открыто. На iPhone в Safari системные уведомления не поддерживаются — их можно включить
          после установки приложения на экран «Домой».
        </p>
      </div>
    </SettingsCard>
  );
}

// ---------------------------------------------------------------------------
// Установка PWA
// ---------------------------------------------------------------------------

function InstallSection() {
  const { showToast } = useToast();
  const { canInstall, installed, isIOS, install } = usePwaInstall();
  const [installing, setInstalling] = useState(false);

  const handleInstall = async () => {
    if (installing) return;
    setInstalling(true);
    try {
      const outcome = await install();
      if (outcome === 'accepted') {
        showToast({
          title: 'Приложение установлено',
          description: 'Откройте US TWO с экрана «Домой» — оно работает как отдельное приложение.',
          tone: 'success',
        });
      } else if (outcome === 'dismissed') {
        showToast({
          title: 'Установка отложена',
          description: 'Вернуться к установке можно в любой момент в этом разделе.',
          tone: 'info',
        });
      } else {
        showToast({
          title: 'Установка недоступна в этом браузере',
          description: isIOS
            ? 'На iPhone: Safari → «Поделиться» → «На экран „Домой“».'
            : 'Откройте сайт в Chrome или Edge и выберите «Установить приложение».',
          tone: 'info',
        });
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <SettingsCard
      icon={Smartphone}
      title="Установить на телефон"
      description="US TWO — PWA-приложение: его можно добавить на экран «Домой» и открывать без адресной строки."
    >
      {installed ? (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-300/15 bg-emerald-500/8 px-4 py-3.5">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-200" aria-hidden />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-emerald-50">Приложение установлено</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-50/55">
              US TWO уже открывается как отдельное приложение на этом устройстве.
            </p>
          </div>
        </div>
      ) : canInstall ? (
        <>
          <Button
            fullWidth
            loading={installing}
            onClick={() => void handleInstall()}
            leftIcon={<Download className="size-[18px]" aria-hidden />}
          >
            Установить приложение
          </Button>
          <p className="mt-2 text-[11px] leading-relaxed text-white/42">
            Браузер предложит подтвердить установку. После этого значок US TWO появится на экране
            «Домой» или на рабочем столе.
          </p>
        </>
      ) : isIOS ? (
        <>
          <ol className="space-y-2.5">
            {[
              'Откройте этот сайт в Safari на iPhone или iPad.',
              'Нажмите «Поделиться» — квадрат со стрелкой вверх.',
              'Выберите «На экран „Домой“» и нажмите «Добавить».',
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-[13px] leading-relaxed text-white/70">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-[11px] font-bold text-pink-100">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-white/42">
            <Share className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            На iPhone установка возможна только из Safari. В других браузерах пункта «На экран
            „Домой“» может не быть.
          </p>
        </>
      ) : (
        <>
          <ol className="space-y-2.5">
            {[
              'Откройте этот сайт в Chrome на Android.',
              'Нажмите меню ⋮ в правом верхнем углу.',
              'Выберите «Установить приложение» или «Добавить на главный экран» и подтвердите.',
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-[13px] leading-relaxed text-white/70">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-[11px] font-bold text-pink-100">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[11px] leading-relaxed text-white/42">
            Если браузер не предлагает установку, откройте сайт в Chrome или Edge. На компьютере
            значок установки появится справа в адресной строке.
          </p>
        </>
      )}

      <p className="mt-3 border-t border-white/6 pt-3 text-[11px] leading-relaxed text-white/35">
        Офлайн работает только оболочка приложения — интерфейс, шрифты и иконки. Желания, фото и
        комментарии хранятся в Supabase и требуют интернета: офлайн-синхронизация не реализована.
      </p>
    </SettingsCard>
  );
}

// ---------------------------------------------------------------------------
// Аккаунт
// ---------------------------------------------------------------------------

function AccountSection({ login }: { login: string }) {
  const { signOut, updatePassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/auth', { replace: true });
    } catch (error) {
      showToast({
        title: 'Не удалось выйти из аккаунта',
        description: getErrorMessage(error),
        tone: 'error',
      });
      setSigningOut(false);
    }
  };

  const closePasswordModal = () => {
    if (changingPassword) return;
    setPasswordOpen(false);
    setNewPassword('');
    setRepeatPassword('');
    setPasswordError(null);
  };

  const handleChangePassword = async () => {
    if (changingPassword) return;
    setPasswordError(null);
    if (newPassword.length < 6) {
      setPasswordError('Пароль должен содержать минимум 6 символов.');
      return;
    }
    if (newPassword !== repeatPassword) {
      setPasswordError('Пароли не совпадают.');
      return;
    }
    setChangingPassword(true);
    try {
      await updatePassword(newPassword);
      setChangingPassword(false);
      closePasswordModal();
      showToast({
        title: 'Пароль обновлён',
        description: 'В следующий раз входите с новым паролем.',
        tone: 'success',
      });
    } catch (error) {
      setChangingPassword(false);
      setPasswordError(getErrorMessage(error));
    }
  };

  return (
    <SettingsCard
      icon={KeyRound}
      title="Аккаунт"
      description="Логин и пароль для входа в US TWO на любом устройстве. Почта не используется."
    >
      <div className="rounded-2xl border border-white/8 bg-white/[0.035] px-4 py-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">Твой логин</p>
        <p className="mt-1 break-all font-mono text-lg font-bold tracking-[0.06em] text-white">
          {login || '—'}
        </p>
      </div>
      <p className="mt-2.5 text-[11px] leading-relaxed text-white/40">
        Сообщите логин партнёру, только если хотите, чтобы он мог войти под вашим аккаунтом. Обычно у
        каждого участника свой логин. Если пароль забыт — его можно сменить здесь, пока вы вошли.
      </p>
      <div className="mt-4 flex flex-col gap-2.5">
        <Button
          variant="secondary"
          fullWidth
          onClick={() => setPasswordOpen(true)}
          leftIcon={<KeyRound className="size-4" aria-hidden />}
        >
          Сменить пароль
        </Button>
        <Button
          variant="soft"
          fullWidth
          onClick={() => setConfirmOpen(true)}
          leftIcon={<LogOut className="size-4" aria-hidden />}
        >
          Выйти из аккаунта
        </Button>
      </div>

      <Modal
        open={passwordOpen}
        onClose={closePasswordModal}
        title="Сменить пароль"
        description="Придумайте новый пароль — минимум 6 символов."
        closeDisabled={changingPassword}
        className="max-w-md"
      >
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void handleChangePassword();
          }}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="account-new-password"
              className="mb-2 block text-[13px] font-semibold text-white/80"
            >
              Новый пароль
            </label>
            <input
              id="account-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                if (passwordError) setPasswordError(null);
              }}
              placeholder="Минимум 6 символов"
              autoComplete="new-password"
              disabled={changingPassword}
              className="glass-input min-h-12 px-4 text-base"
            />
          </div>
          <div>
            <label
              htmlFor="account-repeat-password"
              className="mb-2 block text-[13px] font-semibold text-white/80"
            >
              Повторите пароль
            </label>
            <input
              id="account-repeat-password"
              type="password"
              value={repeatPassword}
              onChange={(event) => {
                setRepeatPassword(event.target.value);
                if (passwordError) setPasswordError(null);
              }}
              placeholder="Ещё раз"
              autoComplete="new-password"
              disabled={changingPassword}
              className="glass-input min-h-12 px-4 text-base"
            />
          </div>
          {passwordError ? (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
            >
              {passwordError}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={closePasswordModal} disabled={changingPassword}>
              Отмена
            </Button>
            <Button type="submit" loading={changingPassword}>
              Сохранить пароль
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!signingOut) setConfirmOpen(false);
        }}
        onConfirm={() => void handleSignOut()}
        loading={signingOut}
        tone="primary"
        title="Выйти из аккаунта?"
        confirmLabel="Выйти"
        description="Вы выйдете из US TWO на этом устройстве. Желания, пара и настройки сохранятся — войти можно будет снова по email и паролю."
      />
    </SettingsCard>
  );
}

// ---------------------------------------------------------------------------
// Опасная зона
// ---------------------------------------------------------------------------

function DangerZone({ couple, userId }: { couple: Couple; userId: string }) {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const handleLeave = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await leaveCouple(userId, couple.id);
      setConfirmOpen(false);
      queryClient.removeQueries({ queryKey: wishesQueryKey(couple.id) });
      queryClient.removeQueries({ queryKey: notificationsQueryKey(userId) });
      await queryClient.invalidateQueries({ queryKey: coupleQueryKey(userId) });
      showToast({
        title: 'Вы покинули пару',
        description: 'Ваши желания удалены. Можно создать новую пару или присоединиться по коду.',
        tone: 'success',
      });
      navigate('/onboarding', { replace: true });
    } catch (error) {
      showToast({
        title: 'Не удалось покинуть пару',
        description: getErrorMessage(error),
        tone: 'error',
      });
      setLeaving(false);
    }
  };

  return (
    <SettingsCard
      icon={HeartCrack}
      title="Покинуть пару"
      description="Крайняя мера: действие нельзя отменить."
      tone="danger"
    >
      <p className="text-xs leading-relaxed text-white/50">
        Все ваши желания в этой паре — и личные, и общие — будут удалены вместе с фотографиями,
        комментариями и реакциями. Если вы создатель(ница) пары, права перейдут партнёру. Если вы
        уходите последним(ей), пара будет удалена полностью. Желания партнёра останутся у него.
      </p>
      <Button
        variant="danger"
        fullWidth
        className="mt-4"
        onClick={() => setConfirmOpen(true)}
        leftIcon={<HeartCrack className="size-4" aria-hidden />}
      >
        Покинуть пару
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!leaving) setConfirmOpen(false);
        }}
        onConfirm={() => void handleLeave()}
        loading={leaving}
        title="Точно покинуть пару?"
        confirmLabel="Покинуть пару навсегда"
        description={
          <>
            Вы выйдете из пары{' '}
            <span className="font-semibold text-white">«{couple.name}»</span>. Все ваши желания —
            включая общие — и их фотографии будут удалены без возможности восстановления. Партнёр
            больше не увидит их.
          </>
        }
      />
    </SettingsCard>
  );
}

// ---------------------------------------------------------------------------
// Страница
// ---------------------------------------------------------------------------

export function SettingsPage() {
  const { user, profile, applyProfile } = useAuth();
  const queryClient = useQueryClient();
  const { couple, members, categories, wishes } = useAppData();

  if (!user || !profile || !couple) return null;

  return (
    <div>
      <PageHeader
        eyebrow="US TWO"
        title="Настройки"
        subtitle="Профиль, пара, категории, приватность и установка приложения"
      />

      <div className="space-y-4">
        <ProfileSection
          profile={profile}
          onSaved={(updated) => {
            applyProfile(updated);
            void queryClient.invalidateQueries({ queryKey: coupleQueryKey(user.id) });
          }}
        />

        <PairSection couple={couple} members={members} userId={user.id} />

        <CategoriesSection couple={couple} categories={categories} wishes={wishes} userId={user.id} />

        <PreferencesSection profile={profile} />

        <InstallSection />

        <AccountSection login={emailToLogin(user.email)} />

        <DangerZone couple={couple} userId={user.id} />
      </div>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-white/28">
        US TWO · приватное пространство желаний для двоих
      </p>
    </div>
  );
}
