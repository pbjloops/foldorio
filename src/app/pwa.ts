/**
 * Platform-Aware Offline PWA Controller:
 * - Detects standalone mode, Chromium beforeinstallprompt, iOS/iPadOS Safari,
 *   and in-app webviews (WhatsApp / Instagram / Reddit / Facebook / TikTok / etc.)
 * - Registers /sw.js in production, tracks offline-ready status, and surfaces
 *   non-blocking update notifications when a new Service Worker is waiting.
 */

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: readonly string[];
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed'; readonly platform: string }>;
  prompt(): Promise<void>;
}

export type PwaInstallMode = 'standalone' | 'chromium-prompt' | 'ios-safari' | 'in-app' | 'none';

export interface PwaPlatformInfo {
  readonly isStandalone: boolean;
  readonly isIos: boolean;
  readonly isIosSafari: boolean;
  readonly isInAppBrowser: boolean;
  readonly inAppName: string | null;
  readonly preferredExternalBrowser: 'Safari' | 'Chrome';
}

export interface PwaStatusSnapshot {
  readonly mode: PwaInstallMode;
  readonly platform: PwaPlatformInfo;
  readonly dismissed: boolean;
  readonly updateAvailable: boolean;
  readonly offlineReady: boolean;
  readonly online: boolean;
}

const INSTALL_DISMISSED_KEY = 'foldorio:v1:installHelperDismissed';

const IN_APP_PATTERNS: readonly { readonly name: string; readonly re: RegExp }[] = [
  { name: 'WhatsApp', re: /WhatsApp/i },
  { name: 'Instagram', re: /Instagram/i },
  { name: 'Reddit', re: /Reddit/i },
  { name: 'Facebook', re: /FBAN|FBAV|FB_IAB/i },
  { name: 'TikTok', re: /BytedanceWebview|Musical_ly|TikTok/i },
  { name: 'Snapchat', re: /Snapchat/i },
  { name: 'LinkedIn', re: /LinkedInApp/i },
  { name: 'Line', re: /Line\//i },
];

export function detectPwaPlatform(options?: {
  readonly userAgent?: string;
  readonly maxTouchPoints?: number;
  readonly isStandalone?: boolean;
}): PwaPlatformInfo {
  const ua =
    options?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');
  const maxTouchPoints =
    options?.maxTouchPoints ??
    (typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0);

  let isStandalone = options?.isStandalone;
  if (isStandalone === undefined) {
    const mediaStandalone =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)').matches
        : false;
    const iosStandalone =
      typeof navigator !== 'undefined' &&
      (navigator as Navigator & { readonly standalone?: boolean }).standalone === true;
    isStandalone = mediaStandalone || iosStandalone;
  }

  let inAppName: string | null = null;
  for (const entry of IN_APP_PATTERNS) {
    if (entry.re.test(ua)) {
      inAppName = entry.name;
      break;
    }
  }
  const isInAppBrowser = inAppName !== null;

  const isIosDevice =
    /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1);
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);
  const isSafariEngine = /Safari/i.test(ua) && !/Chrome|Chromium|Android/i.test(ua);
  const isIosSafari = isIosDevice && isSafariEngine && !isOtherIosBrowser && !isInAppBrowser;

  return {
    isStandalone,
    isIos: isIosDevice,
    isIosSafari,
    isInAppBrowser,
    inAppName,
    preferredExternalBrowser: isIosDevice ? 'Safari' : 'Chrome',
  };
}

export function resolvePwaInstallMode(
  platform: PwaPlatformInfo,
  hasDeferredPrompt: boolean,
): PwaInstallMode {
  if (platform.isStandalone) {
    return 'standalone';
  }
  if (platform.isInAppBrowser) {
    return 'in-app';
  }
  if (hasDeferredPrompt) {
    return 'chromium-prompt';
  }
  if (platform.isIosSafari) {
    return 'ios-safari';
  }
  return 'none';
}

