import type { Locale } from 'Strings';

import { NotificationKind } from '../NotificationKind';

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

/** A calendar day, as `DateOnly` from `@cratis/fundamentals` exposes one. */
export interface DateParts {
    readonly year: number;
    readonly month: number;
    readonly day: number;
}

/** Anything that might arrive in a `DateOnly`-typed field. */
export type DateOnlyLike = DateParts | string | undefined;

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
    if (typeof stated === 'number' && Number.isFinite(stated) && stated > 0) return Math.trunc(stated);

    return (group.entries ?? []).length;
};

/**
 * A React key for a group that survives the group changing.
 *
 * Member, kind and day — the three things the server grouped by, and the only three that make a
 * group the same group. Deliberately NOT `newest`, which is the field that moves the moment the
 * group gains a line: keying on it would unmount and remount the card on every refresh that adds a
 * notice, throwing away whether the member had it expanded.
 *
 * @param group The group.
 * @returns A stable key.
 */
export const groupKey = (group: DigestGroupLike): string =>
    `${String(group.about ?? '')}|${group.kind ?? NotificationKind.none}|${dayKey(group.on)}`;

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
        .map(entry => entry.id)
        .filter(id => typeof id === 'number' && Number.isFinite(id));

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
 * Whether the money a group shows has actually changed hands.
 *
 * Only a settlement. A completion is a debt the household has taken on and a claim is earnings being
 * spent on something a parent still has to make happen — in both cases the coins are still in the
 * kitchen drawer. Varde never pretends money has moved, so the two are drawn as an amount that is
 * outstanding rather than as an amount somebody is holding, exactly as the payout queue does.
 *
 * @param group The group.
 * @returns True when the amount beside the group is money that arrived.
 */
export const totalChangedHands = (group: DigestGroupLike): boolean =>
    group.kind === NotificationKind.rewardSettled;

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

/** The date the backend uses for "nothing here", which must never be printed as a real day. */
const minimumYear = 2;

const isDateParts = (value: unknown): value is DateParts =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as DateParts).year === 'number' &&
    typeof (value as DateParts).month === 'number' &&
    typeof (value as DateParts).day === 'number';

/**
 * Normalizes whatever landed in a `DateOnly` field into plain parts.
 *
 * The same shape as `Rewards/Queue/payoutQueueState`'s helper of this name, and deliberately a copy
 * rather than an import: a slice reaching into another slice's state module for a date helper is a
 * dependency between two features that have nothing to do with each other. It wants to be a shared
 * `Locales` helper, which is not this module's to add.
 *
 * @param value The field value.
 * @returns The day, or `undefined` when there is no real day in there.
 */
export const toDateParts = (value: DateOnlyLike): DateParts | undefined => {
    if (isDateParts(value)) {
        return value.year < minimumYear ? undefined : value;
    }

    if (typeof value === 'string') {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
        if (!match) return undefined;
        const parts = {
            year: Number(match[1]),
            month: Number(match[2]),
            day: Number(match[3]),
        };
        return parts.year < minimumYear ? undefined : parts;
    }

    return undefined;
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

/** The BCP-47 tag `Intl` should format dates under, for one of the app's two languages. */
export const intlLocale = (locale: Locale): string => (locale === 'no' ? 'nb-NO' : 'en-GB');

/**
 * A day, written the way somebody scanning a list reads one: weekday and date, no year.
 *
 * The year is dropped because everything in an inbox is recent by construction — a notice from a
 * previous year means it has been sitting unread for months, which a date format cannot fix — and
 * because the weekday is what a person actually recognises.
 *
 * @param value The day to write.
 * @param locale The language being rendered.
 * @returns The formatted day, or an empty string when there is no day.
 */
export const formatDay = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    const date = new Date(parts.year, parts.month - 1, parts.day);
    return new Intl.DateTimeFormat(intlLocale(locale), {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).format(date);
};
