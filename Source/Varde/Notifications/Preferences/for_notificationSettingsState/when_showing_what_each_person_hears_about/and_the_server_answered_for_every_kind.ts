import { describe, expect, it } from 'vitest';

import { NotificationKind } from '../../../NotificationKind';
import { preferenceRows } from '../../notificationSettingsState';
import { asAChildHears, asAParentHears } from '../given/settings';

describe('when showing what each person hears about and the server answered for every kind', () => {
    it('should draw the switches in the order the household document lists them', () => {
        expect(preferenceRows(asAParentHears()).map((row) => row.kind)).toEqual([
            NotificationKind.choreCompleted,
            NotificationKind.rewardClaimed,
            NotificationKind.rewardSettled,
            NotificationKind.memberJoined,
            NotificationKind.memberSteppedBack,
            NotificationKind.memberRejoined,
            NotificationKind.memberRoleChanged,
            NotificationKind.taskAssigned,
        ]);
    });

    it('should show a parent hearing about everything', () => {
        expect(preferenceRows(asAParentHears()).map((row) => row.enabled)).toEqual([
            true,
            true,
            true,
            true,
            true,
            true,
            true,
            true,
        ]);
    });

    it('should show a child hearing only about themselves and household lifecycle', () => {
        expect(preferenceRows(asAChildHears()).map((row) => row.enabled)).toEqual([
            false,
            false,
            true,
            true,
            true,
            true,
            true,
            true,
        ]);
    });

    it('should keep the order it draws when the server sends the kinds in another one', () => {
        const shuffled = {
            choices: [
                { kind: NotificationKind.memberJoined, enabled: false },
                { kind: NotificationKind.memberRoleChanged, enabled: true },
                { kind: NotificationKind.rewardSettled, enabled: true },
                { kind: NotificationKind.memberRejoined, enabled: false },
                { kind: NotificationKind.choreCompleted, enabled: true },
                { kind: NotificationKind.rewardClaimed, enabled: false },
                { kind: NotificationKind.memberSteppedBack, enabled: true },
                { kind: NotificationKind.taskAssigned, enabled: false },
            ],
        };

        expect(preferenceRows(shuffled)).toEqual([
            { kind: NotificationKind.choreCompleted, enabled: true },
            { kind: NotificationKind.rewardClaimed, enabled: false },
            { kind: NotificationKind.rewardSettled, enabled: true },
            { kind: NotificationKind.memberJoined, enabled: false },
            { kind: NotificationKind.memberSteppedBack, enabled: true },
            { kind: NotificationKind.memberRejoined, enabled: false },
            { kind: NotificationKind.memberRoleChanged, enabled: true },
            { kind: NotificationKind.taskAssigned, enabled: false },
        ]);
    });
});
