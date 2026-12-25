import { describe, expect, it } from 'vitest';
import { detectPlatform } from '../src/lib/os';

describe('detectPlatform', () => {
  it('detects Android', () => {
    expect(
      detectPlatform({
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
        maxTouchPoints: 5,
      }),
    ).toBe('android');
  });

  it('detects Windows', () => {
    expect(
      detectPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36' }),
    ).toBe('windows');
  });

  it('detects Linux', () => {
    expect(
      detectPlatform({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36' }),
    ).toBe('linux');
  });

  it('treats macOS, iOS, iPadOS and ChromeOS as other', () => {
    expect(detectPlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Chrome/120' })).toBe('other');
    expect(detectPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' })).toBe('other');
    expect(detectPlatform({ userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) Chrome/120' })).toBe('other');
  });

  it('returns other for unknown user agents', () => {
    expect(detectPlatform({ userAgent: 'curl/8.0' })).toBe('other');
    expect(detectPlatform({ userAgent: '' })).toBe('other');
  });
});
