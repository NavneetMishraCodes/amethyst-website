import type { PlatformId } from '../data/releases';

export type DetectedPlatform = PlatformId | 'other';

/**
 * Detect the visitor's operating system from browser hints.
 * It only recommends a platform; it never starts a download.
 */
export function detectPlatform(input: {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
}): DetectedPlatform {
  const ua = input.userAgent || '';
  const plat = (input.platform || '').toLowerCase();
  const touch = input.maxTouchPoints ?? 0;

  if (/android/i.test(ua)) return 'android';
  if (/windows/i.test(ua) || plat.includes('win')) return 'windows';
  // ChromeOS user agents contain "Linux"; check it before Linux.
  if (/cros/i.test(ua)) return 'other';
  // iPadOS reports a Mac user agent but has more than one touch point.
  if (/macintosh|mac os x|iphone|ipad|ipod/i.test(ua) || plat.includes('mac')) return 'other';
  if (/linux|x11/i.test(ua) || plat.includes('linux')) return 'linux';
  // Fallback: a generic touch device is most likely a phone or tablet.
  if (touch > 1) return 'other';
  return 'other';
}
