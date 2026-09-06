/*
 * ─────────────────────────────────────────────────────────────────────────────
 * Varde PrimeReact pass-through (pt) preset.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Varde retains PrimeReact only for direct component islands, currently
 * `Components/NumberInput.tsx`. Those islands render with `unstyled: true`; no
 * PrimeReact theme stylesheet is ever imported — a baked theme hard-codes
 * colours that no CSS variable can override. Components 4 does not consume this
 * preset: it owns renderer-independent structure and reads Varde's mapped
 * `--cratis-*` variables instead.
 *
 * ── HOW TO TARGET THINGS UNDER `unstyled` ────────────────────────────────────
 * PrimeReact emits NO `p-*` classes in unstyled mode. It marks:
 *   • structure with `data-pc-section` / `data-pc-name`
 *   • state     with `data-p-*`  (e.g. `data-p-highlight="true"`, `data-p-today`,
 *                                 `data-p-disabled`)
 * So:
 *   • state    → attribute variants:  `data-[p-highlight=true]:bg-home-primary-50`
 *   • variant  → a FUNCTIONAL pt slot: `root: (options) => ({ className })`,
 *                because a variant a component takes as a *prop* (button
 *                severity, outlined, text) is not exposed as an attribute.
 *   • `.p-highlight`, `.p-button-text`, `.p-datatable` … match NOTHING. Never
 *     write them, in this file or in a stylesheet.
 *
 * ── THE RIPPLE ───────────────────────────────────────────────────────────────
 * `ripple: true` stays on in the PrimeReact provider, but under
 * `unstyled` the ink <span> loses both its `position: absolute` and its
 * animation CSS. What is left is a static in-flow block that inflates whatever
 * contains it — a 40 px button becomes ~120 px tall — and paints a permanent
 * rectangle if it is given any background. It is neutralised below. Tactile
 * press feedback is supplied deterministically instead, by `active:scale-[0.97]`
 * on the button root, which does not depend on PrimeReact internals.
 *
 * ── SIZING ───────────────────────────────────────────────────────────────────
 * Every interactive slot is at least `min-h-tap` (44 px). Anything a child taps
 * is `min-h-tap-child` (64 px), but that is our own components' job — the
 * widgets covered here are overwhelmingly parent/admin surfaces (chore
 * definition form, member admin, payout queue), so `tap` is the floor and
 * `tap-child` is opt-in per instance.
 */

// ── Shared fragments ─────────────────────────────────────────────────────────

/** Chrome shared by every text-ish input PrimeReact renders for us. */
const inputBase = [
    'w-full min-h-tap px-4 py-2.5',
    'rounded-home-md border border-home-border-default',
    'bg-home-surface text-home-text-primary text-home-body',
    'placeholder:text-home-text-tertiary',
    'shadow-home-xs transition-[border-color,box-shadow] duration-[var(--home-duration-fast)]',
    'disabled:opacity-55 disabled:cursor-not-allowed disabled:bg-home-subtle',
    'home-focus-ring',
].join(' ');

/** Selected / highlighted rows and options: soft primary fill, legible primary ink. */
const highlight = [
    'data-[p-highlight=true]:bg-home-primary-50',
    'data-[p-highlight=true]:text-home-primary-700',
    'data-[p-highlight=true]:font-semibold',
].join(' ');

/** Hover treatment for list-ish items. */
const itemHover = 'hover:bg-home-subtle';

/** A tappable list option (dropdown item, paginator page, menu action). */
const listItem = [
    'flex items-center gap-3 min-h-tap px-4 py-3 cursor-pointer select-none',
    'text-home-body text-home-text-primary rounded-home-sm',
    'transition-colors duration-[var(--home-duration-fast)]',
    itemHover,
    highlight,
    'data-[p-disabled=true]:opacity-45 data-[p-disabled=true]:cursor-not-allowed',
].join(' ');

