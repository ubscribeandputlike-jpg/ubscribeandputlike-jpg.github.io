import { describe, expect, it } from 'vitest';
import type { Wish } from '../src/types';
import { buildActivity } from '../src/lib/activity';
import {
  formatDate,
  formatDateTime,
  formatRelative,
  formatShortDate,
  formatToday,
  greetingForHour,
} from '../src/lib/format';

function makeWish(overrides: Partial<Wish>): Wish {
  return {
    id: 'wish-1',
    couple_id: 'couple-1',
    author_id: 'user-a',
    category_id: null,
    title: 'Желание',
    description: '',
    visibility: 'shared',
    status: 'new',
    priority: 'medium',
    completed_at: null,
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
    category: null,
    author: {
      id: 'user-a',
      display_name: 'Антон',
      avatar_emoji: '💜',
      avatar_color: 'violet',
    },
    photos: [],
    links: [],
    reactions: [],
    comments: [],
    ...overrides,
  };
}

describe('format', () => {
  it('форматирует даты на русском', () => {
    expect(formatDate('2026-12-27T12:00:00.000Z')).toBe('27 декабря 2026 г.');
    expect(formatShortDate('2026-12-27T12:00:00.000Z')).toBe('27 дек');
    expect(formatDateTime('2026-12-27T12:30:00.000Z')).toMatch(/^27 дек, \d{2}:\d{2}$/);
  });

  it('возвращает пустую строку для пустых и некорректных дат', () => {
    expect(formatDate(null)).toBe('');
    expect(formatShortDate(undefined)).toBe('');
    expect(formatDateTime('не дата')).toBe('');
  });

  it('formatToday выводит день недели с заглавной буквы', () => {
    const text = formatToday(new Date(2026, 11, 27, 12, 0, 0));
    expect(text.startsWith('Воскресенье')).toBe(true);
    expect(text).toContain('27');
    expect(text).toContain('декабря');
  });

  it('приветствие зависит от часа', () => {
    expect(greetingForHour(5)).toBe('Доброе утро');
    expect(greetingForHour(11)).toBe('Доброе утро');
    expect(greetingForHour(12)).toBe('Добрый день');
    expect(greetingForHour(17)).toBe('Добрый день');
    expect(greetingForHour(18)).toBe('Добрый вечер');
    expect(greetingForHour(22)).toBe('Добрый вечер');
    expect(greetingForHour(23)).toBe('Доброй ночи');
    expect(greetingForHour(0)).toBe('Доброй ночи');
    expect(greetingForHour(4)).toBe('Доброй ночи');
  });

  it('formatRelative: только что, минуты, часы, дни и дата', () => {
    const now = new Date('2026-12-27T12:00:00.000Z');
    expect(formatRelative('2026-12-27T11:59:40.000Z', now)).toBe('только что');
    expect(formatRelative('2026-12-27T12:00:00.000Z', now)).toBe('только что');
    expect(formatRelative('2026-12-27T11:55:00.000Z', now)).toBe('5 минут назад');
    expect(formatRelative('2026-12-27T12:05:00.000Z', now)).toBe('через 5 минут');
    expect(formatRelative('2026-12-27T10:00:00.000Z', now)).toBe('2 часа назад');
    expect(formatRelative('2026-12-24T12:00:00.000Z', now)).toBe('3 дня назад');
    expect(formatRelative('2026-12-10T12:00:00.000Z', now)).toBe('10 дек');
    expect(formatRelative(null, now)).toBe('');
  });
});

describe('buildActivity', () => {
  it('включает только общие желания', () => {
    const shared = makeWish({ id: 'shared-1', title: 'Поездка в горы' });
    const personal = makeWish({
      id: 'personal-1',
      title: 'Секрет',
      visibility: 'personal',
      created_at: '2026-12-20T10:00:00.000Z',
    });

    const items = buildActivity([shared, personal]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ type: 'wish', wishId: 'shared-1', wishTitle: 'Поездка в горы' });
  });

  it('добавляет события комментариев и исполнения', () => {
    const shared = makeWish({
      id: 'shared-1',
      status: 'done',
      completed_at: '2026-12-25T18:00:00.000Z',
      created_at: '2026-12-01T10:00:00.000Z',
      comments: [
        {
          id: 'c-1',
          wish_id: 'shared-1',
          author_id: 'user-b',
          body: 'Давай в январе!',
          created_at: '2026-12-02T11:00:00.000Z',
          updated_at: '2026-12-02T11:00:00.000Z',
          author: {
            id: 'user-b',
            display_name: 'Маша',
            avatar_emoji: '🌸',
            avatar_color: 'rose',
          },
        },
      ],
    });

    const items = buildActivity([shared]);
    expect(items.map((item) => item.type)).toEqual(['done', 'comment', 'wish']);
    expect(items[0].at).toBe('2026-12-25T18:00:00.000Z');
    expect(items.find((item) => item.type === 'comment')).toMatchObject({
      comment: 'Давай в январе!',
      actor: { display_name: 'Маша' },
    });
  });

  it('сортирует по времени по убыванию и соблюдает limit', () => {
    const wishes = [
      makeWish({ id: 'w1', created_at: '2026-12-01T10:00:00.000Z' }),
      makeWish({ id: 'w2', created_at: '2026-12-03T10:00:00.000Z' }),
      makeWish({ id: 'w3', created_at: '2026-12-02T10:00:00.000Z' }),
    ];

    const items = buildActivity(wishes, 2);
    expect(items).toHaveLength(2);
    expect(items.map((item) => item.wishId)).toEqual(['w2', 'w3']);
  });

  it('для пустого списка возвращает пустой массив', () => {
    expect(buildActivity([])).toEqual([]);
  });
});
