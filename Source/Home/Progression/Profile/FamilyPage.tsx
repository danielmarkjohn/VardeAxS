import { Everyone } from './Profile';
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
 */
export const FamilyPage = () => {
    const [result] = Everyone.use();

    return <FamilyView profiles={result.data} isLoading={result.isPerforming} />;
};
