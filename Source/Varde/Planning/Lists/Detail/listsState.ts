/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What a household list means, for both screens that draw one.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure: no React, no Arc, no DOM, no clock. `ListsPage` and `ListDetailPage` own the queries and the
 * commands; the views own the markup; every decision about what a list *says* lives here, where it
 * is specified under `for_listsState/` without a server.
 *
 * The inputs are declared STRUCTURALLY rather than as the generated `HouseholdList` / `ListItem`
 * classes. The read models satisfy these shapes, so a page hands them straight through, while a spec
 * builds a plain object literal without instantiating a `Guid` or pulling the Arc runtime into a
 * test process.
 *
 * The one decision worth reading before anything else is {@link splitItems}. A ticked line **sinks
 * under a divider and is never removed**. That is not screen-space thrift going the wrong way: an
 * item that disappears when you act on it makes the surface unstable, and in a shop, one-handed, a
 * stable surface is worth more than the four lines it costs. It is also what makes a mis-tap
 * survivable — the line is still there, still tappable, still in the same place.
 */

import type { IconName } from 'Components';

import { ListKind } from '../../ListKind';

/** One line on a list, as these screens read it. */
export interface ListItemLike {
    /** Identifies the line within the list. */
    readonly itemId: { toString(): string };
    /** What to get, or what to do. */
    readonly title: string;
    /** How much, or empty when it does not matter. Free text, always. */
    readonly quantity: string;
    /** Anything the person doing it needs to know, or empty. */
    readonly note: string;
    /** Whether the line has been picked up or dealt with. */
    readonly isTicked: boolean;
}

/** A list the household keeps, as these screens read it. */
export interface HouseholdListLike {
    /** The list's id. */
    readonly id?: { toString(): string };
    /** What the list is called. */
    readonly title: string;
    /** What kind of list it is. */
    readonly kind: ListKind;
    /**
     * Everything on the list, in the order it was written.
     *
     * Optional because a `QueryFor` hands back its `defaultValue` before the first response lands,
     * and for `ListById` that default is `{}` — no `items` array at all. Every reader here goes
     * through {@link itemsOf} for that reason.
     */
    readonly items?: readonly ListItemLike[];
    /** Whether the household has stopped keeping this list. */
    readonly isArchived?: boolean;
}

/**
 * What the screen knows about a line that the server has not confirmed yet.
 *
 * Keyed on the line id, the value being what the tick should look like right now. A tick has to
 * land under the finger that made it — a snapshot query takes a round trip to agree, and a control
 * that does nothing for 300 ms in a shop gets tapped twice.
 */
export type TickOverrides = Readonly<Record<string, boolean>>;

/** A list split the way the detail screen draws it. */
export interface ListLines {
    /** Still to get, in the order they were written. */
    readonly outstanding: readonly ListItemLike[];
    /** Ticked off. These sink under the divider — they are never removed. */
    readonly ticked: readonly ListItemLike[];
}

/** One row on the overview, resolved into everything the card needs. */
export interface ListSummary {
    /** The list id as a string — the React key and the route segment. */
    readonly id: string;
    /** The list as the server sent it. */
    readonly list: HouseholdListLike;
    /** What the list is called. */
    readonly title: string;
    /** The mark drawn beside the title. */
    readonly icon: IconName;
    /** How many lines are still to get. */
    readonly outstanding: number;
    /** How many lines are ticked off. */
    readonly ticked: number;
    /** Every line on it. */
    readonly total: number;
    /** Nothing has ever been written on it. */
    readonly isBare: boolean;
    /** Something is on it and all of it is ticked. */
    readonly isAllTicked: boolean;
}

/** The list id as the string the route and every React key are keyed on. */
export const listIdOf = (list: HouseholdListLike): string => list.id?.toString() ?? '';

/** The line id as the string every React key and local signal is keyed on. */
export const itemIdOf = (item: ListItemLike): string => item.itemId.toString();

/**
 * Everything on a list, tolerating the empty result a query hands back before it has answered.
 * @param list The list, or nothing while the query is out.
 * @returns The lines, or nothing at all.
 */
export const itemsOf = (list: HouseholdListLike | undefined): readonly ListItemLike[] =>
    list?.items ?? [];

/**
 * Lays what the screen knows over what the server last said.
 *
 * The entry itself is never mutated — a new object is produced for the lines that differ and the
 * rest are passed through unchanged, so an override that agrees with the server costs nothing and a
 * refresh that catches up simply stops mattering. A line the server has forgotten about is left
 * alone rather than invented, which is what keeps a removal and a tick from fighting.
 *
 * @param items The lines as the server sent them.
 * @param overrides What the screen believes about the ticks right now.
 * @returns The lines to draw, in the same order.
 */
export const applyTicks = (
    items: readonly ListItemLike[],
    overrides: TickOverrides = {}
): readonly ListItemLike[] =>
    items.map(item => {
        const override = overrides[itemIdOf(item)];
        if (override === undefined || override === item.isTicked) return item;
        return { ...item, isTicked: override };
    });