/** Overlay panel chrome (dropdown panel, calendar panel). */
const overlayPanel = [
    'mt-2 p-2 rounded-home-lg overflow-hidden',
    'bg-home-surface border border-home-border-default shadow-home-lg',
].join(' ');

// ── Button ───────────────────────────────────────────────────────────────────
//
// Severity/variant is a prop, not an attribute, so the root slot has to be a
// function. The variant class sets are mutually exclusive (no overlapping
// utilities), so nothing here relies on tailwind-merge to resolve conflicts.

/** The props PrimeReact's Button exposes that we branch on. */
interface ButtonPtProps {
    text?: boolean;
    outlined?: boolean;
    rounded?: boolean;
    severity?: string;
}

const buttonBase = [
    'relative inline-flex items-center justify-center gap-2.5 select-none',
    'min-h-tap px-5 py-2.5 rounded-home-lg border-2',
    'text-home-body font-semibold whitespace-nowrap',
    'cursor-pointer transition-[background-color,border-color,box-shadow,transform]',
    'duration-[var(--home-duration-fast)] active:scale-[0.97]',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
    'home-focus-ring',
].join(' ');

const buttonVariant = (props: ButtonPtProps): string => {
    if (props.text) {
        return 'bg-transparent border-transparent text-home-primary-700 hover:bg-home-primary-50';
    }
    if (props.outlined) {
        return 'bg-transparent border-home-border-default text-home-text-primary hover:bg-home-subtle';
    }
    switch (props.severity) {
        case 'danger':
            return 'bg-home-overdue-fill border-home-overdue-fill text-home-text-inverse hover:brightness-110';
        case 'success':
            return 'bg-home-done-fill border-home-done-fill text-home-text-inverse hover:brightness-110';
        case 'warning':
            return 'bg-home-coin-fill border-home-coin-fill text-home-coin-on hover:brightness-105';
        case 'secondary':
            return 'bg-home-subtle border-home-border-default text-home-text-primary hover:bg-home-muted';
        default:
            return 'bg-home-primary-500 border-home-primary-500 text-home-primary-on hover:bg-home-primary-600 shadow-home-sm';
    }
};

// ── The preset ───────────────────────────────────────────────────────────────

