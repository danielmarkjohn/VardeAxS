import { toDateParts, type DateOnlyLike } from 'Locales/dates';

import { SettlementKind } from '../../Rewards/SettlementKind';
import { NotificationKind } from '../NotificationKind';

export type { DateOnlyLike, DateParts } from 'Locales/dates';
export { formatDay, intlLocale, toDateParts } from 'Locales/dates';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the inbox.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Everything here is a function of its arguments, with no React and no Arc. The inputs are declared
 * STRUCTURALLY rather than as the generated `NotificationDigest` / `DigestGroup` / `InboxEntry`
 * classes: the read models satisfy these shapes, so the page passes them straight through, while a
 * spec can build a plain object literal without instantiating a `Guid`, a `DateOnly` or the Arc
 * runtime.
 *
 * ── What is deliberately NOT here ────────────────────────────────────────────────────────────────
 *
 * **The grouping.** `NotificationDigest.ForMember` groups by member, kind and day on the server and
 * orders the groups by their newest line, and that is the anti-burnout mechanism the whole module
 * exists for (`Planning/design/NOTIFICATIONS.md` §4). Re-deriving it in the browser from
 * `MemberInbox.Unread` would be a second implementation of the one rule that must not drift — and
 * the digest is composed from exactly the lines the inbox returns, so there is nothing to gain by
 * asking twice. This screen reads the digest and never re-sorts it.
 *
 * **The audience rules.** Who hears about what — a parent hearing about a child's completion, one
 * child never hearing about another's — is decided by `Notified.Reaches` server-side. Nothing here
 * filters, because a filter here would be a second answer to a question that has one.
 *
 * **Any notion of "read".** A notice that has been dealt with leaves the inbox entirely; there is no
 * greyed-out tail and no un-read command. So there is no read/unread split to compute: everything
 * the digest hands over is waiting, and the only decision on this side is which notices a member is
 * putting behind them when they clear a group.
 */

/** One notice, as this screen reads it. */
export interface InboxLineLike {
    /** The notice's id — its place in the household's event log. */
    readonly id: number;
    /** What the chore or reward was called at the time, if the kind names a thing at all. */
    readonly title?: string;
    /** What it was worth at the time, in whole kroner. */
    readonly amount?: number;
    /** The day the fact belongs to. */
    readonly on?: DateOnlyLike;
}

/** One thing that happened, said once however many times it happened. */
export interface DigestGroupLike {
    /** What kind of fact the group is about. */
    readonly kind?: NotificationKind;
    /** The day it belongs to. */
    readonly on?: DateOnlyLike;
    /** The member it is about. A `Guid`, read only for its string form. */
    readonly about?: unknown;
    /** What that member is shown as. */
    readonly aboutName?: string;
    /** That member's picture. */
    readonly aboutAvatar?: string;
    /** How many times it happened that day. */
    readonly count?: number;
    /** What the group came to in kroner, or nothing when the kind carries no amount. */
    readonly total?: number;
    /**
     * How the money moved, on a group of settlements.
     *
     * `none` on every other kind, and on settlements written down before the household could say
     * how. The server groups by it as well as by day, so a group is never half coins and half put
     * away.
     */
    readonly settledAs?: SettlementKind;
    /** The newest notice in the group, which is what the server sorts by. */
    readonly newest?: number;
    /** The individual lines, newest first. */
    readonly entries?: readonly InboxLineLike[];
}

/** One member's unread notices, batched. */
export interface DigestLike {
    /** How many notices the digest covers in total. */
    readonly unreadCount?: number;
    /** The groups, newest first. */
    readonly groups?: readonly DigestGroupLike[];
}

/**
 * The groups in a digest, tolerating one that has not arrived.
 *
 * The generated query's `defaultValue` is an empty object, so `groups` is genuinely absent on the
 * first render of every visit rather than only in a spec. Answering with an empty list keeps the
 * "nothing waiting" branch and the "not loaded yet" branch the same shape for the view.
 *
 * @param digest The digest, or nothing.
 * @returns The groups, in the order the server put them in.
 */
