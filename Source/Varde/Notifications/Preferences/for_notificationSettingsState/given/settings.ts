import { NotificationKind } from '../../../NotificationKind';
import type { PreferencesLike, QuietHoursLike } from '../../notificationSettingsState';

/*
 * Builders for the notification settings specs.
 *
 * `MemberNotificationPreferences.ForMember` answers with every kind and the value currently in
 * force, so the ordinary case a spec should build is a complete set — the partial ones are the
 * interesting exceptions, and each of those spells out what it is missing.
 */

/**
 * What the server answers for a member who has said nothing, with the parent defaults in force.
 * @param overrides Anything the spec is actually about.
 * @returns The preferences.
 */
export const asAParentHears = (
    overrides: Partial<PreferencesLike> = {},
): PreferencesLike => ({
    choices: [
        { kind: NotificationKind.choreCompleted, enabled: true },
        { kind: NotificationKind.rewardClaimed, enabled: true },
        { kind: NotificationKind.rewardSettled, enabled: true },
        { kind: NotificationKind.memberJoined, enabled: true },
        { kind: NotificationKind.memberSteppedBack, enabled: true },
        { kind: NotificationKind.memberRejoined, enabled: true },
        { kind: NotificationKind.memberRoleChanged, enabled: true },
        { kind: NotificationKind.taskAssigned, enabled: true },
    ],
    ...overrides,
});

/**
 * What the server answers for a child who has said nothing.
 * @param overrides Anything the spec is actually about.
 * @returns The preferences.
 */
export const asAChildHears = (
    overrides: Partial<PreferencesLike> = {},
): PreferencesLike => ({
    choices: [
        { kind: NotificationKind.choreCompleted, enabled: false },
        { kind: NotificationKind.rewardClaimed, enabled: false },
        { kind: NotificationKind.rewardSettled, enabled: true },
        { kind: NotificationKind.memberJoined, enabled: true },
        { kind: NotificationKind.memberSteppedBack, enabled: true },
        { kind: NotificationKind.memberRejoined, enabled: true },
        { kind: NotificationKind.memberRoleChanged, enabled: true },
        { kind: NotificationKind.taskAssigned, enabled: true },
    ],
    ...overrides,
});

/** The window this household has out of the box: quiet from nine in the evening until seven. */
export const theDefaultNight: QuietHoursLike = { from: 21, until: 7 };
