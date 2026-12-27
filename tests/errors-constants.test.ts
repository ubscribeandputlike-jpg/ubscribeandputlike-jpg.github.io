import { describe, expect, it } from 'vitest';
import type { Profile } from '../src/types';
import { notificationTypeEnabled } from '../src/lib/constants';
import { getErrorMessage } from '../src/lib/errors';

describe('getErrorMessage', () => {
  it('переводит коды RPC и ограничений БД', () => {
    expect(getErrorMessage({ message: 'INVALID_INVITE' })).toMatch(/Код приглашения не найден/);
    expect(getErrorMessage({ message: 'COUPLE_FULL' })).toMatch(/уже два участника/);
    expect(getErrorMessage({ message: 'ALREADY_IN_COUPLE' })).toMatch(/уже состоите в паре/);
    expect(getErrorMessage({ message: 'WISH_NOT_FOUND' })).toMatch(/не найдено/);
    expect(getErrorMessage({ message: 'new row violates row-level security policy for table "wishes"' })).toMatch(
      /Недостаточно прав/,
    );
  });

  it('переводит ошибки входа по логину', () => {
    expect(getErrorMessage({ message: 'Invalid login credentials' })).toBe('Неверный логин или пароль.');
    expect(getErrorMessage({ message: 'User already registered' })).toMatch(/логин уже занят/);
    expect(getErrorMessage('CONFIRM_EMAIL_ENABLED')).toMatch(/Confirm email/);
    expect(getErrorMessage({ message: 'email_address_invalid' })).toMatch(/логин не подходит/i);
  });

  it('объясняет лимит писем Supabase отдельно от общего rate limit', () => {
    expect(getErrorMessage({ message: 'email rate limit exceeded' })).toMatch(/Confirm email/);
    expect(getErrorMessage({ message: 'Request rate limit reached' })).toMatch(/Слишком много попыток/);
  });

  it('переводит сетевые ошибки и размер файла', () => {
    expect(getErrorMessage({ message: 'Failed to fetch' })).toMatch(/Нет соединения/);
    expect(getErrorMessage({ message: 'The object exceeded the maximum allowed size' })).toMatch(/10 МБ/);
  });

  it('возвращает исходный текст для неизвестной ошибки', () => {
    expect(getErrorMessage({ message: 'Что-то своё' })).toBe('Что-то своё');
    expect(getErrorMessage(new Error('Просто ошибка'))).toBe('Просто ошибка');
  });

  it('использует error_description, если message пустой', () => {
    expect(getErrorMessage({ message: '', error_description: 'Invalid login credentials' })).toBe(
      'Неверный логин или пароль.',
    );
  });

  it('возвращает запасной текст для пустых значений', () => {
    const fallback = 'Что-то пошло не так. Попробуйте ещё раз.';
    expect(getErrorMessage(null)).toBe(fallback);
    expect(getErrorMessage(undefined)).toBe(fallback);
    expect(getErrorMessage('')).toBe(fallback);
    expect(getErrorMessage('   ')).toBe(fallback);
    expect(getErrorMessage({})).toBe(fallback);
  });
});

describe('notificationTypeEnabled', () => {
  const profile = {
    notify_new_wishes: true,
    notify_comments: false,
    notify_reactions: true,
    notify_status: false,
  } as Pick<Profile, 'notify_new_wishes' | 'notify_comments' | 'notify_reactions' | 'notify_status'>;

  it('сопоставляет тип уведомления с настройкой профиля', () => {
    expect(notificationTypeEnabled(profile, 'new_wish')).toBe(true);
    expect(notificationTypeEnabled(profile, 'comment')).toBe(false);
    expect(notificationTypeEnabled(profile, 'reaction')).toBe(true);
    expect(notificationTypeEnabled(profile, 'status')).toBe(false);
  });

  it('без профиля все уведомления выключены', () => {
    expect(notificationTypeEnabled(null, 'new_wish')).toBe(false);
    expect(notificationTypeEnabled(undefined, 'comment')).toBe(false);
  });
});
