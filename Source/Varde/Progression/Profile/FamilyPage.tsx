import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import { parentPathToHelping } from '../../appShellState';
import { Everyone, type MemberProfile } from './Profile';
import { FamilyView } from './FamilyView';

/**
 * The household overview container.
 *
 * `Everyone` is a snapshot query — level, streak and balance are computed from stored totals at
 * query time rather than projected — so this screen shows the standing as of the moment it opened.
 * That is the honest reading for a parent glancing at it, and it is why there is no live refresh
 * loop here: a household overview that ticks upward while being read invites watching it.
 *
 * The order comes from the server (role, then name) and is passed through untouched. See
 * `familyPageState.ts` — this screen is not a leaderboard.
 *
 * ⚠ **The one navigation it owns goes to a member's helping board**, which is the second admitted
 * caller of `Chores/Decline` and `Chores/Complete`. `parentPathToHelping` is absolute for the reason
 * every path out of a shell is: a relative target here would resolve against `/parent/family` and
 * match nothing.
 */
export const FamilyPage = () => {
    const [result] = Everyone.use();
    const navigate = useNavigate();

    const onHelp = useCallback(
        (profile: MemberProfile) => navigate(parentPathToHelping(profile.memberId.toString())),
        [navigate]
    );

    return (
        <FamilyView profiles={result.data} isLoading={result.isPerforming} onHelp={onHelp} />
    );
};
