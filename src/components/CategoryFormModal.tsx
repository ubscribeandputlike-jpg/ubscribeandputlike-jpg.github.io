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

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Изменить категорию' : 'Новая категория'}
      description="Название, эмодзи и цвет можно менять в любой момент."
      closeDisabled={saving}
      className="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
          <CategoryIcon emoji={emoji} color={color} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{name.trim() || 'Название категории'}</p>
            <p className="mt-0.5 line-clamp-1 text-xs text-white/45">
              {description.trim() || 'Короткое описание появится здесь'}
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="category-name" className="mb-2 block text-[13px] font-semibold text-white/80">
            Название
          </label>
          <input
            id="category-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            placeholder="Например: Уютные вечера"
            className="glass-input min-h-12 px-4 text-base"
            autoComplete="off"
          />
        </div>

        <div>
          <label htmlFor="category-emoji" className="mb-2 block text-[13px] font-semibold text-white/80">
            Эмодзи
          </label>
          <div className="flex items-center gap-2">
            <input
              id="category-emoji"
              type="text"
              value={emoji}
              onChange={(event) => setEmoji(event.target.value.slice(0, 16))}
              maxLength={16}
              className="glass-input min-h-12 w-20 px-2 text-center text-xl"
              aria-label="Эмодзи категории"
            />
            <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto pb-1">
              {CATEGORY_EMOJIS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  className={cn(
                    'pressable flex size-10 shrink-0 items-center justify-center rounded-xl border text-lg transition',
                    emoji === item
                      ? 'border-pink-300/50 bg-pink-500/20'
                      : 'border-white/8 bg-white/[0.04] hover:bg-white/10',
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
          <span className="mb-2 block text-[13px] font-semibold text-white/80">Цвет</span>
          <div className="flex flex-wrap gap-2.5">
            {COLOR_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                className={cn(
                  'pressable relative flex size-11 items-center justify-center rounded-2xl border-2 transition',
                  CATEGORY_COLORS[key].swatch,
                  color === key
                    ? 'scale-105 border-white shadow-[0_8px_24px_-10px_rgba(255,255,255,0.5)]'
                    : 'border-white/10 opacity-75 hover:opacity-100',
                )}
                aria-label={CATEGORY_COLORS[key].label}
                aria-pressed={color === key}
              >
                {color === key ? <Check className="size-5 text-white drop-shadow" aria-hidden /> : null}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="category-description"
            className="mb-2 flex items-baseline justify-between text-[13px] font-semibold text-white/80"
          >
            Описание
            <span className="text-[11px] font-normal text-white/35">необязательно</span>
          </label>
          <textarea
            id="category-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={200}
            rows={2}
            placeholder="О чём эта категория?"
            className="glass-input min-h-[4.5rem] resize-none px-4 py-3 text-base leading-relaxed"
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
          >
            {error}
          </p>
        ) : null}

        <div className="flex gap-2.5 pt-1">
          <Button variant="ghost" onClick={onClose} disabled={saving} className="flex-1">
            Отмена
          </Button>
          <Button
            type="submit"
            loading={saving}
            leftIcon={<Check className="size-4" aria-hidden />}
            className="flex-[1.6]"
          >
            {editing ? 'Сохранить' : 'Создать категорию'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