export const groupsOf = (digest: DigestLike | undefined): readonly DigestGroupLike[] =>
    digest?.groups ?? [];

/**
 * How many notices are waiting.
 *
 * The digest's own total is preferred over the sum of its groups, because that total is computed
 * the same way `UnreadNotifications` computes the badge — by composing the inbox and taking its
 * length. A screen that recounted for itself could disagree with the pill in the navigation, and a
 * badge saying four beside a list holding three is how a parent learns to trust neither.
 *
 * @param digest The digest, or nothing.
 * @returns The count, never negative and never `NaN`.
 */
export const waitingCount = (digest: DigestLike | undefined): number => {
    const stated = digest?.unreadCount;
    if (typeof stated === 'number' && Number.isFinite(stated)) return Math.max(0, stated);

    return groupsOf(digest).reduce((total, group) => total + linesInGroup(group), 0);
};

/**
 * How many notices a group stands for.
 * @param group The group.
 * @returns The count the server gave, falling back to the lines actually in hand.
 */
export const linesInGroup = (group: DigestGroupLike): number => {
    const stated = group.count;
    if (typeof stated === 'number' && Number.isFinite(stated) && stated > 0)
        return Math.trunc(stated);

    return (group.entries ?? []).length;
};

/**
 * A React key for a group that survives the group changing.
 *
 * Member, kind, how it was settled, and day — the four things the server grouped by, and the only
 * four that make a group the same group. Deliberately NOT `newest`, which is the field that moves
 * the moment the group gains a line: keying on it would unmount and remount the card on every
 * refresh that adds a notice, throwing away whether the member had it expanded.
 *
 * `settledAs` has to be in here rather than only on the server. A Saturday settled partly in coins
 * and partly put away is two groups the server can tell apart and this key could not, so both cards
 * would carry the same key and React would render one of them.
 *
 * @param group The group.
 * @returns A stable key.
 */
export const groupKey = (group: DigestGroupLike): string =>
    [
        String(group.about ?? ''),
        group.kind ?? NotificationKind.none,
        group.settledAs ?? SettlementKind.none,
        dayKey(group.on),
    ].join('|');

/**
 * The notices a member puts behind them by clearing one group.
 *
 * Every line the group is carrying, and only those. A group is a presentation of several notices and
 * each one has its own receipt — there is no group-level command and no watermark short cut, because
 * `MarkAllRead`'s watermark covers everything OLDER as well and would sweep up the groups the member
 * did not touch.
 *
 * A group whose `entries` are missing or shorter than its `count` yields only the ids in hand. That
 * is the honest answer: marking an id the screen never received would be inventing a receipt.
 *
 * @param group The group.
 * @returns The notice ids, newest first, in the order the server listed them.
 */
export const noticeIdsIn = (group: DigestGroupLike): readonly number[] =>
    (group.entries ?? [])
        .map((entry) => entry.id)
        .filter((id) => typeof id === 'number' && Number.isFinite(id));

/**
 * Whether clearing a group actually clears everything it claims to stand for.
 *
 * False when the count and the lines disagree, which is the case the "only these can be put away"
 * note exists for. It cannot normally happen — both come out of one composition — but a count that
 * refuses to go down with no explanation is worse than a sentence saying why.
 *
 * @param group The group.
 * @returns True when every line the group counts is in hand.
 */
export const coversEveryLine = (group: DigestGroupLike): boolean =>
    noticeIdsIn(group).length >= linesInGroup(group);

/**
 * Whether a group is worth showing an amount beside.
 *
 * Only a positive total. A Saturday of Plikter groups to a real, meaningful count of chores and a
 * total of zero, and "0 kr" next to it reads as a verdict on what the work was worth — which is
 * exactly the money-shaped judgement a Plikt exists to keep out of the app. A settlement or a claim
 * carries a real amount and shows it.
 *
 * @param group The group.
 * @returns True when there is money to print.
 */