export interface PwaController {
  getStatus(): PwaStatusSnapshot;
  subscribe(listener: (status: PwaStatusSnapshot) => void): () => void;
  promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'>;
  dismissInstallHelper(): void;
  applyServiceWorkerUpdate(): void;
  dismissUpdateNotification(): void;
}

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(INSTALL_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  try {
    window.localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export function createPwaController(options?: { readonly isDevServer?: boolean }): PwaController {
  const isDevServer = options?.isDevServer === true;
  let platform = detectPwaPlatform();
  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  let dismissed = readDismissed();
  let waitingWorker: ServiceWorker | null = null;
  let updateDismissed = false;
  let offlineReady =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    Boolean(navigator.serviceWorker.controller);
  let online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  let reloadingForUpdate = false;

  const listeners = new Set<(status: PwaStatusSnapshot) => void>();

  function getStatus(): PwaStatusSnapshot {
    return {
      mode: resolvePwaInstallMode(platform, deferredPrompt !== null),
      platform,
      dismissed,
      updateAvailable: waitingWorker !== null && !updateDismissed,
      offlineReady,
      online,
    };
  }

  function emit(): void {
    const snap = getStatus();
    for (const listener of listeners) {
      listener(snap);
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event as BeforeInstallPromptEvent;
      emit();
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      platform = detectPwaPlatform({ isStandalone: true });
      emit();
    });

    window.addEventListener('online', () => {
      online = true;
      emit();
    });

    window.addEventListener('offline', () => {
      online = false;
      emit();
    });

    if (typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(display-mode: standalone)');
      const onDisplayModeChange = (): void => {
        platform = detectPwaPlatform();
        emit();
      };
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onDisplayModeChange);
      }
    }
  }

  // Register Service Worker in production / preview builds only (never blocks Vite HMR)
  if (
    !isDevServer &&
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof window !== 'undefined' &&
    (window.location.protocol === 'https:' || window.location.protocol === 'http:')
  ) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      offlineReady = true;
      if (reloadingForUpdate) {
        reloadingForUpdate = false;
        window.location.reload();
        return;
      }
      emit();
    });

    const trackRegistration = (reg: ServiceWorkerRegistration): void => {
      if (reg.active && navigator.serviceWorker.controller) {
        offlineReady = true;
      }
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingWorker = reg.waiting;
        updateDismissed = false;
      }
      emit();

      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              // New version waiting to activate -> show non-blocking update toast
              waitingWorker = reg.waiting ?? installing;
              updateDismissed = false;
              emit();
            } else {
              // First-time precache complete -> app is now offline-ready
              offlineReady = true;
              emit();
            }
          }
        });
      });
    };

    let swRegistration: ServiceWorkerRegistration | null = null;
    let lastUpdateCheckMs = 0;
    const checkForSwUpdate = (): void => {
      if (!swRegistration || navigator.onLine === false) return;
      const now = Date.now();
      if (now - lastUpdateCheckMs < 60_000) return;
      lastUpdateCheckMs = now;
      swRegistration.update().catch(() => {
        // Ignore transient offline/network errors during background update check
      });
    };

    const registerSw = (): void => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((reg) => {
          swRegistration = reg;
          lastUpdateCheckMs = Date.now();
          trackRegistration(reg);
        })
        .catch(() => {
          // Ignore SW registration errors in restricted webviews
        });
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForSwUpdate();
      }
    });

    window.addEventListener('online', () => {
      checkForSwUpdate();
    });

    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }
  }

  return {
    getStatus,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async promptInstall() {
      if (!deferredPrompt) {
        return 'unavailable';
      }
      const promptEvent = deferredPrompt;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        deferredPrompt = null;
        emit();
        return choice.outcome;
      } catch {
        deferredPrompt = null;
        emit();
        return 'unavailable';
      }
    },
    dismissInstallHelper() {
      dismissed = true;
      writeDismissed();
      emit();
    },
    applyServiceWorkerUpdate() {
      if (!waitingWorker) return;
      reloadingForUpdate = true;
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    },
    dismissUpdateNotification() {
      updateDismissed = true;
      emit();
    },
  };
}
