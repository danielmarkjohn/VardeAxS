import { MemberRole } from '../../Household/MemberRole';
import { NotificationKind } from '../NotificationKind';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the notification settings screen.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * No React, no Arc, no clock. The inputs are declared STRUCTURALLY rather than as the generated
 * `MemberNotificationPreferences` / `HouseholdQuietHours` classes, so a spec builds a plain object
 * literal and the page passes the read models straight through.
 *
 * ── What is deliberately NOT here ────────────────────────────────────────────────────────────────
 *
 * **The default table.** `NOTIFICATIONS.md` §4 lists a default per kind per role, and the frontend
 * brief says the screen has to fill those in. It does not: `MemberNotificationPreferences.ForMember`
 * enumerates every kind and resolves each one through `WantsToHearAbout`, so what arrives is already
 * "the answer that is currently in force". Copying that table into the browser would make a default
 * change on the server invisible on the settings screen, which is the exact failure the server-side
 * comment about not materializing defaults is guarding against.
 *
 * **Whether equal start and end hours are allowed.** `QuietHoursValidator` refuses a window that
 * starts and ends at the same hour, in the household's language. Pre-empting it here would be a
 * second copy of one rule and only one of the two copies is translated.
 */

/** One member's answer about one kind of fact. */
export interface PreferenceLike {
    /** The kind of fact. */
    readonly kind?: NotificationKind;
    /** Whether they want to hear about it. */
    readonly enabled?: boolean;
}

/** What a member has chosen to hear about. */
export interface PreferencesLike {
    /** The answers currently in force, one per kind. */
    readonly choices?: readonly PreferenceLike[];
}

/** One switch on the preferences panel. */
export interface PreferenceRow {
    /** The kind the switch is about. */
    readonly kind: NotificationKind;
    /** Whether it is currently on. */
    readonly enabled: boolean;
}

/**
 * The order the switches are drawn in.
 *
 * The declaration order of `NotificationKind`, which is also the order of the table in
 * `NOTIFICATIONS.md` §4, so the screen and the document read the same way round. It is fixed here
 * rather than taken from the server's array because a settings screen whose rows move between visits
 * is a settings screen people mis-tap.
 */
const rowOrder: readonly NotificationKind[] = [
    NotificationKind.choreCompleted,
    NotificationKind.rewardClaimed,
    NotificationKind.rewardSettled,
    NotificationKind.memberJoined,
    NotificationKind.memberSteppedBack,
    NotificationKind.memberRejoined,
    NotificationKind.memberRoleChanged,
    NotificationKind.taskAssigned,
];

/**
 * The switches to draw, in the screen's own order.
 *
 * Only kinds the server actually answered about. A row is a claim about what is in force right now,
 * and a switch drawn "off" for a kind nothing was read for would be a claim the screen cannot back —
 * the member would believe it, and the belief would be wrong for exactly the kinds a query failure
 * dropped. An unanswered kind is therefore absent, and the panel's empty state says so.
 *
 * A kind the server sends that this app does not know about is dropped too, for the same reason:
 * there is no word for it in the locale tree, so it would render as a nameless switch.
 *
 * @param preferences The member's settings as the server resolved them, or nothing.
 * @returns One row per answered kind, in the screen's order.
 */
export const preferenceRows = (
    preferences: PreferencesLike | undefined,
): readonly PreferenceRow[] => {
    const choices = preferences?.choices ?? [];

    return rowOrder.flatMap((kind) => {
        const choice = choices.find((candidate) => candidate.kind === kind);
        if (!choice || typeof choice.enabled !== 'boolean') return [];

        return [{ kind, enabled: choice.enabled }];
    });
};

/** The hours during which the household is left alone. */
export interface QuietHoursLike {
    /** The hour quiet starts. */
    readonly from?: number;
    /** The hour quiet ends. */
    readonly until?: number;
}

