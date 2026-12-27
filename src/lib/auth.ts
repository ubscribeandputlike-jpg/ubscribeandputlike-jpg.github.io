/**
 * Вход в US TWO без почты: пользователь придумывает логин и пароль.
 * Supabase Auth работает с email, поэтому логин превращается в служебный адрес
 * вида `<логин>@ustwo.example.com`. Письма на него никогда не отправляются:
 * в проекте Supabase должно быть выключено «Confirm email».
 */
export const LOGIN_EMAIL_DOMAIN = 'ustwo.example.com';
export const LOGIN_MIN_LENGTH = 3;
export const LOGIN_MAX_LENGTH = 24;

const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{1,22}[a-z0-9]$/;

export function normalizeLogin(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Возвращает текст ошибки или null, если логин подходит. */
export function validateLogin(raw: string): string | null {
  const login = normalizeLogin(raw);
  if (!login) return 'Придумайте логин.';
  if (login.length < LOGIN_MIN_LENGTH) {
    return `Логин — минимум ${LOGIN_MIN_LENGTH} символа.`;
  }
  if (login.length > LOGIN_MAX_LENGTH) {
    return `Логин — не длиннее ${LOGIN_MAX_LENGTH} символов.`;
  }
  if (!LOGIN_RE.test(login) || login.includes('..')) {
    return 'Логин: латиница, цифры, точка, дефис или подчёркивание. Начинается и заканчивается буквой или цифрой.';
  }
  return null;
}

export function loginToEmail(raw: string): string {
  return `${normalizeLogin(raw)}@${LOGIN_EMAIL_DOMAIN}`;
}

export function emailToLogin(email: string | null | undefined): string {
  const value = (email ?? '').trim().toLowerCase();
  const suffix = `@${LOGIN_EMAIL_DOMAIN}`;
  if (value.endsWith(suffix)) return value.slice(0, -suffix.length);
  return value.split('@')[0] ?? '';
}
