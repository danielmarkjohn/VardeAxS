import { Guid } from '@cratis/fundamentals';

import { MemberRole } from '../../../../Household/MemberRole';
import type { MemberProfile } from '../../Profile';

/**
 * A member's standing with everything filled in, so a spec states only what it is about.
 *
 * A plain object rather than a constructed `MemberProfile`: the read model is data-only, so an
 * object literal satisfies it structurally.
 */
export const aProfile = (overrides: Partial<MemberProfile> = {}): MemberProfile => ({
    memberId: Guid.parse('00000000-0000-0000-0000-000000000001'),
    name: 'Emily',
    avatar: 'fox',
    role: MemberRole.child,
    level: 6,
    totalExperience: 1000,
    experienceIntoLevel: 60,
    experienceForNextLevel: 240,
    progressThroughLevel: 0.25,
    streak: 6,
    choresDoneToday: 3,
    totalEarned: 210,
    totalPaidOut: 198,
    owed: 12,
    /*
     * The backdrop is a member in the levelling game with the streak switched off, because that is
     * what the app hands somebody who has never changed a setting. A spec about a member who has
     * taken the streak on, or who has left the game, says so with an override — which is the point:
     * what varies is what the spec is about.
     */
    showsLevels: true,
    showsStreak: false,
    /*
     * On, like the streak is off: both are what `Presentation.Default` hands a member who has never
     * changed anything, and a backdrop that did not match the app's own defaults would make every
     * spec here an argument about a member nobody is.
     */
    showsMoneyWaiting: true,
    ...overrides,
});
