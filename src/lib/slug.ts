export function createId(prefix = 'id'): string {
  const random = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36).slice(-4);
  return `${prefix}-${stamp}${random}`;
}

export function toSlug(input: string, fallback = 'page'): string {
  const normalized = input
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    // Preserve ASCII alphanumerics, Thai Unicode block, spaces, hyphens, underscores
    .replace(/[^\w\s\u0E00-\u0E7F-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  if (!normalized) {
    return fallback;
  }
  return normalized;
}

export function ensureUniqueSlug(
  desired: string,
  existingSlugs: string[],
  fallback = 'page',
): string {
  const base = toSlug(desired, fallback);
  const used = new Set(existingSlugs.map((s) => s.toLowerCase()));
  if (!used.has(base.toLowerCase())) {
    return base;
  }
  let counter = 2;
  while (used.has(`${base}-${counter}`.toLowerCase())) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:') ||
    lower.startsWith('#') ||
    lower.startsWith('/') ||
    lower.startsWith('./') ||
    /^data:image\/(png|jpeg|jpg|webp|gif|avif|apng);base64,[a-z0-9+/=\s]+$/i.test(trimmed) ||
    /^data:video\/(mp4|webm);base64,[a-z0-9+/=\s]+$/i.test(trimmed)
  ) {
    return escapeHtml(trimmed);
  }
  return '#';
}

export function sanitizeCssColor(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (/^transparent$/i.test(trimmed)) {
    return 'transparent';
  }
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return trimmed;
  }
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function sanitizeCssFont(value: string, fallback: string): string {
  const cleaned = value.replace(/[;{}<>]/g, '').trim();
  return cleaned || fallback;
}

export function getPageFilename(page: { isHome: boolean; slug: string }): string {
  if (page.isHome) return 'index.html';
  const safeSlug = toSlug(page.slug, 'page');
  return safeSlug === 'index' ? 'index.html' : `${safeSlug}.html`;
}