export const homePtPreset = {
    /**
     * Retained for any direct PrimeReact button island. Components 4 buttons do
     * not consume this slot; Varde's own `<Button>` primitive is used everywhere
     * the application authors markup itself.
     */
    button: {
        root: (options: { props?: ButtonPtProps }) => ({
            className: `${buttonBase} ${buttonVariant(options?.props ?? {})}${options?.props?.rounded ? ' rounded-home-pill' : ''}`,
        }),
        label: { className: 'whitespace-nowrap' },
        icon: { className: 'shrink-0 text-[1.15em]' },
        loadingIcon: { className: 'shrink-0 animate-spin' },
    },

    /**
     * See the ripple note at the top of this file. Hidden rather than animated:
     * with no animation CSS surviving `unstyled`, an ink span is only ever a
     * layout defect. Re-enabling a real ripple means authoring keyframes and an
     * absolutely-positioned slot here, not flipping the provider flag.
     */
    ripple: { root: { className: 'hidden' } },

    inputtext: { root: { className: inputBase } },
    inputtextarea: { root: { className: `${inputBase} resize-y min-h-[6rem]` } },

    /**
     * InputNumber renders a wrapper plus a nested InputText. The wrapper must
     * NOT repeat the border/background or the field draws twice.
     */
    inputnumber: {
        root: { className: 'inline-flex w-full items-stretch' },
        input: { root: { className: `${inputBase} home-tnum` } },
        buttonGroup: { className: 'flex flex-col justify-center ml-2 gap-1' },
        incrementButton: {
            className:
                'inline-flex items-center justify-center size-9 rounded-home-sm border border-home-border-default bg-home-surface text-home-text-secondary cursor-pointer hover:bg-home-subtle home-focus-ring',
        },
        decrementButton: {
            className:
                'inline-flex items-center justify-center size-9 rounded-home-sm border border-home-border-default bg-home-surface text-home-text-secondary cursor-pointer hover:bg-home-subtle home-focus-ring',
        },
    },

    /**
     * Dropdown. Our `<Select>` primitive wraps this and supplies the outer
     * chrome per-instance, so the OUTER slots (root / input / trigger) are
     * intentionally light here — PrimeReact concatenates global-pt + instance-pt
     * + className and tailwind-merge does not dedupe across those three, so
     * styling the same slot in both places produces double borders and double
     * padding. The panel and its items are what `<Select>` does not own, and are
     * therefore fully styled here.
     */
    dropdown: {
        root: { className: 'inline-flex w-full items-center cursor-pointer' },
        panel: { className: overlayPanel },
        list: {
            className:
                'flex flex-col gap-0.5 m-0 p-0 list-none max-h-[22rem] overflow-y-auto',
        },
        item: { className: listItem },
        itemGroup: {
            className:
                'px-4 pt-3 pb-1 text-home-caption font-semibold uppercase tracking-[0.08em] text-home-text-tertiary',
        },
        emptyMessage: { className: 'px-4 py-3 text-home-body-s text-home-text-tertiary' },
        filterInput: { className: `${inputBase} mb-2` },
        filterIcon: { className: 'text-home-text-tertiary' },
        clearIcon: { className: 'text-home-text-tertiary hover:text-home-text-primary' },
    },

    /**
     * Calendar. Note the highlight lands on `dayLabel` (the <span> holding the
     * number), NOT on `day` (the <td>) — putting the selected pill on the <td>
     * leaves the date number unstyled and, at our contrast, invisible. `today`
     * has no slot of its own; it is the `data-p-today` attribute on the day cell.
     */
    calendar: {
        root: { className: 'inline-flex w-full' },
        input: { className: inputBase },
        panel: { className: `${overlayPanel} p-3` },
        header: {
            className:
                'flex items-center justify-between gap-2 pb-3 mb-2 border-b border-home-border-subtle',
        },
        title: {
            className:
                'flex items-center gap-2 text-home-body-l font-semibold text-home-text-primary',
        },
        previousButton: {
            className:
                'inline-flex items-center justify-center size-tap rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle home-focus-ring',
        },
        nextButton: {
            className:
                'inline-flex items-center justify-center size-tap rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle home-focus-ring',
        },
        table: { className: 'w-full border-collapse' },
        tableHeaderCell: { className: 'p-1' },
        weekDay: {
            className:
                'text-home-caption font-semibold uppercase tracking-[0.06em] text-home-text-tertiary',
        },
        day: {
            className:
                'p-1 text-center [&[data-p-today=true]>span]:border-2 [&[data-p-today=true]>span]:border-home-primary-400',
        },
        dayLabel: {
            className: [
                'inline-flex items-center justify-center size-tap rounded-home-pill cursor-pointer',
                'text-home-body text-home-text-primary home-tnum',
                'transition-colors duration-[var(--home-duration-fast)]',
                itemHover,
                'data-[p-highlight=true]:bg-home-primary-500 data-[p-highlight=true]:text-home-primary-on data-[p-highlight=true]:font-semibold',
                'data-[p-disabled=true]:opacity-40 data-[p-disabled=true]:cursor-default data-[p-disabled=true]:hover:bg-transparent',
            ].join(' '),
        },
        buttonbar: {
            className:
                'flex justify-between gap-2 pt-3 mt-2 border-t border-home-border-subtle',
        },
    },

    /**
     * Checkbox. Under `unstyled` the real <input type=checkbox> loses its
     * visually-hidden positioning and renders a second, native box beside the
     * styled one — `sr-only` hides it while keeping it focusable and clickable.
     */
    checkbox: {
        root: {
            className:
                'relative inline-flex items-center justify-center size-tap cursor-pointer',
        },
        input: { className: 'sr-only' },
        box: {
            className: [
                'inline-flex items-center justify-center size-7 rounded-home-sm border-2',
                'border-home-border-strong bg-home-surface cursor-pointer',
                'transition-colors duration-[var(--home-duration-fast)]',
                'data-[p-highlight=true]:bg-home-primary-500 data-[p-highlight=true]:border-home-primary-500',
                'home-focus-ring',
            ].join(' '),
        },
        icon: { className: 'text-home-primary-on text-[0.9rem]' },
    },

    /**
     * Dialog.
     *
     * ⚠ The height clamp and the scrolling body are load-bearing.
     * Under `unstyled` PrimeReact renders header/content/footer as direct
     * children of `root` inside a `position: fixed` centring mask. With no
     * `max-height` on `root`, a dialog taller than the viewport loses its title
     * off the top and its footer off the bottom, and nothing in the chain is a
     * scroll container — so the confirm button becomes literally unreachable.
     * The shape that fixes it: `root` is a bounded flex column, `content` is the
     * one child allowed to scroll, `header`/`footer` are `shrink-0`.
     * `min-h-0` on `content` is the piece that silently defeats the whole thing
     * if dropped — a flex child defaults to `min-height: auto` and refuses to
     * shrink below its content, so `flex-1 overflow-y-auto` alone still
     * overflows while reading perfectly correct in source.
     */
    dialog: {
        root: {
            className:
                'flex flex-col w-[min(34rem,94vw)] max-h-[90vh] rounded-home-xl overflow-hidden bg-home-surface shadow-home-xl animate-home-slide-up',
        },
        header: {
            className:
                'shrink-0 flex items-center justify-between gap-4 px-6 py-4 bg-home-surface border-b border-home-border-subtle',
        },
        headerTitle: { className: 'text-home-title-s font-bold text-home-text-primary' },
        closeButton: {
            className:
                'inline-flex items-center justify-center size-tap shrink-0 rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle home-focus-ring',
        },
        content: {
            className:
                'min-h-0 flex-1 overflow-y-auto px-6 py-5 bg-home-surface text-home-text-primary',
        },
        footer: {
            className:
                'shrink-0 flex justify-end gap-3 px-6 py-4 bg-home-surface border-t border-home-border-subtle',
        },
        mask: { className: 'bg-home-scrim backdrop-blur-sm animate-home-fade-in' },
    },

    /**
     * Toast. Under `unstyled` the `p-toast-top-right` positioning classes have
     * no CSS at all, so `root` has to supply the fixed positioning itself.
     * Positioned bottom-centre rather than top-right: on the kiosk the top-right
     * corner is above a standing child's eyeline, and on a phone it collides
     * with the notch.
     */
    toast: {
        root: {
            className:
                'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-3 w-[min(30rem,92vw)]',
        },
        message: {
            className:
                'rounded-home-lg border border-home-border-default bg-home-surface shadow-home-lg overflow-hidden animate-home-slide-up',
        },
        content: { className: 'flex items-start gap-3 p-4' },
        icon: { className: 'shrink-0 mt-0.5 text-home-text-secondary text-[1.25rem]' },
        text: { className: 'flex flex-col gap-1 flex-1 min-w-0' },
        summary: { className: 'text-home-body font-bold text-home-text-primary' },
        detail: { className: 'text-home-body-s text-home-text-secondary' },
        closeButton: {
            className:
                'inline-flex items-center justify-center size-tap shrink-0 rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle home-focus-ring',
        },
    },

    /**
     * ProgressBar. The XP bar on a child surface is our own `<XpBar>` — this
     * covers the framework-rendered ones (uploads, long-running commands) and
     * deliberately uses the neutral primary ramp, not the XP gold, so a generic
     * "please wait" never impersonates progression.
     */
    progressbar: {
        root: {
            className:
                'relative h-3 w-full overflow-hidden rounded-home-pill bg-home-muted',
        },
        value: {
            className:
                'h-full rounded-home-pill bg-home-primary-500 transition-[width] duration-[var(--home-duration-base)] ease-home-out',
        },
        label: { className: 'sr-only' },
    },

    /**
     * DataTable — the parent/admin surfaces (member admin, chore catalogue,
     * payout history). Cell styling MUST go through the nested `column` slot;
     * flat `datatable.headerCell` / `bodyCell` keys are not valid PT and are
     * silently ignored.
     */
    datatable: {
        root: { className: 'w-full' },
        table: { className: 'w-full border-collapse text-home-body-s' },
        thead: { className: 'bg-home-subtle' },
        headerRow: { className: 'border-b border-home-border-default' },
        tbody: { className: 'divide-y divide-home-border-subtle' },
        bodyRow: {
            className: `transition-colors duration-[var(--home-duration-fast)] ${itemHover} ${highlight}`,
        },
        emptyMessage: {
            className: 'px-4 py-10 text-center text-home-body text-home-text-tertiary',
        },
        loadingOverlay: {
            className: 'absolute inset-0 grid place-items-center bg-home-scrim',
        },
        column: {
            headerCell: {
                className:
                    'px-4 py-3 text-left text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary',
            },
            bodyCell: { className: 'px-4 py-3 align-middle text-home-text-primary' },
            sortIcon: { className: 'ml-1 text-home-text-tertiary' },
        },
    },

    paginator: {
        root: {
            className:
                'flex flex-wrap items-center justify-end gap-1 px-4 py-3 bg-home-surface border-t border-home-border-subtle',
        },
        pageButton: {
            className: [
                'inline-flex items-center justify-center min-w-tap min-h-tap px-3 rounded-home-md cursor-pointer',
                'text-home-body-s text-home-text-secondary home-tnum',
                itemHover,
                'data-[p-highlight=true]:bg-home-primary-500 data-[p-highlight=true]:text-home-primary-on data-[p-highlight=true]:font-bold',
                'home-focus-ring',
            ].join(' '),
        },
        firstPageButton: {
            className:
                'inline-flex items-center justify-center size-tap rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle disabled:opacity-40 home-focus-ring',
        },
        previousPageButton: {
            className:
                'inline-flex items-center justify-center size-tap rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle disabled:opacity-40 home-focus-ring',
        },
        nextPageButton: {
            className:
                'inline-flex items-center justify-center size-tap rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle disabled:opacity-40 home-focus-ring',
        },
        lastPageButton: {
            className:
                'inline-flex items-center justify-center size-tap rounded-home-md text-home-text-secondary cursor-pointer hover:bg-home-subtle disabled:opacity-40 home-focus-ring',
        },
        current: { className: 'px-3 text-home-body-s text-home-text-tertiary home-tnum' },
    },

    /**
     * Menubar — retained for a direct PrimeReact action bar. Under
     * `unstyled` the <ul> falls back to `display: block` (items stack
     * vertically) and the responsive popup toggle is no longer hidden by CSS.
     */
    menubar: {
        root: {
            className:
                'flex items-center gap-2 px-4 py-3 bg-home-surface border-b border-home-border-subtle',
        },
        menu: { className: 'flex items-center gap-2 list-none m-0 p-0' },
        button: { className: 'hidden' },
        menuitem: { className: 'rounded-home-md' },
        action: {
            className:
                'inline-flex items-center gap-2 min-h-tap px-4 rounded-home-md cursor-pointer text-home-body text-home-text-primary hover:bg-home-subtle home-focus-ring',
        },
    },

    /** Tooltips are parent-surface only — a seven-year-old will never hover. */
    tooltip: {
        root: { className: 'z-50 max-w-[20rem]' },
        text: {
            className:
                'rounded-home-md px-3 py-2 bg-home-inverse text-home-text-inverse text-home-body-s shadow-home-md',
        },
    },
} as const;

/** The shape of {@link homePtPreset}, for hosts that want to extend it. */
export type HomePtPreset = typeof homePtPreset;
