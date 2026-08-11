import {
    Avatar,
    Button,
    ChoreCard,
    cn,
    EmptyState,
    helperText,
    NoAnswerNotice,
    PageHeader,
    type ButtonSize,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import type { HelpingCard, HelpingMember } from './helpingBoardState';
import { mayClaimNothingStanding } from './helpingBoardState';

/** Props for {@link HelpingBoardView}. */
export interface HelpingBoardViewProps {
    /** Whose board this is — her name and her picture, and nothing else about her. */
    member: HelpingMember;
    /** The work still standing on her board today, in the server's order. */
    standing: readonly HelpingCard[];
    /** Which surface this is being drawn on. */
    surface: SurfaceMode;
    /**
     * Called when the helper says this one is not happening today.
     *
     * The reason this screen exists. `DeclineValidator` admits a parent acting for a child and its
     * remarks call that *"exactly the help a low-capacity day needs"* — and until this view was
     * written, `BoardPage` was the only caller and it only ever sent the signed-in member.
     */
    onDecline: (card: HelpingCard) => void;
    /**
     * Called when the helper says this one is done.
     *
     * `CompleteValidator` admits the same second caller, in as many words: *"a parent legitimately
     * completes on behalf of a young child who is not holding the tablet."* The experience and the
     * kroner land on **her** stream, not the helper's, and nothing on `ChoreCompleted` records that
     * somebody else tapped it — see `and_a_parent_completes_it_on_a_childs_behalf`.
     */
    onComplete: (card: HelpingCard) => void;
    /** Called when the helper goes back to the household screen she came from. */
    onBack: () => void;
    /** What the server said when it refused, in its own words and already localized. */
    problems?: readonly string[];
    /**
     * Whether the board query has come back at least once for this member.
     *
     * ⚠ Not the same question as "are there any cards" — see {@link mayClaimNothingStanding}.
     */
    boardHasAnswered?: boolean;
    /** The house has stopped answering, so what is drawn below may be old or missing. */
    unreachable?: boolean;
    /** Called when the helper asks the screen to try the house again. */
    onTryAgain?: () => void;
}

/**
 * One member's board, as somebody helping with it sees it.
 *
 * ── What this screen is, in one sentence ─────────────────────────────────────────────────────────
 *
 * The work still standing on one person's day, with the two answers that take it off. It is opened
 * by tapping her on `/parent/family`, and it is the second caller's half of `Chores/Decline` and
 * `Chores/Complete` — the half the standing reachability audit recorded as closed because
 * `BoardPage` imports the same two proxies for the member herself.
 *
 * ── Why there is nothing else on it ──────────────────────────────────────────────────────────────
 *
 * ⚠ **The controls are the guard.** Both of them subtract: a card that is answered leaves, and
 * nothing on this screen puts one back. A surface whose every control makes the list shorter cannot
 * become a way of watching how somebody's day is going, however often it is opened — which is a
 * stronger property than any wording, because wording is what gets softened first.
 *
 * So: no done band, no locked teasers, no count, no total, no streak, no level, no progress bar, no
 * yesterday. `helpingBoardState` decides all of it and is specced without a DOM.
 *
 * ── Why the card is not the button here, when it is on her own board ─────────────────────────────
 *
 * ⚠ On `/` the whole `ChoreCard` is the completion control, because for the person doing the work
 * one enormous target is the entire interaction. Here it is deliberately inert and the two answers
 * are ordinary buttons underneath it, for two reasons that only apply to a helper:
 *
 *   • A completion on somebody else's behalf writes experience and kroner onto **her** stream and
 *     there is no undo event in the model. A finger travelling down a list of somebody else's chores
 *     must not be able to pay one of them out by landing low.
 *   • The two answers are weighted equally, which they are not on her own board. There the
 *     completion is the celebration and the decline is deliberately quiet; for a helper neither is a
 *     moment, and drawing one as the loud one would be the screen having an opinion about which
 *     kind of help is better.
 *
 * `«Ikke i dag»` comes first because it is the cheaper mistake — it costs the chore for the rest of
 * today and tomorrow's board is computed fresh — and `«Gjort»` second because it is not undoable.
 * Cheapest mistake nearest the top, the same ordering `CardWithAnswers` argues for its two controls.
 */
export const HelpingBoardView = ({
    member,
    standing,
    surface,
    onDecline,
    onComplete,
    onBack,
    problems = [],
    boardHasAnswered = true,
    unreachable = false,
    onTryAgain,
}: HelpingBoardViewProps) => {
    const kiosk = surface === 'kiosk';
    const help = strings.chores.helping;

    /*
     * Adult sizes. This screen mounts in the parent shell, which refuses a child outright, so the
     * `child` floor does not apply — but it is a standing adult on a wall tablet at the larger step,
     * which is the same reason `parentShellVariantFor` gives the parent screens the wall column.
     */
    const buttonSize: ButtonSize = kiosk ? 'lg' : 'md';
    const cardVariant = kiosk ? 'kiosk' : 'phone';

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader
                title={format(help.title, { name: member.name })}
                subtitle={help.subtitle}
                leading={
                    <Avatar
                        name={member.name}
                        avatar={member.avatar}
                        seed={member.id}
                        size={kiosk ? 'lg' : 'md'}
                    />
                }
                onBack={onBack}
                backLabel={help.back}
            />

            {problems.length > 0 && (
                <ul
                    role='status'
                    className='m-0 flex list-none flex-col gap-1 rounded-home-lg bg-home-overdue-soft px-4 py-3'
                >
                    {problems.map(problem => (
                        <li
                            key={problem}
                            className='text-home-body font-semibold text-home-overdue-ink'
                        >
                            {problem}
                        </li>
                    ))}
                </ul>
            )}

            {unreachable && <NoAnswerNotice onTryAgain={onTryAgain} size={buttonSize} />}

            {/* ⚠ Three conditions, and the rule is in `mayClaimNothingStanding` where it is specced
                rather than inline here. Telling a helper there is nothing to help with is a claim
                about somebody else's day, and an unanswered query says it just as confidently as a
                cleared board does. */}
            {mayClaimNothingStanding({ standing }, { boardHasAnswered, unreachable }) && (
                <EmptyState
                    icon='calendar'
                    title={format(help.nothingStanding, { name: member.name })}
                    description={help.nothingStandingHint}
                    size='md'
                />
            )}

            {standing.map(card => (
                <div key={card.id} className={cn('flex flex-col', kiosk ? 'gap-4' : 'gap-3')}>
                    {/* No `onComplete`, so `ChoreCard` renders the inert form. The two answers are
                        the buttons below, and they are the only way anything leaves this board. */}
                    <ChoreCard
                        title={card.entry.title}
                        unlocksAt={card.entry.unlocksAt}
                        reward={card.reward}
                        experience={card.entry.experience}
                        status='due'
                        variant={cardVariant}
                        busy={card.busy}
                        firstMove={card.firstMove}
                    />

                    <span className='flex flex-wrap items-center gap-3'>
                        {/* The words she reads on her own card, verbatim. A helper saying the same
                            thing the child would have said keeps one vocabulary in the household for
                            one act — and «Ikke i dag» is the phrasing D10 settles on precisely
                            because it names a day rather than a shortfall. */}
                        <Button
                            variant='secondary'
                            size={buttonSize}
                            disabled={card.busy}
                            onClick={() => onDecline(card)}
                            // The visible label is the same two words on every card, so the spoken
                            // one carries the chore AND the person — this screen is the one place in
                            // the app where the answer is about somebody who is not holding it.
                            aria-label={format(help.notTodayAction, {
                                title: card.entry.title,
                                name: member.name,
                            })}
                        >
                            {strings.chores.board.notToday}
                        </Button>

                        <Button
                            variant='secondary'
                            size={buttonSize}
                            disabled={card.busy}
                            iconLeft='check'
                            onClick={() => onComplete(card)}
                            aria-label={format(help.doneAction, {
                                title: card.entry.title,
                                name: member.name,
                            })}
                        >
                            {help.done}
                        </Button>
                    </span>
                </div>
            ))}

            {/* Load-bearing, like `family.notARanking` one screen up: it tells the next person to
                open this file what the screen refuses, so the refusal survives the next good idea. */}
            <p className={helperText}>{help.notAReport}</p>
        </div>
    );
};
