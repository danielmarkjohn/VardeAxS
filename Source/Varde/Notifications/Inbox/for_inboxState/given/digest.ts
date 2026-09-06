import { SettlementKind } from '../../../../Rewards/SettlementKind';
import { NotificationKind } from '../../../NotificationKind';
import type { DigestGroupLike, DigestLike, InboxLineLike } from '../../inboxState';

/*
 * Builders for the inbox specs.
 *
 * Object literals rather than the generated `NotificationDigest` classes: the read models are data,
 * so a literal satisfies the structural shapes `inboxState` declares, and a spec never has to
 * instantiate a `Guid`, a `DateOnly` or the Arc runtime to say what it is about.
 *
 * The household nouns stay Norwegian, as they do in every other spec here — they are what is
 * actually written on the board.
 */

/** A Saturday in August, as the wire delivers a `DateOnly`. */
export const saturday = { year: 2026, month: 8, day: 8 };

/** The Sunday after it. */
export const sunday = { year: 2026, month: 8, day: 9 };

/**
 * One line in a group.
 * @param id The notice's place in the household's event log.
 * @param overrides Anything the spec is actually about.
 * @returns The line.
 */
export const aLine = (
    id: number,
    overrides: Partial<InboxLineLike> = {},
): InboxLineLike => ({
    id,
    title: 'Vaske bilen',
    amount: 0,
    on: saturday,
    ...overrides,
});

/**
 * One group of things that happened.
 * @param overrides Anything the spec is actually about.
 * @returns The group.
 */
export const aGroup = (overrides: Partial<DigestGroupLike> = {}): DigestGroupLike => ({
    kind: NotificationKind.choreCompleted,
    on: saturday,
    about: 'b4f4f8f0-0000-0000-0000-00000000e11y',
    aboutName: 'Emily',
    aboutAvatar: 'fox',
    count: 1,
    total: 0,
    settledAs: SettlementKind.none,
    newest: 1,
    entries: [aLine(1)],
    ...overrides,
});

/**
 * One settlement, as the server groups it.
 *
 * Named `settledAs` first because it is the only thing any spec here varies — the amount and the
 * missing title are true of every settlement and are backdrop.
 *
 * @param settledAs How the parent says they settled, `none` for a row written down before the
 * household could say.
 * @param overrides Anything else the spec is actually about.
 * @returns The group.
 */
export const aSettlement = (
    settledAs: SettlementKind,
    overrides: Partial<DigestGroupLike> = {},
): DigestGroupLike =>
    aGroup({
        kind: NotificationKind.rewardSettled,
        total: 40,
        settledAs,
        entries: [aLine(1, { title: '', amount: 40 })],
        ...overrides,
    });

/**
 * A whole Saturday morning of chores, said once.
 *
 * Four completions, newest first, the way `MemberInbox` orders them and `NotificationDigest`
 * preserves within a group. Two of them were paid Oppdrag, so the group carries forty kroner.
 */
export const aSaturdayMorning = (): DigestGroupLike =>
    aGroup({
        count: 4,
        total: 40,
        newest: 41,
        entries: [
            aLine(41, { title: 'Vaske bilen', amount: 25 }),
            aLine(39, { title: 'Tømme oppvaskmaskinen', amount: 15 }),
            aLine(37, { title: 'Re sengen' }),
            aLine(22, { title: 'Mate katten' }),
        ],
    });

/**
 * A digest.
 * @param groups The groups, newest first.
 * @param overrides Anything the spec is actually about.
 * @returns The digest.
 */
export const aDigest = (
    groups: readonly DigestGroupLike[],
    overrides: Partial<DigestLike> = {},
): DigestLike => ({
    unreadCount: groups.reduce((total, group) => total + (group.count ?? 0), 0),
    groups,
    ...overrides,
});