/**
 * Splits the lines into what is still to get and what is in the trolley.
 *
 * Both halves keep the order the household wrote them in. Sorting the outstanding half — by title,
 * by aisle, by anything — is the change to resist: the order lines were added in is the order the
 * person who added them remembers, and a list that rearranges itself between two glances in a shop
 * has to be re-read from the top every time.
 *
 * @param items The lines to split.
 * @returns The two halves, each in the order the household wrote them.
 */
export const splitItems = (items: readonly ListItemLike[]): ListLines => {
    const outstanding: ListItemLike[] = [];
    const ticked: ListItemLike[] = [];

    for (const item of items) {
        if (item.isTicked) {
            ticked.push(item);
        } else {
            outstanding.push(item);
        }
    }

    return { outstanding, ticked };
};

/**
 * How many lines are still to get.
 * @param items The lines.
 * @returns The count of unticked lines.
 */
export const countOutstanding = (items: readonly ListItemLike[]): number =>
    items.filter(item => !item.isTicked).length;

/**
 * How many lines are ticked off.
 * @param items The lines.
 * @returns The count of ticked lines.
 */
export const countTicked = (items: readonly ListItemLike[]): number =>
    items.filter(item => item.isTicked).length;

/**
 * Whether there is anything for the sweep to take off.
 *
 * An input affordance, not the rule. `ClearValidator` refuses a clear with nothing ticked, in the
 * household's language, and that refusal is the one a person reads — this only decides whether the
 * control is offered at all, so the common case is not a button that exists to say no.
 *
 * @param items The lines.
 * @returns True when at least one line is ticked.
 */
export const canSweepTicked = (items: readonly ListItemLike[]): boolean => countTicked(items) > 0;

/**
 * The mark a list carries, from its kind.
 *
 * `ListKind` is an icon and nothing else — nothing in the model branches on it and nothing ever
 * will. It exists so "Rema" and "Byggern" do not read as the same errand at arm's length in a car
 * park, which is a job a picture does and a word does not.
 *
 * Every kind now has the mark it should have. `hardware` was `house`, `toFix` was `settings` and
 * `packing` was `inbox` — three marks borrowed from the set that existed, all distinguishable from
 * each other and none of them right. `house` said "the building" where the list means "the errand
 * to the builders' merchant", `settings` said "configuration", and `inbox` is the notification
 * pill's own glyph on the very same nav row.
 *
 * `hardware` and `toFix` take two different tools on purpose. They are the two kinds most likely to
 * be confused — both are about mending something — and one shared glyph would put the shopping trip
 * and the jobs waiting at home under the same picture. The hammer is the errand out; the spanner is
 * the work at home.
 *
 * @param kind The list's kind.
 * @returns The icon to draw.
 */
export const listKindIcon = (kind: ListKind): IconName => {
    switch (kind) {
        case ListKind.groceries:
            return 'basket';
        case ListKind.shopping:
            return 'wallet';
        case ListKind.hardware:
            return 'hammer';
        case ListKind.packing:
            return 'box';
        case ListKind.toFix:
            return 'wrench';
        case ListKind.other:
        case ListKind.none:
        default:
            return 'list';
    }
};

/**
 * Resolves one list into the row the overview draws.
 * @param list The list.
 * @returns Everything the card needs, and nothing it has to work out for itself.
 */
export const summarize = (list: HouseholdListLike): ListSummary => {
    const items = itemsOf(list);
    const outstanding = countOutstanding(items);
    const ticked = countTicked(items);
    const total = items.length;

    return {
        id: listIdOf(list),
        list,
        title: list.title,
        icon: listKindIcon(list.kind),
        outstanding,
        ticked,
        total,
        isBare: total === 0,
        isAllTicked: total > 0 && outstanding === 0,
    };
};

/**
 * Resolves every active list into a row.
 *
 * The order is the server's and stays the server's: `ActiveLists` already puts the lists with
 * something outstanding first, then by kind, then by title. Re-sorting here would be a second
 * ordering to keep in step with the first, and the two would disagree the first time either moved.
 *
 * @param lists The active lists, straight off `ActiveLists`.
 * @returns One row per list, in the order they arrived.
 */
export const summarizeAll = (lists: readonly HouseholdListLike[] = []): readonly ListSummary[] =>
    lists.map(summarize);

/**
 * Whether a query result is a real list rather than the empty shape that precedes one.
 *
 * `ListById` declares its `defaultValue` as `{}`, so a screen that trusts the first render draws a
 * list with no title and no lines and calls it "not found". The presence of an id is the honest
 * test — the server sends one on everything it actually has.
 *
 * @param list The query result's data.
 * @returns True when there is a list in there.
 */
export const hasLoaded = (list: HouseholdListLike | undefined): boolean =>
    listIdOf(list ?? { title: '', kind: ListKind.none }).length > 0;
