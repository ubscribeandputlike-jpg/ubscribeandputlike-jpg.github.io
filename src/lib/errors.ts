const EXACT_MESSAGES: Array<[RegExp, string]> = [
  [/INVALID_INVITE/i, 'Код приглашения не найден. Проверьте раскладку и попробуйте ещё раз.'],
  [/COUPLE_FULL/i, 'В этой паре уже два участника. Приглашение больше не действует.'],
  [/ALREADY_IN_COUPLE/i, 'Вы уже состоите в паре. Сначала покиньте текущую пару в настройках.'],
  [/NOT_OWNER/i, 'Обновить код приглашения может только создатель пары.'],
  [/NOT_IN_COUPLE/i, 'Вы пока не состоите в паре.'],
  [/AUTH_REQUIRED/i, 'Нужно войти в аккаунт.'],
  [/WISH_NOT_FOUND/i, 'Желание не найдено или больше недоступно.'],
  [/INVALID_STATUS/i, 'Неизвестный статус желания.'],
  [/CATEGORY_FROM_OTHER_COUPLE|wishes_category_id_fkey/i, 'Категория не найдена. Обновите страницу и попробуйте снова.'],
  [/WISH_AUTHOR_IMMUTABLE/i, 'Автора желания нельзя изменить.'],
  [/TITLE_REQUIRED|wishes_title_len/i, 'Укажите название желания (до 120 символов).'],
  [/wishes_description_len/i, 'Описание слишком длинное (максимум 6000 символов).'],
  [/wish_comments_body_len/i, 'Комментарий не может быть пустым или длиннее 2000 символов.'],
  [/wish_links_url_format/i, 'Ссылка должна начинаться с http:// или https://'],
  [/categories_name_len/i, 'Название категории — от 1 до 40 символов.'],
  [/profiles_display_name_len/i, 'Имя — от 1 до 60 символов.'],
  [/couples_name_len/i, 'Название пары — от 1 до 80 символов.'],
  [/row-level security policy/i, 'Недостаточно прав для этого действия.'],
  [/Bucket not found/i, 'Хранилище фото не настроено. Примените SQL-миграции из папки supabase/migrations.'],
  [/exceeded the maximum allowed size|Payload too large|The object.*too large/i, 'Фото слишком большое. Максимальный размер — 10 МБ.'],
  [/mime type.*not supported|invalid_mime_type/i, 'Этот формат фото не поддерживается. Используйте JPEG, PNG или WebP.'],
  [/The resource already exists/i, 'Файл с таким именем уже существует. Попробуйте ещё раз.'],
  [
    /CONFIRM_EMAIL_ENABLED/i,
    'В проекте Supabase включено подтверждение почты, а вход в US TWO — по логину. Отключите «Confirm email»: Authentication → Sign In / Providers → Email.',
  ],
  [/Invalid login credentials/i, 'Неверный логин или пароль.'],
  [/Email not confirmed/i, 'Аккаунт ещё не активирован. Попросите отключить «Confirm email» в настройках Supabase.'],
  [/User already registered|already been registered/i, 'Этот логин уже занят. Придумайте другой или войдите.'],
  [/email_address_invalid/i, 'Такой логин не подходит. Используйте латиницу, цифры, точку, дефис или подчёркивание (3–24 символа).'],
  [/Password should be at least|Password is too short/i, 'Пароль должен содержать минимум 6 символов.'],
  [/New password should be different/i, 'Новый пароль должен отличаться от старого.'],
  [
    /email rate limit exceeded/i,
    'Supabase ограничил отправку писем: в проекте всё ещё включён Confirm email. Выключите его: Authentication → Sign In / Providers → Email → Confirm email (OFF) → Save.',
  ],
  [/For security purposes.*once every|rate limit|too many requests/i, 'Слишком много попыток. Подождите немного и попробуйте снова.'],
  [/Unable to validate email address|invalid format/i, 'Проверьте правильность email.'],
  [/Signups not allowed|signup is disabled/i, 'Регистрация новых пользователей отключена в настройках Supabase.'],
  [/No API key found|Invalid API key|Invalid apikey/i, 'Неверный ключ Supabase. Проверьте переменные окружения VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.'],
  [/JWT expired|invalid JWT/i, 'Сессия истекла. Войдите в аккаунт заново.'],
  [/Failed to fetch|NetworkError|Load failed|fetch failed|ERR_NAME_NOT_RESOLVED|ECONNREFUSED/i, 'Нет соединения с сервером. Проверьте интернет и повторите попытку.'],
  [/Time-out|timeout|timed out/i, 'Сервер не ответил вовремя. Попробуйте ещё раз.'],
  [/User not found/i, 'Пользователь не найден.'],
];

export function getErrorMessage(error: unknown): string {
  if (!error) return 'Что-то пошло не так. Попробуйте ещё раз.';
  if (typeof error === 'string') {
    const mapped = mapMessage(error);
    return mapped ?? (error.trim() || 'Что-то пошло не так. Попробуйте ещё раз.');
  }

  const maybe = error as { message?: unknown; error_description?: unknown; details?: unknown; hint?: unknown; code?: unknown };
  const candidates = [maybe.message, maybe.error_description, maybe.details, maybe.hint, maybe.code]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0);

  for (const candidate of candidates) {
    const mapped = mapMessage(candidate);
    if (mapped) return mapped;
  }

  const first = candidates[0]?.trim();
  return first || 'Что-то пошло не так. Попробуйте ещё раз.';
}

function mapMessage(message: string): string | null {
  for (const [pattern, text] of EXACT_MESSAGES) {
    if (pattern.test(message)) return text;
  }
  return null;
}
