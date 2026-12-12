import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { detectPwaPlatform, resolvePwaInstallMode } from '../../src/app/pwa.ts';

describe('app/pwa platform detection & install helper routing', () => {
  it('auto-hides install helper when already running in standalone mode', () => {
    const platform = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      isStandalone: true,
    });
    expect(platform.isStandalone).toBe(true);
    expect(resolvePwaInstallMode(platform, true)).toBe('standalone');
    expect(resolvePwaInstallMode(platform, false)).toBe('standalone');
  });

  it('detects Android/Desktop Chromium beforeinstallprompt for 1-tap install', () => {
    const platform = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
      isStandalone: false,
    });
    expect(platform.isIosSafari).toBe(false);
    expect(platform.isInAppBrowser).toBe(false);
    expect(resolvePwaInstallMode(platform, true)).toBe('chromium-prompt');
    expect(resolvePwaInstallMode(platform, false)).toBe('none');
  });

  it('detects iOS and iPadOS Safari for the compact 2-step visual guide', () => {
    const iphoneSafari = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      maxTouchPoints: 5,
      isStandalone: false,
    });
    expect(iphoneSafari.isIosSafari).toBe(true);
    expect(resolvePwaInstallMode(iphoneSafari, false)).toBe('ios-safari');

    const ipadDesktopUaSafari = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
      maxTouchPoints: 5,
      isStandalone: false,
    });
    expect(ipadDesktopUaSafari.isIosSafari).toBe(true);
    expect(resolvePwaInstallMode(ipadDesktopUaSafari, false)).toBe('ios-safari');

    const macDesktopSafari = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
      maxTouchPoints: 0,
      isStandalone: false,
    });
    expect(macDesktopSafari.isIosSafari).toBe(false);
    expect(resolvePwaInstallMode(macDesktopSafari, false)).toBe('none');
  });

  it('detects in-app browsers (WhatsApp, Instagram, Reddit) and recommends Safari or Chrome', () => {
    const whatsappIos = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/2.24.5',
      isStandalone: false,
    });
    expect(whatsappIos.isInAppBrowser).toBe(true);
    expect(whatsappIos.inAppName).toBe('WhatsApp');
    expect(whatsappIos.preferredExternalBrowser).toBe('Safari');
    expect(resolvePwaInstallMode(whatsappIos, false)).toBe('in-app');

    const instagramAndroid = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 Instagram 320.0.0.34.111',
      isStandalone: false,
    });
    expect(instagramAndroid.isInAppBrowser).toBe(true);
    expect(instagramAndroid.inAppName).toBe('Instagram');
    expect(instagramAndroid.preferredExternalBrowser).toBe('Chrome');
    expect(resolvePwaInstallMode(instagramAndroid, true)).toBe('in-app');

    const redditAndroid = detectPwaPlatform({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36 Reddit/Version 2024.20.0',
      isStandalone: false,
    });
    expect(redditAndroid.isInAppBrowser).toBe(true);
    expect(redditAndroid.inAppName).toBe('Reddit');
    expect(resolvePwaInstallMode(redditAndroid, false)).toBe('in-app');
  });
});

describe('Cloudflare Pages _headers & PWA Service Worker caching hygiene', () => {
  const rootDir = path.resolve(import.meta.dirname, '../..');

  it('keeps immutable caching strictly on content-hashed /assets/* and revalidates all unhashed files', () => {
    const raw = readFileSync(path.join(rootDir, 'public/_headers'), 'utf8');
    const blocks = new Map<string, string[]>();
    let currentPath: string | null = null;

    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      if (rawLine.startsWith(' ') || rawLine.startsWith('\t')) {
        if (currentPath) {
          blocks.get(currentPath)!.push(line);
        }
      } else {
        currentPath = line;
        if (!blocks.has(currentPath)) {
          blocks.set(currentPath, []);
        }
      }
    }

    // Broad default revalidates all unhashed static assets (HTML, manifest, icons, previews, PDFs)
    expect(blocks.get('/*')).toContain('Cache-Control: public, max-age=0, must-revalidate');
    expect(blocks.get('/*')).toContain('X-Frame-Options: DENY');
    expect(blocks.get('/*')).toContain('Cross-Origin-Opener-Policy: same-origin');
    expect(blocks.get('/*')?.some((h) => h.startsWith('Permissions-Policy:'))).toBe(true);
    expect(blocks.get('/*')?.some((h) => h.startsWith('Content-Security-Policy:'))).toBe(true);
    expect(blocks.get('/')).toContain('Link: <https://foldorio.pbjloops.org/>; rel="canonical"');
    expect(blocks.get('/404')).toContain('X-Robots-Tag: noindex, nofollow');

    // Service Worker script explicitly detaches & revalidates
    expect(blocks.get('/sw.js')).toContain('! Cache-Control');
    expect(blocks.get('/sw.js')).toContain('Cache-Control: public, max-age=0, must-revalidate');

    // Only /assets/* uses immutable 1-year caching and detaches prior Cache-Control to avoid duplicates
    expect(blocks.get('/assets/*')).toContain('! Cache-Control');
    expect(blocks.get('/assets/*')).toContain('Cache-Control: public, max-age=31536000, immutable');

    for (const [route, headers] of blocks.entries()) {
      const hasImmutable = headers.some((h) => /immutable/i.test(h));
      if (route === '/assets/*') {
        expect(hasImmutable).toBe(true);
      } else {
        expect(hasImmutable, `Unhashed route ${route} must not use immutable caching`).toBe(false);
      }
    }
  });

  it('reloads unhashed shell URLs on SW install, avoids Cloudflare /index.html redirects for Safari, skips /sw.js, and never touches user save storage', () => {
    const sw = readFileSync(path.join(rootDir, 'public/sw.js'), 'utf8');
    expect(sw).toContain("cache: 'reload'");
    expect(sw).toContain("url.pathname === '/sw.js'");
    expect(sw).toContain("k.startsWith('foldorio-offline-') && k !== CACHE_NAME");
    expect(sw).not.toMatch(/localStorage|indexedDB/i);
    // Cloudflare Pages 308-redirects /index.html -> /, which crashes Safari SW navigations
    const swCodeOnly = sw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(swCodeOnly).not.toMatch(/['"]\/index\.html['"]/);
    expect(swCodeOnly).toContain("match('/', { ignoreSearch: true, ignoreVary: true })");
    expect(swCodeOnly).toContain('response.redirected');
  });
});
