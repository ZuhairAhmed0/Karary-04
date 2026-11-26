/**
 * Validates that a URL uses http:, https:, or a relative root path (/).
 * Prevents javascript: and data: URI injection.
 * @param {string | undefined | null} rawUrl
 * @returns {boolean}
 */
export function isSafeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed, window.location.origin);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Safely opens an external URL in a new tab with noopener,noreferrer.
 * @param {string | undefined | null} url
 */
export function openExternalUrl(url) {
  if (!isSafeUrl(url)) return;
  window.open(url, '_blank', 'noopener,noreferrer');
}
