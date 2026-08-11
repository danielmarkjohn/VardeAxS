import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Guid } from '@cratis/fundamentals';
import { EmptyState } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { parentPathTo, parentPaths } from '../../appShellState';
import { commandProblemsOrFallback } from '../../commandProblems';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useQueryReach } from '../../useQueryReach';
import { Complete } from '../Complete/Complete';
import { Decline } from '../Decline/Decline';
import { ForMember as BoardForMember } from './Board';
import {
    buildHelpingBoard,
    helpingGate,
    memberBeingHelped,
    type HelpingCard,
    type HelpingMember,
    type HelpingSignals,
} from './helpingBoardState';
import { HelpingBoardView } from './HelpingBoardView';

/** Adds an id to a signal list without duplicating it. */
const including = (ids: readonly string[] | undefined, id: string): string[] =>
    (ids ?? []).includes(id) ? [...(ids ?? [])] : [...(ids ?? []), id];

/** Removes an id from a signal list. */
const excluding = (ids: readonly string[] | undefined, id: string): string[] =>
    (ids ?? []).filter(candidate => candidate !== id);

/**
 * The way in to helping with somebody else's board.
 *
 * Mounted at `/parent/helping/:memberId` in the parent shell, and reached by tapping a member on
 * `/parent/family`. It is the **second admitted caller** of `Chores/Decline` and `Chores/Complete` —
 * the parent acting for a child who is not holding the tablet — and until it existed that caller had
 * no screen anywhere in the application while the standing audit recorded both commands as reachable,
 * because `BoardPage` imports the same two proxies for the member herself.
 *
 * ── Which shell, and why it is not the household one ─────────────────────────────────────────────
 *
 * The parent shell, which refuses a child outright before any route's own `requires` is consulted.
 * That is the *usability* half: the server is the authority, and `DeclineValidator` and
 * `CompleteValidator` both refuse a sibling by name — `and_a_sibling_tries_to_clear_someone_elses_board`
 * and `and_a_child_claims_a_chore_someone_else_did` are the specs, and both were watched going red
 * against a validator that admitted everybody. So a child who forces this URL gets the shell's
 * refusal, and a child who forces the HTTP call gets the validator's.
 *
 * ⚠ **The query is a different question and its answer is deliberately open.** `Board.ForMember` is
 * `[Roles(Child, Parent, Administrator)]` and its remarks say so in as many words — *"Anyone in the
 * household can read anyone's board… a board carries no credential and no money balance"* — so no
 * session guard was added to it. Reading is shared; **subtracting** is what the two validators gate,
 * and that is the right seam: the sibling this screen must not become a tool for cannot decline or
 * complete anything, whatever he can read.
 *
 * ── Why the household list rather than her profile ───────────────────────────────────────────────
 *
 * `AllMembers` carries a name, a picture and a role. `Progression/Profile.ForMember` would carry her
 * level, her streak and what she is owed — figures this screen refuses to draw, and the surest way
 * not to draw a figure is not to have it. See {@link HelpingMember}.
 */
export const HelpingBoardPage = () => {
    const { memberId = '' } = useParams<{ memberId: string }>();
    const navigate = useNavigate();

    const [members] = AllMembers.use();

    const member = useMemo(
        () => memberBeingHelped(members.data, memberId),
        [members.data, memberId]
    );

    const gate = helpingGate({
        householdHasAnswered: members.hasData,
        memberIsInTheHousehold: member !== undefined,
    });

    const onBack = useCallback(
        // ⚠ `parentPathTo`, never a bare segment. A relative target inside a descendant `<Routes>`
        // resolves against the current location, which on this screen ends in a member id.
        () => navigate(parentPathTo(parentPaths.family)),
        [navigate]
    );

    if (gate !== 'board' || !member) {
        return gate === 'waiting' ? (
            <EmptyState icon='clock' title={strings.parent.shared.loading} headingLevel='h1' />
        ) : (
            <EmptyState
                icon='users'
                title={strings.chores.helping.unknownMember.title}
                description={strings.chores.helping.unknownMember.description}
                headingLevel='h1'
            />
        );
    }

    return <HelpingBoardFor member={member} onBack={onBack} />;
};

/**
 * Her board, once the household has said who she is.
 *
 * Split out of {@link HelpingBoardPage} so the board query, the two commands and their signals sit
 * **below** the gate's early returns — the same reason `SignedInShell` is a second component in
 * `AppShell.tsx`. A query keyed on a member, called above a branch that can return without reaching
 * it, changes hook order between renders.
 */
