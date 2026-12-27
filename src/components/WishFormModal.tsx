import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ImageOff,
  Link2,
  Lock,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  Category,
  Visibility,
  Wish,
  WishLinkInput,
  WishPriority,
  WishPhoto,
  WishSavePayload,
  WishStatus,
} from '../types';
import {
  MAX_PHOTOS_PER_WISH,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  VISIBILITY_META,
} from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createWish, updateWish } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { preparePhoto, type PreparedPhoto } from '../lib/images';
import { cn, newId, normalizeUrl } from '../lib/utils';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { SegmentedControl } from './ui/SegmentedControl';
import { Spinner } from './ui/Spinner';

interface LinkRow {
  key: string;
  url: string;
  title: string;
}

interface WishFormModalProps {
  open: boolean;
  onClose: () => void;
  coupleId: string;
  categories: Category[];
  wish?: Wish | null;
  defaultCategoryId?: string | null;
  defaultVisibility?: Visibility;
  onSaved: (wishId: string, mode: 'create' | 'edit') => void;
}

function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-white/80">
        {children}
      </label>
      {hint ? <span className="text-[11px] text-white/35">{hint}</span> : null}
    </div>
  );
}

export function WishFormModal({
  open,
  onClose,
  coupleId,
  categories,
  wish,
  defaultCategoryId,
  defaultVisibility = 'shared',
  onSaved,
}: WishFormModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const editing = Boolean(wish);

  const initialCategory =
    wish?.category_id && categories.some((c) => c.id === wish.category_id)
      ? wish.category_id
      : !wish && defaultCategoryId && categories.some((c) => c.id === defaultCategoryId)
        ? defaultCategoryId
        : '';

  const [title, setTitle] = useState(wish?.title ?? '');
  const [description, setDescription] = useState(wish?.description ?? '');
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [visibility, setVisibility] = useState<Visibility>(wish?.visibility ?? defaultVisibility);
  const [status, setStatus] = useState<WishStatus>(wish?.status ?? 'new');
  const [priority, setPriority] = useState<WishPriority>(wish?.priority ?? 'medium');
  const [links, setLinks] = useState<LinkRow[]>(
    () =>
      wish?.links.map((link) => ({
        key: newId(),
        url: link.url,
        title: link.title,
      })) ?? [],
  );
  const [existingPhotos, setExistingPhotos] = useState<WishPhoto[]>(wish?.photos ?? []);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const [newPhotos, setNewPhotos] = useState<PreparedPhoto[]>([]);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const totalPhotos = existingPhotos.length + newPhotos.length;
  const atPhotoLimit = totalPhotos >= MAX_PHOTOS_PER_WISH;

  const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (selected.length === 0) return;

    const remaining = MAX_PHOTOS_PER_WISH - totalPhotos;
    if (remaining <= 0) {
      showToast({
        title: 'Достигнут лимит фото',
        description: `К одному желанию можно прикрепить не больше ${MAX_PHOTOS_PER_WISH} фотографий.`,
        tone: 'info',
      });
      return;
    }

    if (selected.length > remaining) {
      showToast({
        title: 'Можно добавить ещё не все фото',
        description: `Лимит — ${MAX_PHOTOS_PER_WISH} фото на желание. Обрабатываем первые ${remaining}.`,
        tone: 'info',
      });
    }

    setProcessingPhotos(true);
    const prepared: PreparedPhoto[] = [];

    for (const file of selected.slice(0, remaining)) {
      try {
        const optimized = await preparePhoto(file);
        const previewUrl = URL.createObjectURL(optimized);
        objectUrlsRef.current.add(previewUrl);
        prepared.push({ id: newId(), file: optimized, previewUrl });
      } catch (photoError) {
        showToast({
          title: `Фото «${file.name}» не добавлено`,
          description: getErrorMessage(photoError),
          tone: 'error',
        });
      }
    }

    if (prepared.length > 0) {
      setNewPhotos((current) => [...current, ...prepared]);
    }
    setProcessingPhotos(false);
  };

  const removeNewPhoto = (photo: PreparedPhoto) => {
    URL.revokeObjectURL(photo.previewUrl);
    objectUrlsRef.current.delete(photo.previewUrl);
    setNewPhotos((current) => current.filter((item) => item.id !== photo.id));
  };

  const removeExistingPhoto = (photo: WishPhoto) => {
    setExistingPhotos((current) => current.filter((item) => item.id !== photo.id));
    setRemovedPhotoIds((current) => (current.includes(photo.id) ? current : [...current, photo.id]));
  };

  const addLinkRow = () => {
    if (links.length >= 6) return;
    setLinks((current) => [...current, { key: newId(), url: '', title: '' }]);
  };

  const updateLinkRow = (key: string, patch: Partial<Pick<LinkRow, 'url' | 'title'>>) => {
    setLinks((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const removeLinkRow = (key: string) => {
    setLinks((current) => current.filter((row) => row.key !== key));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setError(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Придумайте название желания — хотя бы пару слов.');
      return;
    }
    if (cleanTitle.length > 120) {
      setError('Название должно быть не длиннее 120 символов.');
      return;
    }

    const cleanDescription = description.trim();
    if (cleanDescription.length > 6000) {
      setError('Описание слишком длинное — максимум 6000 символов.');
      return;
    }

    const cleanLinks: WishLinkInput[] = [];
    for (const row of links) {
      const rawUrl = row.url.trim();
      const cleanTitle = row.title.trim();
      if (!rawUrl) {
        if (cleanTitle) {
          setError('У ссылки есть подпись, но нет адреса. Добавьте URL или удалите строку.');
          return;
        }
        continue;
      }
      try {
        cleanLinks.push({ url: normalizeUrl(rawUrl), title: cleanTitle.slice(0, 120) });
      } catch (linkError) {
        setError(`Ссылка ${cleanLinks.length + 1}: ${getErrorMessage(linkError)}`);
        return;
      }
    }
    if (cleanLinks.length > 6) {
      setError('К одному желанию можно добавить не больше 6 ссылок.');
      return;
    }

    if (!user) {
      setError('Сессия истекла. Войдите в аккаунт заново.');
      return;
    }

    const payload: WishSavePayload = {
      title: cleanTitle,
      description: cleanDescription,
      category_id: categoryId || null,
      visibility,
      status,
      priority,
      links: cleanLinks,
      newPhotos: newPhotos.map((photo) => photo.file),
      removedPhotoIds,
    };

    setSaving(true);
    setProgress(editing ? 'Сохраняем изменения…' : 'Создаём желание…');

    try {
      const onProgress = (current: number, total: number) => {
        setProgress(`Загружаем фото ${current} из ${total}…`);
      };

      if (editing && wish) {
        await updateWish(wish.id, payload, onProgress);
        showToast({
          title: 'Изменения сохранены',
          description: visibility === 'shared' ? 'Желание видят оба участника пары.' : 'Желание осталось личным.',
          tone: 'success',
        });
        onSaved(wish.id, 'edit');
      } else {
        const wishId = await createWish(coupleId, user.id, payload, onProgress);
        showToast({
          title: 'Желание добавлено ✨',
          description:
            visibility === 'shared'
              ? 'Оно уже в общем списке — партнёр увидит его при синхронизации.'
              : 'Оно в разделе «Мои желания» и видно только тебе.',
          tone: 'success',
        });
        onSaved(wishId, 'create');
      }
    } catch (saveError) {
      const message = getErrorMessage(saveError);
      setError(message);
      showToast({ title: 'Не удалось сохранить желание', description: message, tone: 'error' });
    } finally {
      setSaving(false);
      setProgress('');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Редактировать желание' : 'Новое желание'}
      description={
        editing
          ? 'Обновите детали, фото или приватность.'
          : 'Опишите мечту так, чтобы её захотелось исполнить.'
      }
      closeDisabled={saving}
      bodyClassName="pb-0"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <FieldLabel htmlFor="wish-title" hint={`${title.length}/120`}>
            Название
          </FieldLabel>
          <input
            id="wish-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            placeholder="Например: уикенд в домике у озера"
            className="glass-input min-h-12 px-4 text-base"
            autoComplete="off"
            enterKeyHint="next"
          />
        </div>

        <div>
          <FieldLabel htmlFor="wish-description" hint="необязательно">
            Описание
          </FieldLabel>
          <textarea
            id="wish-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={6000}
            rows={4}
            placeholder="Детали, настроение, место, примерные даты…"
            className="glass-input min-h-[7rem] resize-y px-4 py-3 text-base leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 min-[430px]:grid-cols-2">
          <div>
            <FieldLabel htmlFor="wish-category">Категория</FieldLabel>
            <div className="relative">
              <select
                id="wish-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="glass-input min-h-12 appearance-none px-4 pr-10 text-base"
              >
                <option value="" className="bg-[#160c28] text-white">
                  Без категории
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id} className="bg-[#160c28] text-white">
                    {category.emoji} {category.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-white/40"
                aria-hidden
              />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="wish-status">Статус</FieldLabel>
            <div className="relative">
              <select
                id="wish-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as WishStatus)}
                className="glass-input min-h-12 appearance-none px-4 pr-10 text-base"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-[#160c28] text-white">
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-white/40"
                aria-hidden
              />
            </div>
          </div>
        </div>

        <div>
          <FieldLabel>Приватность</FieldLabel>
          <SegmentedControl<Visibility>
            ariaLabel="Приватность желания"
            value={visibility}
            onChange={setVisibility}
            options={[
              { value: 'shared', label: VISIBILITY_META.shared.short, icon: Users },
              { value: 'personal', label: VISIBILITY_META.personal.short, icon: Lock },
            ]}
          />
          <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-white/45">
            {visibility === 'shared' ? (
              <Users className="mt-0.5 size-3.5 shrink-0 text-pink-200/70" aria-hidden />
            ) : (
              <Lock className="mt-0.5 size-3.5 shrink-0 text-violet-200/70" aria-hidden />
            )}
            <span>{VISIBILITY_META[visibility].description}</span>
          </p>
        </div>

        <div>
          <FieldLabel>Насколько хочется</FieldLabel>
          <SegmentedControl<WishPriority>
            ariaLabel="Приоритет желания"
            value={priority}
            onChange={setPriority}
            options={PRIORITY_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
          />
        </div>

        <div>
          <FieldLabel hint={`${totalPhotos}/${MAX_PHOTOS_PER_WISH}`}>Фотографии</FieldLabel>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFilesSelected}
            disabled={processingPhotos || saving}
          />

          {totalPhotos > 0 || processingPhotos ? (
            <div className="mb-2.5 grid grid-cols-3 gap-2">
              {existingPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]"
                >
                  {photo.url ? (
                    <img src={photo.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-white/40">
                      <ImageOff className="size-5" aria-hidden />
                      <span className="text-[10px]">Нет фото</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeExistingPhoto(photo)}
                    disabled={saving}
                    className="pressable absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md hover:bg-rose-500/80 disabled:opacity-50"
                    aria-label="Удалить фото"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
              ))}
              {newPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-square overflow-hidden rounded-2xl border border-pink-300/25 bg-white/[0.04]"
                >
                  <img src={photo.previewUrl} alt="" className="h-full w-full object-cover" />
                  <span className="absolute bottom-1.5 left-1.5 rounded-full border border-white/15 bg-black/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-pink-100 backdrop-blur-md">
                    новое
                  </span>
                  <button
                    type="button"
                    onClick={() => removeNewPhoto(photo)}
                    disabled={saving}
                    className="pressable absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md hover:bg-rose-500/80 disabled:opacity-50"
                    aria-label="Убрать новое фото"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
              ))}
              {processingPhotos ? (
                <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] text-white/50">
                  <Spinner className="size-5" />
                  <span className="text-[10px]">Обработка…</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {!atPhotoLimit ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={processingPhotos || saving}
              className="pressable glass-soft flex min-h-[4.25rem] w-full items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/15 px-4 text-[13px] font-medium text-white/55 transition hover:border-pink-300/35 hover:text-white disabled:opacity-50"
            >
              {processingPhotos ? (
                <Spinner className="size-5" />
              ) : (
                <Camera className="size-5 text-pink-200/80" aria-hidden />
              )}
              <span>Добавить фото с устройства</span>
            </button>
          ) : (
            <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-center text-xs text-white/40">
              Достигнут лимит — {MAX_PHOTOS_PER_WISH} фото. Уберите лишнее, чтобы добавить новое.
            </p>
          )}
          <p className="mt-2 text-[11px] leading-relaxed text-white/35">
            Большие фото автоматически сжимаются до 1600 px. Файлы хранятся в приватном хранилище и
            открываются только по временным ссылкам.
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-white/80">Ссылки</span>
            <span className="text-[11px] text-white/35">до 6 штук</span>
          </div>

          {links.length === 0 ? (
            <p className="mb-2.5 text-xs leading-relaxed text-white/40">
              Добавьте ссылку на отель, ресторан, билеты или товар — чтобы потом не искать.
            </p>
          ) : (
            <div className="mb-2.5 space-y-2.5">
              {links.map((row, index) => (
                <div
                  key={row.key}
                  className="glass-soft space-y-2 rounded-2xl p-3"
                >
                  <div className="flex items-center gap-2">
                    <Link2 className="size-4 shrink-0 text-pink-200/70" aria-hidden />
                    <input
                      type="url"
                      value={row.url}
                      onChange={(event) => updateLinkRow(row.key, { url: event.target.value })}
                      placeholder="https://example.com/..."
                      maxLength={2048}
                      inputMode="url"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="glass-input min-h-11 flex-1 px-3.5 text-base"
                      aria-label={`Ссылка ${index + 1}`}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.title}
                      onChange={(event) => updateLinkRow(row.key, { title: event.target.value })}
                      placeholder="Подпись (необязательно)"
                      maxLength={120}
                      className="glass-input min-h-11 flex-1 px-3.5 text-base"
                      aria-label={`Подпись к ссылке ${index + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeLinkRow(row.key)}
                      disabled={saving}
                      className="pressable flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/8 bg-white/[0.04] text-white/45 transition hover:border-rose-300/25 hover:bg-rose-500/15 hover:text-rose-200 disabled:opacity-50"
                      aria-label={`Удалить ссылку ${index + 1}`}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {links.length < 6 ? (
            <Button
              variant="soft"
              size="sm"
              onClick={addLinkRow}
              leftIcon={<Plus className="size-4" aria-hidden />}
              disabled={saving}
            >
              Добавить ссылку
            </Button>
          ) : null}
        </div>

        <div className="sticky bottom-0 z-10 -mx-5 mt-6 border-t border-white/8 bg-[#0d0719]/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
          {error ? (
            <p
              role="alert"
              className="mb-2.5 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
            >
              {error}
            </p>
          ) : null}
          {saving && progress ? (
            <p className="mb-2.5 flex items-center gap-2 text-xs text-white/55" role="status">
              <Spinner className="size-3.5" />
              {progress}
            </p>
          ) : null}
          <div className="flex gap-2.5">
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={saving}
              className={cn('flex-1')}
            >
              Отмена
            </Button>
            <Button
              type="submit"
              loading={saving}
              leftIcon={<Check className="size-4" aria-hidden />}
              className="flex-[1.6]"
            >
              {editing ? 'Сохранить' : 'Добавить желание'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
