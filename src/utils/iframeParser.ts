export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractIframeSrc(iframeMarkup: string, fallbackUrl: string): string {
  const match = iframeMarkup.match(/\ssrc=["']([^"']+)["']/i);
  const candidate = match?.[1]?.trim() || fallbackUrl;
  if (isSafeHttpUrl(candidate)) {
    return candidate;
  }
  return isSafeHttpUrl(fallbackUrl) ? fallbackUrl : 'about:blank';
}
