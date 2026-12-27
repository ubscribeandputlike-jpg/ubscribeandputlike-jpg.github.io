import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import type { AvatarColor, Category } from '../types';
import { CATEGORY_COLORS, CATEGORY_EMOJIS, COLOR_KEYS } from '../lib/constants';
import { useToast } from '../context/ToastContext';
import { createCategory, updateCategory } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';
import { CategoryIcon } from './ui/CategoryIcon';
import { Modal } from './ui/Modal';

interface CategoryFormModalProps {
  open: boolean;
  onClose: () => void;
  coupleId: string;
  category?: Category | null;
  nextSortOrder: number;
  onSaved: () => void;
}

export function CategoryFormModal({
  open,
  onClose,
  coupleId,
  category,
  nextSortOrder,
  onSaved,
}: CategoryFormModalProps) {
  const { showToast } = useToast();
  const editing = Boolean(category);

  const [name, setName] = useState(category?.name ?? '');
  const [emoji, setEmoji] = useState(category?.emoji ?? '✨');
  const [color, setColor] = useState<AvatarColor>(category?.color ?? 'violet');
  const [description, setDescription] = useState(category?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setError(null);

    const cleanName = name.trim();
    const cleanEmoji = emoji.trim() || '✨';
    const cleanDescription = description.trim();

    if (!cleanName) {
      setError('Придумайте название категории.');
      return;
    }
    if (cleanName.length > 40) {
      setError('Название категории — не длиннее 40 символов.');
      return;
    }
    if (cleanDescription.length > 200) {
      setError('Описание — не длиннее 200 символов.');
      return;
    }

    setSaving(true);
    try {
      if (editing && category) {
        await updateCategory(category.id, {
          name: cleanName,
          emoji: cleanEmoji,
          color,
          description: cleanDescription,
        });
        showToast({ title: 'Категория обновлена', tone: 'success' });
      } else {
        await createCategory({
          couple_id: coupleId,
          name: cleanName,
          emoji: cleanEmoji,
          color,
          description: cleanDescription,
          sort_order: nextSortOrder,
        });
        showToast({ title: 'Категория создана', tone: 'success' });
      }
      onSaved();
    } catch (saveError) {
      const message = getErrorMessage(saveError);
      setError(message);
      showToast({ title: 'Не удалось сохранить категорию', description: message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const palette = CATEGORY_COLORS[color] ?? CATEGORY_COLORS.violet;

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Категория"
      title={editing ? 'Изменить категорию' : 'Новая категория'}
      description="Название, эмодзи и цвет можно менять в любой момент."
      closeDisabled={saving}
      className="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="ring-gradient relative flex items-center gap-3.5 overflow-hidden rounded-[1.55rem] border border-white/[0.08] bg-[#160c2b]/70 p-3.5">
          <div
            className={cn(
              'pointer-events-none absolute -left-10 -top-14 size-40 rounded-full bg-gradient-to-br opacity-35 blur-2xl',
              palette.gradient,
            )}
            aria-hidden="true"
          />
          <CategoryIcon emoji={emoji} color={color} size="lg" className="relative" />
          <div className="relative min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-pink-100/55">
              Превью
            </p>
            <p className="mt-1 truncate text-[15px] font-bold tracking-[-0.01em] text-white">
              {name.trim() || 'Название категории'}
            </p>
            <p className="mt-0.5 line-clamp-1 text-xs text-white/45">
              {description.trim() || 'Короткое описание появится здесь'}
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="category-name" className="mb-2 block text-[13px] font-semibold text-white/82">
            Название
          </label>
          <input
            id="category-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            placeholder="Например: Уютные вечера"
            className="glass-input min-h-[3.25rem] px-4 text-base font-medium"
            autoComplete="off"
          />
        </div>

        <div>
          <label htmlFor="category-emoji" className="mb-2 block text-[13px] font-semibold text-white/82">
            Эмодзи
          </label>
          <div className="flex items-center gap-2">
            <input
              id="category-emoji"
              type="text"
              value={emoji}
              onChange={(event) => setEmoji(event.target.value.slice(0, 16))}
              maxLength={16}
              className="glass-input min-h-[3.1rem] w-[4.25rem] shrink-0 px-2 text-center text-2xl"
              aria-label="Эмодзи категории"
            />
            <div className="surface-inset no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto overscroll-x-contain rounded-[1.15rem] p-1.5">
              {CATEGORY_EMOJIS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  className={cn(
                    'pressable flex size-10 shrink-0 items-center justify-center rounded-[0.8rem] border text-lg transition',
                    emoji === item
                      ? 'border-pink-300/50 bg-gradient-to-br from-violet-500/40 to-pink-500/35 shadow-[0_8px_18px_-10px_rgba(244,63,142,0.9)]'
                      : 'border-transparent hover:bg-white/[0.07]',
                  )}
                  aria-label={`Выбрать эмодзи ${item}`}
                  aria-pressed={emoji === item}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[13px] font-semibold text-white/82">Цвет</span>
          <div className="flex flex-wrap gap-2.5">
            {COLOR_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                className={cn(
                  'pressable relative flex size-11 items-center justify-center rounded-[1rem] border-2 bg-gradient-to-br transition',
                  CATEGORY_COLORS[key].swatch,
                  color === key
                    ? 'scale-105 border-white shadow-[0_0_0_4px_rgba(244,63,142,0.26),0_10px_22px_-10px_rgba(0,0,0,0.7)]'
                    : 'border-white/10 opacity-60 hover:opacity-100',
                )}
                aria-label={CATEGORY_COLORS[key].label}
                aria-pressed={color === key}
              >
                {color === key ? (
                  <Check className="size-5 text-white drop-shadow" aria-hidden />
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="category-description"
            className="mb-2 flex items-baseline justify-between text-[13px] font-semibold text-white/82"
          >
            Описание
            <span className="text-[11px] font-normal text-white/38">необязательно</span>
          </label>
          <textarea
            id="category-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={200}
            rows={2}
            placeholder="О чём эта категория?"
            className="glass-input min-h-[4.75rem] resize-none px-4 py-3 text-base leading-relaxed"
          />
        </div>

        {error ? (
          <p role="alert" className="error-banner">
            {error}
          </p>
        ) : null}

        <div className="flex gap-2.5 pt-1">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={saving}
            className="shrink-0 border border-white/[0.08] bg-white/[0.03] px-4"
          >
            Отмена
          </Button>
          <Button
            type="submit"
            loading={saving}
            leftIcon={<Check className="size-4 shrink-0" aria-hidden />}
            className="btn-brand ring-gradient min-w-0 flex-1 whitespace-nowrap px-3 text-[13.5px] min-[360px]:text-sm"
          >
            {editing ? 'Сохранить' : 'Создать категорию'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
