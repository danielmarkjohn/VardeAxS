import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { PageHeader } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { eventDetailPathTo } from '../../houseShellState';
import { Everyone } from '../../Progression/Profile/Profile';
import { UpcomingPanel } from './UpcomingPanel';

/**
 * How far ahead the screen looks.
 *
 * A fortnight, which is the span at which "coming up" starts saying something the agenda one pill
 * away does not. `AgendaPage` covers seven days; anything shorter here would be the same screen
 * drawn flat. `Horizon.MaximumDays` is 90 and this is nowhere near it — a list long enough to
 * scroll past is a list nobody reads to the end of, and the far end of a 90-day window is not
 * information a household acts on.
 */
const upcomingDays = 14;

/**
 * What is coming up — the route at `/house/upcoming`.
 *
 * {@link UpcomingPanel} was built, specified and mounted nowhere; this is the container that gives
 * it a door. Thin on purpose: the panel owns its own two queries, so all this supplies is the member
 * list, the surface and somewhere for a tap to go.
 *
 * ⚠ **The household's list, with no mine/household toggle, and that is deliberate.** `AgendaPage`
 * already carries that toggle over the week. A second one a pill away, over a different span, is how
 * two screens come to disagree about what "mine" means — and in a shell whose whole argument is that
 * the week belongs to the family (decision D13), the shared list is the honest default. The panel
 * still takes a `memberId` for the phone layout `CALENDAR.md` §3 anticipates; nothing here passes
 * one.
 *
 * The member list comes from `Progression`'s `Everyone` rather than `Household`'s `AllMembers`; an
 * empty list here degrades to no avatar rather than to the wrong one.
 *
 * ⚠ The reason this used to give — *"every observable query currently resolves empty"* — has not been
 * true since 2026-08-10 and was already false when it was written. See `AgendaPage` for the
 * measurement and for why the wrong reason travelled further than the right one.
 */
export const UpcomingPage = () => {
    const { surface } = useSurfaceMode();
    const navigate = useNavigate();

    const [profiles] = Everyone.use();

    const members = useMemo(
        () =>
            (profiles.data ?? []).map(profile => ({
                memberId: profile.memberId,
                name: profile.name,
                avatar: profile.avatar,
            })),
        [profiles.data]
    );

    return (
        <div className='flex flex-col gap-4'>
            <PageHeader title={strings.calendar.upcoming.title} />

            {/* `'upcoming'` so back returns to the long view. Before the origin existed this was
                the second of the two screens whose entries sent the reader to the week grid — and
                the long view is the one place an entry three weeks out is visible at all, so being
                dropped on this week was the least useful answer available. */}
            <UpcomingPanel
                days={upcomingDays}
                members={members}
                surface={surface}
                showTitle={false}
                onOpenEvent={eventId => navigate(eventDetailPathTo(eventId, 'upcoming'))}
            />
        </div>
    );
};
