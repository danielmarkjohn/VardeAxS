import { describe, expect, it } from 'vitest';

import { NotificationKind } from '../../../NotificationKind';
import { preferenceRows } from '../../notificationSettingsState';
import { asAParentHears } from '../given/settings';

describe('when showing what each person hears about and a kind came back unanswered', () => {
    it('should leave the row out rather than drawing a switch it cannot vouch for', () => {
        const missingSettlements = asAParentHears({
            choices: [
                { kind: NotificationKind.choreCompleted, enabled: true },
                { kind: NotificationKind.rewardClaimed, enabled: true },
                { kind: NotificationKind.memberJoined, enabled: true },
            ],
        });

        expect(preferenceRows(missingSettlements).map(row => row.kind)).toEqual([
            NotificationKind.choreCompleted,
            NotificationKind.rewardClaimed,
            NotificationKind.memberJoined,
        ]);
    });

    it('should draw nothing at all before the query has answered', () => {
        expect(preferenceRows(undefined)).toEqual([]);
        expect(preferenceRows({})).toEqual([]);
    });

    it('should never draw a switch for the enum member no reducer can produce', () => {
        const withNothingKind = { choices: [{ kind: NotificationKind.none, enabled: true }] };

        expect(preferenceRows(withNothingKind)).toEqual([]);
    });
});
