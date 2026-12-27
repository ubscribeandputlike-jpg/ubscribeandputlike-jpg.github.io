const STORAGE_KEY = 'us-two:pending-invite';

export function normalizeInviteCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function isValidInviteCode(code: string): boolean {
  // Алфавит кода без похожих символов I, O, 0 и 1.
  return /^[A-HJ-NP-Z2-9]{8}$/.test(code);
}

export function getPendingInvite(): string | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const code = normalizeInviteCode(raw);
    return isValidInviteCode(code) ? code : null;
  } catch {
    return null;
  }
}

export function setPendingInvite(code: string): void {
  try {
    const normalized = normalizeInviteCode(code);
    if (isValidInviteCode(normalized)) {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    }
  } catch {
    // localStorage может быть недоступен в приватном режиме — не критично.
  }
}

export function clearPendingInvite(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function buildInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `/join/${code}`;
  return `${window.location.origin}/join/${code}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // переходим к запасному способу ниже
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
