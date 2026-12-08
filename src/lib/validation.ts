export function sanitizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('#')) return trimmed;
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '' : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return '';
  }
}

export function isSafeAssetUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeDigitsPhone(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const digits = normalizeDigitsPhone(phone);
  if (!digits) return '#contact';
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const base = `https://wa.me/${normalized}`;
  if (message && message.trim()) {
    return `${base}?text=${encodeURIComponent(message.trim())}`;
  }
  return base;
}

export function buildTelUrl(phone: string): string {
  const digits = normalizeDigitsPhone(phone);
  if (!digits) return '#contact';
  const normalized = digits.length === 10 ? `+91${digits}` : `+${digits}`;
  return `tel:${normalized}`;
}

export function buildInstagramUrl(handleOrUrl: string): string {
  const trimmed = handleOrUrl.trim().replace(/^@/, '');
  if (!trimmed) return 'https://www.instagram.com/nexora_technologies_koppa';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return sanitizeHttpUrl(trimmed) || 'https://www.instagram.com/nexora_technologies_koppa';
  }
  const cleanHandle = trimmed.replace(/[^a-zA-Z0-9._]/g, '');
  return `https://www.instagram.com/${cleanHandle}`;
}

export interface InquiryValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    phone?: string;
    service?: string;
    message?: string;
  };
}

export function validateInquiryInput(input: {
  name: string;
  phone: string;
  service: string;
  message: string;
}): InquiryValidationResult {
  const errors: InquiryValidationResult['errors'] = {};
  const name = input.name.trim();
  const digits = normalizeDigitsPhone(input.phone);
  const service = input.service.trim();
  const message = input.message.trim();

  if (name.length < 2 || name.length > 100) {
    errors.name = 'Please enter your name (2 to 100 characters).';
  }
  if (digits.length < 10 || digits.length > 15) {
    errors.phone = 'Please enter a valid 10-digit phone or WhatsApp number.';
  }
  if (!service) {
    errors.service = 'Please select a service.';
  }
  if (message.length < 5 || message.length > 2000) {
    errors.message = 'Please enter a brief message (at least 5 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateAdminSetupInput(
  username: string,
  password: string,
  confirmPassword: string
): { valid: boolean; error?: string } {
  if (username.trim() !== 'nexora') {
    return { valid: false, error: 'Only the authorized username "nexora" is allowed.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Owner password must be at least 8 characters long.' };
  }
  if (password !== confirmPassword) {
    return { valid: false, error: 'Password confirmation does not match.' };
  }
  return { valid: true };
}

export function moveItemByIndex<T>(items: T[], index: number, direction: 'up' | 'down'): T[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= items.length || targetIndex < 0 || targetIndex >= items.length) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, moved);
  return copy;
}

export interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export function evaluateRateLimit(
  existing: RateLimitEntry | undefined,
  nowMs: number,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number; nextEntry: RateLimitEntry } {
  if (!existing || nowMs >= existing.resetAt) {
    return {
      allowed: true,
      retryAfterSec: 0,
      nextEntry: { count: 1, resetAt: nowMs + windowMs },
    };
  }
  if (existing.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
      nextEntry: existing,
    };
  }
  return {
    allowed: true,
    retryAfterSec: 0,
    nextEntry: { count: existing.count + 1, resetAt: existing.resetAt },
  };
}
