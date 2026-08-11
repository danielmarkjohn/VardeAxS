import { useState } from 'react';
import type { Guid } from '@cratis/fundamentals';
import { useNavigate } from 'react-router-dom';

import { useLocale } from 'Locales/useLocale';

import { useQueryReach } from './useQueryReach';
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
    /**
     * Whether the count above is an answer rather than the `?? 0` standing in for one.
     *
     * ⚠ Without this the two are the same number, and the home reads "nobody could ask" as "nothing
     * is waiting" — the row is simply not drawn. It has to travel from the shell because the query
     * lives there: one query, one number, so the badge and the row can never disagree.
     */
    unreadHasAnswered: boolean;
    /** Asks the shell to re-perform the count, since the query is the shell's. */
    onRefreshUnread: () => void;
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
export const ParentHomePage = ({
    memberId,
    unreadCount,
    unreadHasAnswered,
    onRefreshUnread,
}: ParentHomePageProps) => {
    const { locale } = useLocale();
    const navigate = useNavigate();

    const [owed, refreshOwed] = Outstanding.use();
    const [tasks, refreshTasks] = TasksForMember.use({ memberId });

    const home = buildParentHome({
        owed: owed.data,
        unread: unreadCount,
        tasks: tasks.data,
    });

    /*
     * ── Why all three are watched, and why this screen was the dangerous one ──────────────────────
     *
     * ⚠ **The unread query was missing from this expression, and its absence was the defect.** It is
     * the shell's query, so the page saw only a number — and `?? 0` made a dead query and an empty
     * inbox the same number. `isLoading` was `owed.isPerforming || tasks.isPerforming`, so with only
     * the inbox route blocked the page believed everything had answered.
     *
     * ⚠ **And this screen's design is what made that invisible rather than merely wrong.** A row with
     * nothing in it is not drawn — the right rule, and it makes a failed query and a closed loop
     * pixel-identical. Measured in a browser with only `count-for-member` blocked: the money row drew
     * 75 kr as normal, the «42 varsler venter» row and its badge were gone, and there was no spinner,
     * no notice and no error anywhere. Permanent. A parent reads that as an empty inbox.
     *
     * So a partial failure has to be *sayable* here, which is why the notice below is drawn beside
     * the rows rather than instead of them: the honest statement is "here is what I know, and one of
     * these three I could not ask about", not a whole-page error over data that did arrive.
     */
    const waiting = owed.isPerforming || tasks.isPerforming || !unreadHasAnswered;
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(waiting, undefined, `${memberId.toString()}:${attempt}`);

    const onTryAgain = () => {
        setAttempt(previous => previous + 1);
        void refreshOwed();
        void refreshTasks({ memberId });
        onRefreshUnread();
    };

    return (
        <ParentHomeView
            home={home}
            locale={locale}
            isLoading={reach === 'waiting'}
            unreachable={reach === 'unreachable'}
            onTryAgain={onTryAgain}
            onOpenPayouts={() => navigate(payoutsPath)}
            onOpenInbox={() => navigate(inboxPath)}
            onOpenTasks={() => navigate(tasksPath)}
        />
    );
};