/** A quiet window, once it is known to be one. */
export interface QuietWindow {
    /** The hour quiet starts, 0–23. */
    readonly from: number;
    /** The hour quiet ends, 0–23. */
    readonly until: number;
}

/** The last hour of the day, so an hour is 0–23 inclusive. */
const lastHour = 23;

const isWholeHour = (value: number | undefined): value is number =>
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= lastHour;

/**
 * The window currently in force, or nothing when it is not known yet.
 *
 * `HouseholdQuietHours.Current` answers with the household's default when nobody has chosen —
 * 21:00 to 07:00 — so an absent window here means the query has not come back, never that the house
 * has no quiet hours. It resolves to `undefined` rather than to that default: printing 21:00–07:00
 * before the server has said anything would show a setting that may not be the one in force, and a
 * settings screen that guesses is worse than one that waits.
 *
 * @param current The read model, or nothing.
 * @returns The window, or `undefined` when either hour is missing or is not an hour of the day.
 */
export const quietWindowOf = (
    current: QuietHoursLike | undefined,
): QuietWindow | undefined => {
    const from = current?.from;
    const until = current?.until;

    return isWholeHour(from) && isWholeHour(until) ? { from, until } : undefined;
};

/**
 * Whether the window runs past midnight.
 *
 * The ordinary case, because the hours worth protecting are the night — so this is a note beside the
 * read-back rather than a warning. `Covers` on the server reads the window the same way: start
 * inclusive, end exclusive, wrapping when the start is the later hour.
 *
 * @param window The window.
 * @returns True when quiet starts on one day and ends on the next.
 */
export const wrapsMidnight = (window: QuietWindow): boolean => window.from > window.until;

/**
 * An hour of the day, written out.
 *
 * Whole hours in 24-hour form in both languages. Norwegian has no 12-hour clock in ordinary use, and
 * a household reading "9 PM" on one device and "21:00" on another would be reading two settings.
 *
 * @param hour The hour, 0–23.
 * @returns The hour as `HH:00`.
 */
export const formatHour = (hour: number): string => `${String(hour).padStart(2, '0')}:00`;

/** One choice in an hour picker. */
export interface HourChoice {
    /** The hour, 0–23. */
    value: number;
    /** What the option reads as. */
    label: string;
}

/**
 * Every hour of the day, for the two pickers.
 * @returns The twenty-four hours, midnight first.
 */
export const hourChoices = (): HourChoice[] =>
    Array.from({ length: lastHour + 1 }, (_, hour) => ({
        value: hour,
        label: formatHour(hour),
    }));

/**
 * Whether the pickers hold something the household has not saved yet.
 *
 * An affordance for the Save control, not a rule: it stops a parent tapping Save on a window that is
 * already in force and wondering whether anything happened. It says nothing about whether the window
 * is acceptable — `QuietHoursValidator` owns that and answers in the household's language.
 *
 * @param chosen What the pickers currently hold.
 * @param current The window in force, or nothing when it is not known yet.
 * @returns True when saving would change something.
 */
export const hasUnsavedQuietHours = (
    chosen: QuietWindow,
    current: QuietWindow | undefined,
): boolean => !current || chosen.from !== current.from || chosen.until !== current.until;

/**
 * Whether to offer the quiet-hours controls to this member at all.
 *
 * A rendering hint that mirrors `[Roles(Parent, Administrator)]` on the `QuietHours` command, never
 * the authorization: the server refuses a child's request whatever this returns. It exists because
 * the alternative — drawing two pickers and a Save button that always fails — teaches a child that
 * the app is broken rather than that the setting is not hers.
 *
 * `NOTIFICATIONS.md` gives the reason the command is gated in the first place: a child who discovers
 * that turning quiet hours off gets them told about things sooner has been handed the wrong lever.
 *
 * @param role The signed-in member's role.
 * @returns True for a parent or an administrator.
 */
export const mayChooseQuietHours = (role: MemberRole | undefined): boolean =>
    role === MemberRole.parent || role === MemberRole.administrator;
