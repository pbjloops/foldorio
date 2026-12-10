/**
 * Multi-Spread Pop-Up Book Switcher Bar (2–4 Linked Spreads).
 * Docked neatly above the 3D stage whenever Book Mode is active.
 * Touch-friendly (>= 44x44 px targets), fits cleanly on 1024x768 iPad without clipping.
 */

import { BOOK_MAX_SPREADS, BOOK_MIN_SPREADS } from '../../core/book/index.ts';
import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface BookSpreadBarCallbacks {
  readonly onSelectSpread: (index: number) => void;
  readonly onAddSpread: () => void;
  readonly onDuplicateSpread: () => void;
  readonly onDeleteSpread: () => void;
  readonly onMoveLeft: () => void;
  readonly onMoveRight: () => void;
  readonly onExitBook: () => void;
}

export interface BookSpreadBarComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
}

export function createBookSpreadBar(callbacks: BookSpreadBarCallbacks): BookSpreadBarComponent {
  const root = el('div', 'f-book-spread-bar hidden', {
    role: 'region',
    'data-testid': 'book-spread-bar',
  });

  // Left: Book Mode badge + Spread pill tabs
  const leftGroup = el('div', 'f-book-bar-left');
  const badge = el('span', 'f-book-bar-badge');
  const tabsWrap = el('div', 'f-book-spread-tabs', { role: 'tablist' });
  leftGroup.append(badge, tabsWrap);

  // Right: Spread actions + Single Spread exit
  const actionsGroup = el('div', 'f-book-bar-actions');

  const btnAdd = el('button', 'f-btn f-btn-outline f-book-act-add', {
    type: 'button',
    'data-testid': 'btn-book-add-spread',
  });
  btnAdd.addEventListener('click', () => callbacks.onAddSpread());

  const reorderGroup = el('div', 'f-btn-group');
  const btnDuplicate = el('button', 'f-icon-btn f-book-icon-btn', {
    type: 'button',
    'data-testid': 'btn-book-duplicate-spread',
  });
  btnDuplicate.innerHTML = ICONS.copy;
  btnDuplicate.addEventListener('click', () => callbacks.onDuplicateSpread());

  const btnMoveLeft = el('button', 'f-icon-btn f-book-icon-btn', {
    type: 'button',
    'data-testid': 'btn-book-move-left',
  });
  btnMoveLeft.innerHTML = ICONS.arrowLeft;
  btnMoveLeft.addEventListener('click', () => callbacks.onMoveLeft());

  const btnMoveRight = el('button', 'f-icon-btn f-book-icon-btn', {
    type: 'button',
    'data-testid': 'btn-book-move-right',
  });
  btnMoveRight.innerHTML = ICONS.arrowRight;
  btnMoveRight.addEventListener('click', () => callbacks.onMoveRight());

  const btnDelete = el('button', 'f-icon-btn f-book-icon-btn f-sel-danger', {
    type: 'button',
    'data-testid': 'btn-book-delete-spread',
  });
  btnDelete.innerHTML = ICONS.trash;
  btnDelete.addEventListener('click', () => callbacks.onDeleteSpread());

  reorderGroup.append(btnDuplicate, btnMoveLeft, btnMoveRight, btnDelete);

  const btnExit = el('button', 'f-btn f-btn-ghost f-book-exit-btn', {
    type: 'button',
    'data-testid': 'btn-exit-book',
  });
  btnExit.addEventListener('click', () => callbacks.onExitBook());

  actionsGroup.append(btnAdd, reorderGroup, btnExit);
  root.append(leftGroup, actionsGroup);

  function update(state: StudioAppState): void {
    const book = state.book;
    if (!book) {
      root.classList.add('hidden');
      return;
    }

    root.classList.remove('hidden');
    const loc = state.locale;
    const count = book.spreads.length;
    const activeIdx = Math.max(0, Math.min(count - 1, state.activeSpreadIndex));

    root.setAttribute('aria-label', t(loc, 'bookModeBadge'));
    badge.innerHTML = `${ICONS.book}<span class="f-book-badge-text">${t(loc, 'bookModeBadge')}</span>`;

    // Rebuild spread pill tabs (max 4 spreads, super fast)
    tabsWrap.innerHTML = '';
    book.spreads.forEach((spread, idx) => {
      const isActive = idx === activeIdx;
      const tabBtn = el('button', 'f-book-spread-tab', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(isActive),
        'data-testid': `book-spread-tab-${idx}`,
      });
      tabBtn.classList.toggle('is-active', isActive);

      const rawTitle = loc === 'de' && spread.titleDe ? spread.titleDe : spread.title;
      const fallbackLabel = t(loc, 'bookSpreadLabel').replace('{current}', String(idx + 1));
      const shortTitle = rawTitle.trim().length > 0 ? rawTitle : fallbackLabel;
      const ariaTitle = t(loc, 'bookSpreadOf')
        .replace('{current}', String(idx + 1))
        .replace('{total}', String(count));

      tabBtn.title = `${ariaTitle}: ${shortTitle}`;
      tabBtn.setAttribute('aria-label', `${ariaTitle} — ${shortTitle}`);

      const numSpan = el('span', 'f-spread-num');
      numSpan.textContent = String(idx + 1);
      const nameSpan = el('span', 'f-spread-name');
      nameSpan.textContent = shortTitle;
      tabBtn.append(numSpan, nameSpan);

      tabBtn.addEventListener('click', () => {
        if (idx !== activeIdx) {
          callbacks.onSelectSpread(idx);
        }
      });
      tabsWrap.append(tabBtn);
    });

    const atMax = count >= BOOK_MAX_SPREADS;
    const atMin = count <= BOOK_MIN_SPREADS;

    btnAdd.disabled = atMax;
    btnAdd.innerHTML = `<span class="f-book-add-label">${t(loc, 'bookAddSpread')}</span>`;
    btnAdd.title = atMax ? t(loc, 'bookMaxSpreadsHint') : t(loc, 'bookAddSpread');
    btnAdd.setAttribute('aria-label', btnAdd.title);

    btnDuplicate.disabled = atMax;
    btnDuplicate.title = atMax ? t(loc, 'bookMaxSpreadsHint') : t(loc, 'bookDuplicateSpread');
    btnDuplicate.setAttribute('aria-label', t(loc, 'bookDuplicateSpread'));

    btnMoveLeft.disabled = activeIdx <= 0;
    btnMoveLeft.title = t(loc, 'bookMoveSpreadLeft');
    btnMoveLeft.setAttribute('aria-label', t(loc, 'bookMoveSpreadLeft'));

    btnMoveRight.disabled = activeIdx >= count - 1;
    btnMoveRight.title = t(loc, 'bookMoveSpreadRight');
    btnMoveRight.setAttribute('aria-label', t(loc, 'bookMoveSpreadRight'));

    btnDelete.disabled = atMin;
    btnDelete.title = t(loc, 'bookDeleteSpread');
    btnDelete.setAttribute('aria-label', t(loc, 'bookDeleteSpread'));

    btnExit.textContent = t(loc, 'bookExitToSingle');
    btnExit.title = t(loc, 'bookExitToSingle');
  }

  return { root, update };
}
