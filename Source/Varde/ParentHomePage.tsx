import type { Guid } from '@cratis/fundamentals';
import { useNavigate } from 'react-router-dom';

import { useLocale } from 'Locales/useLocale';

import { ParentHomeView } from './ParentHomeView';
import { buildParentHome } from './parentHomeState';
import { ForMember as TasksForMember } from './Planning/Tasks/Board/Board';
import { Outstanding } from './Rewards/Queue/Queue';
import { parentPathTo, parentPaths } from './appShellState';

/*
 * Where each row leads.
 *
 * ⚠ All three are absolute, and none of them may become relative. A relative destination inside the
 * parent shell resolves against the current location rather than the shell's mount path — see
 * `parentPathTo`, which is where that was measured and what it cost.
 *
 * The two parent destinations go through `parentPathTo` so a renamed segment moves them both. The
 * inbox is written out because it is in the OTHER shell: decision D13 puts it on `/house/inbox` —
 * being told what happened is not administration — and keeps the two shells' routing tables
 * independent, so the parent home reaches it the way `AgendaPage` reaches a calendar event, by
 * writing the path rather than importing the household shell's constants.
 */
const payoutsPath = parentPathTo(parentPaths.payouts);
const tasksPath = parentPathTo(parentPaths.tasks);
const inboxPath = '/house/inbox';

/** Props for {@link ParentHomePage}. */
export interface ParentHomePageProps {
    /** The signed-in member, from the shell that already established who that is. */
    memberId: Guid;
    /**
     * How many notices are waiting.
     *
     * ⚠ Passed in rather than queried. `AppShell` already reads `CountForMember` for the badge on
     * the Home pill, and two components calling it on one page leaves one of them holding the
     * default value — measured, with the badge disappearing while this screen showed the number.
     * One query, one number, so the badge and the row can never disagree.
     */
    unreadCount: number;
}

/**
 * The screen a parent lands on.
 *
 * Two snapshot queries plus a number from the shell, rather than one composed view on the server,
 * and that is a deliberate non-decision: a `ParentHomeSummary` read model would be a fourth place
 * that knows what a parent owes, and the composition it would perform is `buildParentHome` —
 * a pure function with its own specs. Adding the slice is a design decision to raise, not a
 * tidy-up to perform.
 *
 * ⚠ `ForMember` here is Planning's, not Notifications'. Two slices export a query of that name; the
 * import path is what tells them apart, and the alias is so a reader does not have to check. It is
 * also deliberately `ForMember` and not `ForHousehold` — see the note at the top of
 * `parentHomeState.ts`.
 */
export const ParentHomePage = ({ memberId, unreadCount }: ParentHomePageProps) => {
    const { locale } = useLocale();
    const navigate = useNavigate();

    const [owed] = Outstanding.use();
    const [tasks] = TasksForMember.use({ memberId });

    const home = buildParentHome({
        owed: owed.data,
        unread: unreadCount,
        tasks: tasks.data,
    });

    return (
        <ParentHomeView
            home={home}
            locale={locale}
            isLoading={owed.isPerforming || tasks.isPerforming}
            onOpenPayouts={() => navigate(payoutsPath)}
            onOpenInbox={() => navigate(inboxPath)}
            onOpenTasks={() => navigate(tasksPath)}
        />
    );
};