const HelpingBoardFor = ({
    member,
    onBack,
}: {
    member: HelpingMember;
    onBack: () => void;
}) => {
    const { surface } = useSurfaceMode();

    // Safe: `member.id` is a `Guid` the household list already parsed, rendered back to a string by
    // `memberBeingHelped`. Nothing hand-typed reaches here — the gate above turned an id nobody in
    // the house has into the "no such member" screen.
    const memberId = useMemo(() => Guid.parse(member.id), [member.id]);

    const [board, refreshBoard] = BoardForMember.use({ memberId });

    /*
     * ⚠ The third element is `clear`, and it is not optional on either command. `useCommand` memoizes
     * ONE instance for the life of the screen and `buildPayload` sends every declared property
     * whatever its dirty state, so a handler that skipped an assignment would quietly answer for
     * whichever chore was answered last — on a screen where the payload also names somebody else's
     * board. Clearing after every round trip turns that into a loud client-side "choreId is
     * required" instead.
     */
    const [decline, , clearDecline] = Decline.use();
    const [complete, , clearComplete] = Complete.use();

    const [signals, setSignals] = useState<HelpingSignals>({});
    const [problems, setProblems] = useState<readonly string[]>([]);

    // `useQuery` hands back a fresh `perform` closure on every render, so it is held in a ref rather
    // than in a dependency array.
    const refresh = useRef(refreshBoard);
    refresh.current = refreshBoard;

    /*
     * Whether the board query has ever come back for THIS member.
     *
     * ⚠ Nothing else can answer that. `BoardEntry.ForMember`'s default is `[]`, so a query that has
     * not answered and a board with nothing left on it are the same array — and the sentence this
     * gates says there is nothing to help with, to somebody who came here to help. See
     * `mayClaimNothingStanding`.
     */
    const memberKey = member.id;
    const answeredFor = useRef<string | undefined>(undefined);
    if (!board.isPerforming) answeredFor.current = memberKey;
    const boardHasAnswered = answeredFor.current === memberKey;

    /*
     * ⚠ The wait key is what makes the *Try again* below work while the house is still down. The tap
     * re-performs a query that is still out, so `board.isPerforming` never goes false across it, and
     * without a key naming this wait the notice would redraw in the frame it was cleared. The member
     * is in the key beside the attempt because this screen is switched from one child to another
     * without unmounting — `memberKey` is the same value the answered-for ref keys on.
     */
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(board.isPerforming, undefined, `${memberKey}:${attempt}`);

    /*
     * ── «Ikke i dag», on her behalf ──────────────────────────────────────────────────────────────
     *
     * Optimistic, exactly as it is on her own board and for the same reason: the projection behind
     * `MemberSetAside` is eventually consistent, so the refresh that follows frequently still carries
     * the card. A refusal that arrives late is a refusal that was not believed — and a helper who
     * cannot tell whether the demand came off will tap again.
     *
     * Nothing is counted and nothing is announced. `ChoreSetAsideForToday` moves no experience, no
     * money and no total, so there is nothing else on this screen to refresh.
     */
    const onDecline = useCallback(
        async (card: HelpingCard) => {
            setProblems([]);
            setSignals(current => ({ ...current, answered: including(current.answered, card.id) }));

            decline.choreId = card.entry.choreId;
            decline.memberId = memberId;
            const result = await decline.execute();
            clearDecline();

            if (!result.isSuccess) {
                // The card comes back. The server never heard the refusal, so leaving it off would
                // tell a parent she had cleared something that is still on a child's board tomorrow.
                setSignals(current => ({
                    ...current,
                    answered: excluding(current.answered, card.id),
                }));
                setProblems(
                    commandProblemsOrFallback(
                        result.validationResults.map(rejection => rejection.message),
                        result.exceptionMessages,
                        strings.chores.helping.declineFailed
                    )
                );
                return;
            }

            await refresh.current({ memberId });
        },
        [clearDecline, decline, memberId]
    );

    /*
     * ── «Gjort», on her behalf ───────────────────────────────────────────────────────────────────
     *
     * ⚠ **Not optimistic, and the asymmetry with the decline above is the decision.** A decline
     * carries no rule that can refuse it, by design; a completion carries three — already done today,
     * already done by another for shared work, and the chore having been retired — and every one of
     * them arrives as authored, localized copy that this screen has to show. Removing the card first
     * would mean putting it back a moment later underneath a sentence explaining why, which is the
     * one interaction a helper reads as the app losing track.
     *
     * So the card stays where it is with its disc spinning, and leaves when the server says it did.
     * The experience and the kroner land on **her** stream: `Complete` keys on the member in the
     * payload, and nothing on `ChoreCompleted` records that somebody else tapped it.
     */
    const onComplete = useCallback(
        async (card: HelpingCard) => {
            setProblems([]);
            setSignals(current => ({ ...current, busy: card.id }));

            complete.choreId = card.entry.choreId;
            complete.memberId = memberId;
            const result = await complete.execute();
            clearComplete();

            setSignals(current => ({
                ...current,
                busy: current.busy === card.id ? undefined : current.busy,
            }));

            if (!result.isSuccess) {
                setProblems(
                    commandProblemsOrFallback(
                        result.validationResults.map(rejection => rejection.message),
                        result.exceptionMessages,
                        strings.chores.helping.completionFailed
                    )
                );
                return;
            }

            setSignals(current => ({ ...current, answered: including(current.answered, card.id) }));
            await refresh.current({ memberId });
        },
        [clearComplete, complete, memberId]
    );

    const onTryAgain = useCallback(() => {
        setAttempt(previous => previous + 1);
        void refresh.current({ memberId });
    }, [memberId]);

    const helping = useMemo(() => buildHelpingBoard(board.data, signals), [board.data, signals]);

    return (
        <HelpingBoardView
            member={member}
            standing={helping.standing}
            surface={surface}
            onDecline={card => void onDecline(card)}
            onComplete={card => void onComplete(card)}
            onBack={onBack}
            problems={problems}
            boardHasAnswered={boardHasAnswered}
            unreachable={reach === 'unreachable'}
            onTryAgain={onTryAgain}
        />
    );
};
