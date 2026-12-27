import { describe, expect, it } from 'vitest';
import {
  buildInviteUrl,
  isValidInviteCode,
  normalizeInviteCode,
} from '../src/lib/invite';
import {
  LOGIN_EMAIL_DOMAIN,
  emailToLogin,
  loginToEmail,
  normalizeLogin,
  validateLogin,
} from '../src/lib/auth';

describe('код приглашения', () => {
  it('нормализует ввод: верхний регистр, без пробелов и разделителей', () => {
    expect(normalizeInviteCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(normalizeInviteCode('ab cd 23 45')).toBe('ABCD2345');
    expect(normalizeInviteCode('').padEnd(0)).toBe('');
  });

  it('обрезает лишние символы до 8', () => {
    expect(normalizeInviteCode('ABCD2345XYZ')).toBe('ABCD2345');
  });

  it('принимает только 8 символов из алфавита без I, O, 0, 1', () => {
    expect(isValidInviteCode('ABCD2345')).toBe(true);
    expect(isValidInviteCode('ZZZZ9999')).toBe(true);

    expect(isValidInviteCode('ABCD234')).toBe(false);
    expect(isValidInviteCode('ABCD23456')).toBe(false);
    expect(isValidInviteCode('abcd2345')).toBe(false);
    expect(isValidInviteCode('ABCD2340')).toBe(false);
    expect(isValidInviteCode('ABCD2341')).toBe(false);
    expect(isValidInviteCode('ABCD234I')).toBe(false);
    expect(isValidInviteCode('ABCD234O')).toBe(false);
    expect(isValidInviteCode('')).toBe(false);
  });

  it('строит ссылку-приглашение (вне браузера — относительный путь)', () => {
    expect(buildInviteUrl('ABCD2345')).toBe('/join/ABCD2345');
  });
});

describe('логин вместо email', () => {
  it('нормализует логин: trim и нижний регистр', () => {
    expect(normalizeLogin('  Anton  ')).toBe('anton');
    expect(normalizeLogin('US_TWO')).toBe('us_two');
  });

  it('принимает корректные логины', () => {
    for (const login of ['anton', 'anton_2', 'a.b-c', 'abc', 'user123', 'a'.repeat(24)]) {
      expect(validateLogin(login), login).toBeNull();
    }
    expect(validateLogin('  Anton  ')).toBeNull();
  });

  it('отклоняет некорректные логины', () => {
    expect(validateLogin('')).toMatch(/придумайте/i);
    expect(validateLogin('   ')).toMatch(/придумайте/i);
    expect(validateLogin('ab')).toMatch(/минимум/i);
    expect(validateLogin('a'.repeat(25))).toMatch(/не длиннее/i);
    expect(validateLogin('anton petrov')).not.toBeNull();
    expect(validateLogin('антон')).not.toBeNull();
    expect(validateLogin('anton!')).not.toBeNull();
    expect(validateLogin('.anton')).not.toBeNull();
    expect(validateLogin('anton.')).not.toBeNull();
    expect(validateLogin('an..ton')).not.toBeNull();
    expect(validateLogin('anton@mail')).not.toBeNull();
  });

  it('превращает логин в служебный email и обратно', () => {
    expect(loginToEmail('Anton')).toBe(`anton@${LOGIN_EMAIL_DOMAIN}`);
    expect(emailToLogin(`anton@${LOGIN_EMAIL_DOMAIN}`)).toBe('anton');
    expect(emailToLogin(`  ANTON@${LOGIN_EMAIL_DOMAIN.toUpperCase()} `)).toBe('anton');
    expect(emailToLogin(null)).toBe('');
    expect(emailToLogin(undefined)).toBe('');
  });

  it('emailToLogin корректно обрабатывает адрес другого домена', () => {
    expect(emailToLogin('someone@example.com')).toBe('someone');
  });
});