export const showsTotal = (group: DigestGroupLike): boolean =>
    typeof group.total === 'number' && Number.isFinite(group.total) && group.total > 0;

/**
 * Whether the money a group shows is money the household no longer owes.
 *
 * Only a settlement, and every settlement whichever way it was made — the debt is discharged when a
 * parent says it is, whether the coins went into a hand or the money went into the sparegris. A
 * completion is a debt the household has just taken on and a claim is earnings being spent on
 * something a parent still has to make happen, so both are drawn as an amount that is outstanding,
 * exactly as the payout queue does.
 *
 * ⚠ Named for *settled*, not for *changed hands*, and that is not pedantry: this used to be
 * `totalChangedHands`, which was still true when it was written and became false the day a
 * settlement could be money put away. The sentence beside the amount is chosen by
 * {@link settlementWordingOf}; this only decides whether the amount is drawn as owed or as done.
 *
 * @param group The group.
 * @returns True when the amount beside the group is money that is no longer owed.
 */
export const totalWasSettled = (group: DigestGroupLike): boolean =>
    group.kind === NotificationKind.rewardSettled;

/** Which of the three true things a settlement group can say. */
export type SettlementWording = 'cash' | 'savings' | 'unrecorded';

/**
 * What a settlement group is allowed to claim about where the money went.
 *
 * Three cases, and the third is not an edge. `SettlementKind.none` reaches the browser for every
 * settlement written down before the household could say how, deliberately: nobody asserted anything
 * about those coins, and defaulting them to `cash` would have the app inventing a fact about a
 * child's money — the exact thing `RewardSettled` is named to avoid. It reads as neither kind and as
 * no kind of error; the sentence says a settlement was written down and stops there.
 *
 * The same answer covers a field that never arrived at all. A payload missing `settledAs` is
 * indistinguishable from one nobody filled in, and both are honestly described by saying less.
 *
 * Only meaningful on a group whose kind is `rewardSettled`. Every other kind carries `none` and
 * never asks.
 *
 * @param group The group.
 * @returns Which of the three sentences is true of it.
 */
export const settlementWordingOf = (group: DigestGroupLike): SettlementWording => {
    switch (group.settledAs) {
        case SettlementKind.cash:
            return 'cash';
        case SettlementKind.savings:
            return 'savings';
        case SettlementKind.none:
        case undefined:
        default:
            return 'unrecorded';
    }
};

/** Which localized role-change sentence the newest notice selects. */
export type RoleChangedWording = 'child' | 'parent' | 'administrator' | 'unknown';

/**
 * Reads the language-neutral role name recorded by the reducer.
 *
 * The newest line decides because a member can change role more than once on one day and the digest
 * groups those facts together. An old browser or malformed row falls back to an honest generic
 * sentence rather than drawing no words at all.
 *
 * @param group A group of role-change notices.
 * @returns The locale key for the newest role.
 */
export const roleChangedWordingOf = (group: DigestGroupLike): RoleChangedWording => {
    const role = group.entries?.[0]?.title?.trim().toLowerCase();
    switch (role) {
        case 'child':
            return 'child';
        case 'parent':
            return 'parent';
        case 'administrator':
            return 'administrator';
        default:
            return 'unknown';
    }
};

/**
 * What one line inside a group is called.
 *
 * `NoticeTitle.NotSet` reaches the browser as an empty string or as nothing at all — a settlement
 * and a joining name no thing, by design. The day and the amount beside it carry the line in that
 * case, and an invented placeholder would be the screen making something up.
 *
 * @param line The line.
 * @returns The title, or `undefined` when the kind names no thing.
 */
export const lineTitle = (line: InboxLineLike): string | undefined => {
    const title = line.title?.trim();
    return title ? title : undefined;
};

/**
 * A day reduced to something two groups can be compared on.
 * @param value The field value.
 * @returns `YYYY-MM-DD`, or an empty string when there is no real day.
 */
export const dayKey = (value: DateOnlyLike): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
};
