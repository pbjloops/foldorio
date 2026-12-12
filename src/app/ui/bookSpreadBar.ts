/**
 * Foldorio v2.0 Compact Single-Row Multi-Scene Switcher Bar (2–4 Linked Scenes).
 * Always stays a single compact row on Phone, Tablet, and Desktop (never wraps into 3 rows!).
 * Secondary actions (Duplicate, Reorder, Delete, Single Scene) live cleanly in a compact popover
 * on smaller screens while keeping all `data-testid` hooks unique and reachable.
 */

import { BOOK_MAX_SPREADS } from '../../core/book/index.ts';
import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface BookSpreadBarCallbacks {
  readonly onSelectSpread: (index: number) => void;
  readonly onAddSpread: () => void;
  readonly onDuplicateSpread: () => void;
  readonly onDeleteSpread: (index?: number) => void;
  readonly onMoveLeft: () => void;
  readonly onMoveRight: () => void;
  readonly onExitBook: () => void;
}

export interface BookSpreadBarComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
  closePopovers(): boolean;
}

export function createBookSpreadBar(callbacks: BookSpreadBarCallbacks): BookSpreadBarComponent {
  const root = el('div', 'f-book-spread-bar hidden', {
    role: 'region',
    'data-testid': 'book-spread-bar',
  });

  // Left: Horizontal scrollable Scene tabs
  const leftGroup = el('div', 'f-book-bar-left');
  const badge = el('span', 'f-book-bar-badge');
  const tabsWrap = el('div', 'f-book-spread-tabs', { role: 'tablist' });
  leftGroup.append(badge, tabsWrap);

  // Right: + Scene button + Compact Actions Menu (⋯)
  const actionsGroup = el('div', 'f-book-bar-actions');

  const btnAdd = el('button', 'f-btn f-btn-outline f-book-act-add', {
    type: 'button',
    'data-testid': 'btn-book-add-spread',
  });
  btnAdd.addEventListener('click', () => callbacks.onAddSpread());

  const menuWrap = el('div', 'f-book-more-wrap');
  const btnActionsMore = el('button', 'f-icon-btn f-book-icon-btn', {
    type: 'button',
    'data-testid': 'btn-book-actions-more',
    'aria-haspopup': 'menu',
    'aria-expanded': 'false',
  });
  btnActionsMore.innerHTML = ICONS.more;

  const actionsPopover = el('div', 'f-book-actions-popover hidden', {
    role: 'menu',
    'data-testid': 'book-actions-menu',
  });

  let menuOpen = false;
  const setMenuOpen = (open: boolean): void => {
    menuOpen = open;
    actionsPopover.classList.toggle('hidden', !open);
    btnActionsMore.setAttribute('aria-expanded', String(open));
    btnActionsMore.classList.toggle('is-active', open);
  };

  btnActionsMore.addEventListener('click', (e) => {
    e.stopPropagation();
    setMenuOpen(!menuOpen);
  });

  document.addEventListener('click', (e) => {
    const target = e.target as Node | null;
    if (menuOpen && target && !menuWrap.contains(target)) {
      setMenuOpen(false);
    }
  });

  const btnDuplicate = el('button', 'f-btn f-btn-ghost f-book-menu-item', {
    type: 'button',
    'data-testid': 'btn-book-duplicate-spread',
  });
  btnDuplicate.addEventListener('click', () => {
    setMenuOpen(false);
    callbacks.onDuplicateSpread();
  });

  const btnMoveLeft = el('button', 'f-btn f-btn-ghost f-book-menu-item', {
    type: 'button',
    'data-testid': 'btn-book-move-left',
  });
  btnMoveLeft.addEventListener('click', () => {
    setMenuOpen(false);
    callbacks.onMoveLeft();
  });

  const btnMoveRight = el('button', 'f-btn f-btn-ghost f-book-menu-item', {
    type: 'button',
    'data-testid': 'btn-book-move-right',
  });
  btnMoveRight.addEventListener('click', () => {
    setMenuOpen(false);
    callbacks.onMoveRight();
  });

  const btnDelete = el('button', 'f-btn f-btn-ghost f-book-menu-item f-sel-danger', {
    type: 'button',
    'data-testid': 'btn-book-delete-spread',
  });
  btnDelete.addEventListener('click', () => {
    setMenuOpen(false);
    callbacks.onDeleteSpread();
  });

  const btnExit = el('button', 'f-btn f-btn-ghost f-book-menu-item f-book-exit-btn', {
    type: 'button',
    'data-testid': 'btn-exit-book',
  });
  btnExit.addEventListener('click', () => {
    setMenuOpen(false);
    callbacks.onExitBook();
  });

  actionsPopover.append(btnDuplicate, btnMoveLeft, btnMoveRight, btnDelete, btnExit);
  menuWrap.append(btnActionsMore, actionsPopover);
  actionsGroup.append(btnAdd, menuWrap);
  root.append(leftGroup, actionsGroup);

  function closePopovers(): boolean {
    if (!menuOpen) return false;
    setMenuOpen(false);
    return true;
  }

  function update(state: StudioAppState): void {
    const book = state.book;
    if (!book) {
      root.classList.add('hidden');
      setMenuOpen(false);
      return;
    }

    root.classList.remove('hidden');
    const loc = state.locale;
    const count = book.spreads.length;
    const activeIdx = Math.max(0, Math.min(count - 1, state.activeSpreadIndex));

    root.setAttribute('aria-label', t(loc, 'bookModeBadge'));
    badge.innerHTML = `${ICONS.book}<span class="f-book-badge-text">${t(loc, 'bookModeBadge')}</span>`;

    // Rebuild scene pill tabs (each active tab offers a 1-tap × delete down to 1 single scene)
    tabsWrap.innerHTML = '';
    book.spreads.forEach((spread, idx) => {
      const isActive = idx === activeIdx;
      const pillWrap = el('div', 'f-book-spread-pill-wrap');
      pillWrap.classList.toggle('is-active', isActive);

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

      pillWrap.append(tabBtn);

      if (count >= 2 && isActive) {
        const removeBtn = el('button', 'f-spread-remove', {
          type: 'button',
          title: t(loc, 'bookDeleteSpread'),
          'aria-label': `${t(loc, 'bookDeleteSpread')}: ${shortTitle}`,
          'data-testid': `btn-book-remove-tab-${idx}`,
        });
        removeBtn.innerHTML = ICONS.close;
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          callbacks.onDeleteSpread(idx);
        });
        pillWrap.append(removeBtn);
      }

      tabsWrap.append(pillWrap);
    });

    const atMax = count >= BOOK_MAX_SPREADS;
    const canDelete = count >= 2;

    btnAdd.disabled = atMax;
    btnAdd.innerHTML = `<span class="f-book-add-label">${t(loc, 'bookAddSpread')}</span>`;
    btnAdd.title = atMax ? t(loc, 'bookMaxSpreadsHint') : t(loc, 'bookAddSpread');
    btnAdd.setAttribute('aria-label', btnAdd.title);

    const actionsLabel = t(loc, 'sceneSetActionsLabel');
    btnActionsMore.title = actionsLabel;
    btnActionsMore.setAttribute('aria-label', actionsLabel);
    actionsPopover.setAttribute('aria-label', actionsLabel);

    btnDuplicate.disabled = atMax;
    btnDuplicate.innerHTML = `${ICONS.copy}<span>${t(loc, 'bookDuplicateSpread')}</span>`;
    btnDuplicate.title = atMax ? t(loc, 'bookMaxSpreadsHint') : t(loc, 'bookDuplicateSpread');

    btnMoveLeft.disabled = activeIdx <= 0;
    btnMoveLeft.innerHTML = `${ICONS.arrowLeft}<span>${t(loc, 'bookMoveSpreadLeft')}</span>`;

    btnMoveRight.disabled = activeIdx >= count - 1;
    btnMoveRight.innerHTML = `${ICONS.arrowRight}<span>${t(loc, 'bookMoveSpreadRight')}</span>`;

    btnDelete.disabled = !canDelete;
    btnDelete.innerHTML = `${ICONS.trash}<span>${t(loc, 'bookDeleteSpread')}</span>`;

    btnExit.innerHTML = `${ICONS.close}<span>${t(loc, 'bookExitToSingle')}</span>`;
  }

  return { root, update, closePopovers };
}
