/**
 * The modal mechanics behind {@link Sheet}: which layer is on top, where Tab goes next, and who
 * holds the scroll lock.
 *
 * This lives outside the component, and outside React, because a focus trap is easy to write and
 * easy to get subtly wrong — and every way it goes wrong is a *decision* rather than a rendering:
 * Tab escaping off the last control, Shift+Tab escaping off the first, the inner of two open layers
 * releasing the outer's scroll lock, Escape closing both layers at once. Kept here, all four are
 * plain functions with specs under `for_focusTrap/`.
 *
 * ⚠ WHY NOT `inert`. Marking the background `inert` is the modern answer and is supported
 * everywhere Varde runs (Chrome 102, Safari 15.5, Firefox 112 — well below the wall tablet's
 * floor). It was not taken, for one structural reason: `inert` has to go on the *ancestors* of the
 * open dialog, and a `Sheet` renders inline, inside the very page it is covering. Using it would
 * mean portalling all thirteen sheets to `document.body` first — and `document.body` is already
 * where PrimeReact puts a `Dialog`'s panel and a `Select`'s overlay, so the app would then have to
 * decide, per layer, which of several body children is inert and which is not. A trap scoped to the
 * panel needs no DOM move and no such reasoning. `aria-modal='true'` on the panel already makes the
 * modality claim to assistive technology, and the scrim already takes the pointer.
 */

/**
 * Everything the browser stops on when Tab is pressed.
 *
 * `[tabindex]` is included and then filtered by value, because a positive tabindex is tabbable and
 * `-1` is focusable-but-not-tabbable — the panel itself is the second kind, which is why it never
 * appears in its own trap.
 */
const focusableSelector = [
    'a[href]',
    'area[href]',
    'button',
    'input:not([type="hidden"])',
    'select',
    'textarea',
    'iframe',
    'audio[controls]',
    'video[controls]',
    '[contenteditable=""]',
    '[contenteditable="true"]',
    '[tabindex]',
].join(',');

/*
 * `checkVisibility` answers "has this been display:none-d away", which is the only visibility
 * question worth asking here and the only one the spec suite can answer: jsdom has no layout
 * engine, so `offsetParent` is always null and `getClientRects()` is always empty, and a trap
 * filtered on either would come out empty in every spec while working fine in a browser.
 */
const isDisplayed = (element: HTMLElement): boolean => {
    const check: unknown = element.checkVisibility;
    return typeof check === 'function' ? element.checkVisibility() : true;
};

const isTabbable = (element: HTMLElement): boolean => {
    if (element.tabIndex < 0) return false;
    if ((element as Partial<HTMLButtonElement>).disabled === true) return false;
    if (element.closest('[inert]') !== null) return false;
    if (element.getAttribute('aria-hidden') === 'true') return false;
    return isDisplayed(element);
};

/** Everything inside `container` that Tab will stop on, in document order. */
export const focusablesWithin = (container: HTMLElement): readonly HTMLElement[] =>
    Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter(isTabbable);

/** Where focus is standing, relative to an open layer's panel. */
export type FocusOrigin = 'inside' | 'nowhere' | 'elsewhere';

/**
 * Reads where focus is, relative to `panel`.
 *
 * The three answers are not decoration — they are three different things to do. `'inside'` is the
 * ordinary case and gets the wrap-around. `'nowhere'` means the document has focus and nothing in
 * it does, so Tab would start from the top of the page: pull it in. `'elsewhere'` means some other
 * element has focus, and the only things that can be in that position while a sheet is up are the
 * overlays PrimeReact renders at `document.body` — a `Select`'s list, a date picker's calendar.
 * Those belong to the sheet even though they are not inside it, and dragging focus back out of one
 * would make the control unusable, so `'elsewhere'` is deliberately left alone.
 */
export const focusOrigin = (panel: HTMLElement, active: Element | null): FocusOrigin => {
    if (active === null || active === document.body || active === document.documentElement) {
        return 'nowhere';
    }
    return panel === active || panel.contains(active) ? 'inside' : 'elsewhere';
};

/**
 * Which focusable Tab should land on, or `undefined` to let the browser move on its own.
 *
 * Only the two ends of the ring are answered, so the trap intercepts two keystrokes out of however
 * many a sheet holds and the browser keeps its own notion of tab order for the rest.
 *
 * @param count How many focusables the panel holds.
 * @param activeIndex Where focus is in that list, or `-1` when it is not on one of them.
 * @param backwards Whether Shift was held.
 */
export const wrapIndex = (
    count: number,
    activeIndex: number,
    backwards: boolean
): number | undefined => {
    if (count <= 0) return undefined;
    if (activeIndex < 0) return backwards ? count - 1 : 0;
    if (backwards) return activeIndex === 0 ? count - 1 : undefined;
    return activeIndex === count - 1 ? 0 : undefined;
};

/**
 * The open layers, outermost first.
 *
 * A stack rather than a flag on each sheet, because everything that goes wrong with two layers open
 * goes wrong through one of them acting when it is not the one the user is looking at.
 */
const openPanels: HTMLElement[] = [];

/** What the body's `overflow` was before the first layer locked it. */
let overflowBeforeLock = '';

/** The panel of the layer currently on top, or `undefined` when nothing is open. */
export const topmostPanel = (): HTMLElement | undefined => openPanels[openPanels.length - 1];

/** Whether `panel` is the layer on top — the only one allowed to answer a key. */
export const isTopmostPanel = (panel: HTMLElement): boolean => topmostPanel() === panel;

/** How many layers are open. */
export const openPanelCount = (): number => openPanels.length;

/**
 * Registers a newly opened layer and, if it is the first, locks the page behind it.
 *
 * The lock is owned by the stack rather than by each sheet, because the sheet that saves the
 * previous `overflow` is not necessarily the sheet that restores it: two sheets closing in the
 * order they opened would leave the page permanently unscrollable.
 */
export const pushPanel = (panel: HTMLElement): void => {
    if (openPanels.includes(panel)) return;
    if (openPanels.length === 0) {
        overflowBeforeLock = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
    }
    openPanels.push(panel);
};

/** Unregisters a closing layer and, if it was the last, gives the page back its scroll. */
export const popPanel = (panel: HTMLElement): void => {
    const at = openPanels.indexOf(panel);
    if (at < 0) return;
    openPanels.splice(at, 1);
    if (openPanels.length === 0) document.body.style.overflow = overflowBeforeLock;
};

/**
 * Whether the control a sheet was opened from is still there to give focus back to.
 *
 * A list can re-render underneath an open sheet, and the row whose button opened it may be gone by
 * the time it closes. Focusing a detached element silently does nothing and leaves focus on
 * `<body>`, which is the defect this whole module exists to remove, so the caller has to be able to
 * tell the difference.
 */
export const canRestoreFocus = (opener: Element | undefined): opener is HTMLElement =>
    opener instanceof HTMLElement && opener.isConnected && isTabbable(opener);
