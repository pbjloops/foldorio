/**
 * Foldorio Bilingual EN + DE Messaging
 * Auto-detects persisted locale / browser language and A4 vs US Letter page size.
 */

import type { PageSizeId } from '../core/types.ts';
import { DE_MESSAGES } from './de.ts';
import { EN_MESSAGES } from './en.ts';
import type { I18nDictionary, I18nKey, I18nLocale } from './types.ts';

export * from './types.ts';
export { DE_MESSAGES, EN_MESSAGES };

const LOCALE_STORAGE_KEY = 'foldorio.locale';

export function getMessages(locale: I18nLocale): I18nDictionary {
  return locale === 'de' ? DE_MESSAGES : EN_MESSAGES;
}

export function t(locale: I18nLocale, key: I18nKey): string {
  return getMessages(locale)[key] ?? key;
}

export function detectDefaultLocale(): I18nLocale {
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (stored === 'de' || stored === 'en') {
        return stored;
      }
    }
  } catch {
    // Ignore storage access errors in restricted/private environments.
  }

  try {
    if (typeof navigator !== 'undefined') {
      const candidates: string[] = [];
      if (Array.isArray(navigator.languages)) {
        for (const entry of navigator.languages) {
          if (typeof entry === 'string' && entry.trim().length > 0) {
            candidates.push(entry);
          }
        }
      }
      if (typeof navigator.language === 'string' && navigator.language.trim().length > 0) {
        candidates.push(navigator.language);
      }

      for (const candidate of candidates) {
        const primary = candidate.trim().toLowerCase().split(/[-_]/)[0];
        if (primary === 'de') {
          return 'de';
        }
        if (primary === 'en') {
          return 'en';
        }
      }
    }
  } catch {
    // Ignore navigator access errors in non-browser environments.
  }

  return 'en';
}

export function detectDefaultPageSize(locale: I18nLocale = 'en'): PageSizeId {
  if (locale === 'de') {
    return 'A4';
  }

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
      const lang = navigator.language.toLowerCase();
      if (lang === 'en-us' || lang === 'en-ca' || lang.startsWith('en-us-') || lang.startsWith('en-ca-')) {
        return 'LETTER';
      }
    }
  } catch {
    // Fallback to A4 in non-browser environments.
  }

  return 'A4';
}
