import { Fragment, useId, useState, type ReactNode } from 'react';

import {
    Avatar,
    Button,
    ChoreCard,
    CoinAmount,
    cn,
    EmptyState,
    LevelBadge,
    NoAnswerNotice,
    PageShell,
    pressable,
    StreakFlame,
    transitionBase,
    XpBar,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { isParent } from '../../appShellState';
import { PeriodBanner, usePeriodBanner } from '../../Household/Periods/Today/PeriodBanner';
import { levelProgressOf } from '../../Progression/Profile/profileState';
import type { MemberProfile } from '../../Progression/Profile/Profile';
import type { BoardCard, BoardGroups, ChoreGuidance } from './boardState';
import { boardChrome, guidanceIsOpen, isBoardBare, isDayComplete, totalsFor } from './boardState';

/** Props for {@link BoardView}. */
export interface BoardViewProps {
    /** The member's standing — everything above the fold comes from here. */
    profile: MemberProfile;
    /** Today's chores, already sorted into bands by `buildBoard` and cut to her cap by `capBoard`. */
    groups: BoardGroups;
    /**
     * Whether there is more of today's board than is being drawn.
     *
     * ⚠ A boolean, and it must stay one. The control it draws says that the board continues and
     * never how far — a number there is «du har 4 igjen», which is a backlog, and this board has
     * none. See `capBoard`.
     */
    hasMore: boolean;
    /** Called when the member asks for the rest of today's board. */
    onShowEverything: () => void;
    /**
     * Whether a card's disclosure starts open, from the member's own `StepVisibility`.
     *
     * Only `Always` sets this. `Never` never reaches the browser at all — the server sends no steps
     * — and `OnTap` is the default a card has always had.
     */
    guidanceOpensByDefault: boolean;
    /** Which surface this is being drawn on. Only the sizes differ; the layout does not. */
    surface: SurfaceMode;
    /** Play the level-badge pop and show the "Level 7!" line. */
    levellingUp: boolean;
    /** Called when a card is tapped. */
    onComplete: (card: BoardCard) => void;
    /**
     * Called when the member says «Ikke i dag» about a chore.
     *
     * Drawn on every card whose `canDecline` is set, for whoever the board belongs to. There is no
     * role test here and there must not be one: the command allows a Child, a Parent and an
     * Administrator, and a parent clearing a child's board on a hard day is the app doing its job.
     */
    onDecline: (card: BoardCard) => void;
    /** Called when the member taps her own face. */
    onOpenProfile: () => void;
    /** Called when the member goes looking for something to spend on. */
    onOpenRewards: () => void;
    /**
     * Called when a parent leaves for the parent surfaces.
     *
     * The control is drawn only for a parent or an administrator. Parents do chores too — that is
     * what makes it a family board — so a parent's board IS this screen, with one extra way out of
     * it. A child never sees the control at all, which is a kinder gate than a screen that refuses
     * her after she taps.
     */
    onOpenParentScreens: () => void;
    /** Called when the member taps "I am done". */
    onSignOut: () => void;
    /** A completion that came back rejected, in words. */
    error?: string;
    /**
     * The house has stopped answering, so what is drawn below may be old or missing.
     *
     * Distinct from {@link error}, and the two can be true at once. `error` is a verdict the server
     * gave about one tap; this is the absence of any verdict at all, about the whole screen. See
     * `queryReachState.ts` for why the app cannot tell that apart from success without a clock.
     */
    unreachable?: boolean;
    /** Called when the member asks the board to try the house again. */
    onTryAgain?: () => void;
}

/**
 * The child's daily board.
 *
 * Presentational and total: everything it draws is a function of its props, so the whole screen can
 * be reasoned about — and eventually rendered in a spec — without a server, a timer or a command.
 * The timers that stage the celebration live in `BoardPage`; the rules that decide what a card *is*
 * live in `boardState`.
 *
 * The layout follows UX.md → Child board: **the header is the reward and the body is the work.**
 * Level, experience and money sit above the fold and are always visible; the cards are below them.
 * Done chores sink under a divider rather than disappearing, because seeing what she has already
 * done is most of the reward, and a card that vanishes reads as "that did not count".
 */
export const BoardView = ({
    profile,
    groups,
    hasMore,
    onShowEverything,
    guidanceOpensByDefault,
    surface,
    levellingUp,
    onComplete,
    onDecline,
    onOpenProfile,
    onOpenRewards,
    onOpenParentScreens,
    onSignOut,
    error,
    unreachable = false,
    onTryAgain,
}: BoardViewProps) => {
    const kiosk = surface === 'kiosk';
    const progress = levelProgressOf(profile);
    const totals = totalsFor(groups.done);
    const dayComplete = isDayComplete(groups);
    const bare = isBoardBare(groups);
    const chrome = boardChrome(profile);

    /*
     * ── Why the board is empty, when it is empty for a reason ────────────────────────────────────
     *
     * `BoardEntry.ForMember` returns nothing at all when the household has declared that it is away,
     * and nothing on the wire says so — the emptiness is the whole of the message. An empty board
     * with no explanation reads as a broken board, and the child standing in front of it has no way
     * to tell the difference.
     *
     * ⚠ **Only `Borte` reaches here.** A holiday at home leaves this board completely untouched, so
     * `bannerFor` returns nothing for it on this surface: the house is still here and so is the
     * washing-up, and a banner over a full board would be explaining away work that is still on it.
     * That decision is in `periodBannerState`, where it is specced, and not in the condition below.
     */
    const period = usePeriodBanner('board');

    /** Every control a child touches is `child` at the smallest, `kiosk` at arm's length. */
    const buttonSize = kiosk ? 'kiosk' : 'child';
    const cardVariant = kiosk ? 'kiosk' : 'phone';

    const levelsToGo = (levels: number): string =>
        levels === 1
            ? strings.chores.board.oneLevelToGo
            : format(strings.chores.board.levelsToGo, { levels });

    const renderChore = (card: BoardCard) => (
        <ChoreCard
            title={card.entry.title}
            unlocksAt={card.entry.unlocksAt}
            reward={card.reward}
            experience={card.entry.experience}
            status={card.status}
            variant={cardVariant}
            busy={card.busy}
            celebrating={card.celebrating}
            // The one part of a description that goes INSIDE the card, because somebody stuck at
            // the start of a job will not open a disclosure to find out where to start. `ChoreCard`
            // draws it and folds it into the card's accessible name, and stops drawing it once the
            // chore is done or still locked.
            firstMove={card.firstMove}
            lockedReason={card.status === 'locked' ? levelsToGo(card.levelsUntilUnlocked) : undefined}
            onComplete={card.status === 'due' ? () => onComplete(card) : undefined}
            // A rejected completion shakes and stays exactly where it was. A chore that vanished
            // and came back would be worse than one that never moved.
            className={card.failed ? 'animate-home-shake' : undefined}
        />
    );

    /* A card that offers an answer or an explanation gets a footer; see {@link CardWithAnswers}. */
    const renderCard = (card: BoardCard) =>
        card.canDecline || card.guidance ? (
            <CardWithAnswers
                key={card.id}
                card={card}
                kiosk={kiosk}
                buttonSize={buttonSize}
                opensByDefault={guidanceOpensByDefault}
                onDecline={onDecline}
            >
                {renderChore(card)}
            </CardWithAnswers>
        ) : (
            <Fragment key={card.id}>{renderChore(card)}</Fragment>
        );

    return (
        <PageShell variant={surface} drift={kiosk} contentClassName='gap-6'>
            <header className='flex flex-col gap-4'>
                {/* Wraps rather than shrinks. On a narrow phone the streak and the money drop to a
                    second line intact; nothing in the header is ever squeezed to unreadable. */}
                <div className='flex flex-wrap items-center gap-4'>
                    <button
                        type='button'
                        onClick={onOpenProfile}
                        aria-label={strings.chores.board.openProfile}
                        className={cn(
                            'rounded-home-pill',
                            transitionBase,
                            pressable,
                            'home-focus-ring'
                        )}
                    >
                        <Avatar
                            name={profile.name}
                            avatar={profile.avatar}
                            seed={profile.memberId.toString()}
                            size={kiosk ? 'xl' : 'lg'}
                        />
                    </button>

                    <h1
                        className={cn(
                            'min-w-0 flex-1 truncate font-bold text-home-text-primary',
                            kiosk ? 'text-home-display' : 'text-home-title-l'
                        )}
                    >
                        {format(strings.chores.board.greeting, { name: profile.name })}
                    </h1>

                    <span className='flex items-center gap-3'>
                        {/* ⚠ Gated on the preference, never on the number. The server already zeroes
                            `streak` for a member who has the streak switched off, so drawing from
                            the number alone puts a permanently cold flame above the fold on the
                            wall tablet — advertising the one mechanic she declined, every morning,
                            on the screen she cannot avoid. D11 makes the game declinable; a cold
                            flame is the decline rendered as a deficit. */}
                        {chrome.showsFlame && (
                            <StreakFlame days={profile.streak} size={kiosk ? 'kiosk' : 'md'} />
                        )}

                        {/* Only when there is something to wait for. A dashed zero is a reminder
                            that nothing has been earned, which is not a thing this app says. */}
                        {profile.owed > 0 && (
                            <CoinAmount
                                amount={profile.owed}
                                tone='pending'
                                size={kiosk ? 'xl' : 'lg'}
                            />
                        )}
                    </span>

                    {chrome.showsLadder && (
                        <LevelBadge
                            level={progress.level}
                            size={kiosk ? 'kiosk' : 'md'}
                            celebrating={levellingUp}
                        />
                    )}
                </div>

                {/* Same rule as the flame. With `ShowLevels` off, D11's ruling is that everything
                    unlocks and the ladder stops being the shape of her day — so a badge reading
                    "Level 1" and a bar at 0% are not a smaller version of the game, they are a
                    scoreboard for a game she is not playing. `ProfilePage` and `FamilyView` have
                    always gated these; this screen is the one that did not, and it is the one she
                    looks at. */}
                {chrome.showsLadder && (
                    <XpBar
                        progress={progress.progress}
                        level={progress.level}
                        xpToNextLevel={progress.atMaxLevel ? undefined : progress.xpToNextLevel}
                        atMaxLevel={progress.atMaxLevel}
                        size={kiosk ? 'kiosk' : 'md'}
                        animated={levellingUp}
                    />
                )}

                {/* The second beat of a level-up: one gold line, no modal, nothing to dismiss.
                    Silent for a member with levels off — announcing a level to someone who has
                    hidden levels is the game reaching around its own off switch. */}
                {chrome.showsLadder && levellingUp && (
                    <p className='animate-home-fade-in text-home-title-s font-bold text-home-coin-ink'>
                        {format(strings.chores.board.levelUp, { level: progress.level })}
                    </p>
                )}

                {error && (
                    <p
                        role='status'
                        className='rounded-home-lg bg-home-overdue-soft px-4 py-3 text-home-body font-semibold text-home-overdue-ink'
                    >
                        {error}
                    </p>
                )}

                {/* Under the failure line rather than over it: a message about the tap she just
                    made comes before a message about the house, and the order is fixed so the
                    board never rearranges itself around which of the two happens to be showing. */}
                {unreachable && (
                    <NoAnswerNotice
                        message={strings.chores.board.noAnswer.title}
                        onTryAgain={onTryAgain}
                        size={buttonSize}
                    />
                )}
            </header>

            {/* On the kiosk the board should not scroll, but clipping a chore out of existence is
                worse than a scrollbar nobody uses — so it degrades to scrolling rather than lying. */}
            <div className={cn('flex flex-col gap-4', kiosk && 'min-h-0 flex-1 overflow-y-auto')}>
                {/* The banner stands in for the ordinary empty state rather than sitting above it.
                    Two explanations for one empty screen is worse than either, and the generic one
                    ("nothing due today") would be the wrong half of the truth. */}
                {period && <PeriodBanner banner={period} surface='board' size='lg' />}

                {/* ⚠ Suppressed while the house is unreachable, and this is the sharpest half of
                    the whole change. A board query that failed hands the screen its generated
                    default — an empty array — which is byte-identical to a Saturday with nothing
                    scheduled. Left alone, a dropped LAN tells a seven-year-old she has no chores
                    today: not a spinner she can see is wrong, but a confident false statement she
                    has no way to doubt. Same reasoning as `period` above — two explanations for one
                    empty screen is worse than either — and the same reasoning as
                    `weeklyCeilingState`'s refusal to report an unanswered query as a zero. */}
                {bare && !period && !unreachable && (
                    <EmptyState
                        icon='calendar'
                        title={strings.chores.board.nothingToday}
                        description={strings.chores.board.nothingTodayHint}
                        size='lg'
                    />
                )}

                {dayComplete && (
                    <EmptyState
                        icon='sparkle'
                        tone='celebrate'
                        size='lg'
                        title={strings.chores.board.allDone}
                        description={
                            totals.reward > 0
                                ? format(strings.chores.board.earnedToday, {
                                      experience: totals.experience,
                                      reward: totals.reward,
                                  })
                                : format(strings.chores.board.earnedTodayExperienceOnly, {
                                      experience: totals.experience,
                                  })
                        }
                    />
                )}

                {groups.due.map(renderCard)}

                {/* The rest of today's board, for a member who capped it. Drawn under the work she
                    asked for and above the done divider, so it reads as the board continuing rather
                    than as a section of its own.

                    ⚠ It says how, never how much. No count, no badge, no "4 more" in the label or in
                    the accessible name — a number here is a backlog, and `Board.cs` computes the day
                    fresh every morning precisely so that there is never one to report. Secondary
                    rather than ghost: this is an ordinary way to see the board, not an apology. */}
                {hasMore && (
                    <Button
                        variant='secondary'
                        size={buttonSize}
                        iconLeft='chevron-down'
                        onClick={onShowEverything}
                        className='self-center'
                    >
                        {strings.chores.boardSettings.showEverything}
                    </Button>
                )}

                {groups.done.length > 0 && (
                    <>
                        <Divider label={strings.chores.board.doneToday} />
                        {groups.done.map(renderCard)}
                    </>
                )}

                {groups.locked.length > 0 && (
                    <>
                        <Divider label={strings.chores.board.comingSoon} />
                        {groups.locked.map(renderCard)}
                    </>
                )}
            </div>

            <div className='flex flex-wrap items-center justify-between gap-3'>
                <span className='flex flex-wrap items-center gap-3'>
                    <Button
                        variant='secondary'
                        size={buttonSize}
                        iconLeft='trophy'
                        onClick={onOpenRewards}
                    >
                        {strings.app.nav.rewards}
                    </Button>

                    {/* The only way into the parent surfaces. It lands on the payout queue, which
                        is the one parent screen with a deadline attached. */}
                    {isParent(profile.role) && (
                        <Button
                            variant='ghost'
                            size={buttonSize}
                            iconLeft='hand-coins'
                            onClick={onOpenParentScreens}
                        >
                            {strings.parent.nav.payouts}
                        </Button>
                    )}
                </span>

                <Button variant='primary' size={buttonSize} iconLeft='check' onClick={onSignOut}>
                    {strings.identity.signOut}
                </Button>
            </div>
        </PageShell>
    );
};

interface CardWithAnswersProps {
    /** The card these controls belong to. */
    card: BoardCard;
    /** Whether this is the wall tablet. */
    kiosk: boolean;
    /** The tap size every control on this surface uses. */
    buttonSize: 'child' | 'kiosk';
    /** Whether the disclosure starts open, from the member's own `StepVisibility`. */
    opensByDefault: boolean;
    /** Called when the member says «Ikke i dag» about this chore. */
    onDecline: (card: BoardCard) => void;
    /** The `ChoreCard` itself. */
    children: ReactNode;
}

/**
 * A chore card with whatever it offers underneath it.
 *
 * ── Why anything at all sits under the card and never on it ───────────────────────────────────
 *
 * `ChoreCard` makes the WHOLE card the button, so there is no legal place inside it for a second
 * control — a nested button is invalid markup that swallows its own taps, and carving a slot out of
 * the design system for one screen would shrink the completion target every other screen depends
 * on. `ChoreCard`'s own `firstMove` documentation says so.
 *
 * ── Why «Ikke i dag» is weighted the way it is ────────────────────────────────────────────────
 *
 * The weighting is the design, and it is deliberately lopsided in three ways at once. «Done» is the
 * entire card: full width, 112 px tall on a phone and 160 px on the kiosk, bordered, shadowed, with
 * a coloured status disc on the left where a right-handed thumb rests. «Ikke i dag» is a ghost
 * button — no fill, no border, no shadow — somewhere between a quarter and a sixth of that area
 * depending on the surface, pushed to the RIGHT so it sits under the text rather than under the
 * disc, with a full gap between them. So a finger aimed at the card and landing low finds card, not
 * decline.
 *
 * It is still `child` at the smallest, because the floor on a control a child uses is not
 * negotiable. Weight is bought with fill and area, never by making the target hard to hit.
 *
 * What it is NOT is hidden. No menu, no long-press, no swipe, no "…" — it is drawn on every card
 * that offers it, every time. Hiding it would defeat the whole point: the affordance has to be
 * VISIBLE for the card to read as an offer rather than a demand, and a refusal nobody can see is a
 * refusal that does not exist.
 *
 * ── Why the disclosure is on the other side ───────────────────────────────────────────────────
 *
 * That leaves the left slot — directly under the disc, which is precisely where a mis-aimed
 * completion lands — and it is where the disclosure goes, because the two controls are ordered by
 * what a mis-tap costs. A mis-tap that opens a panel is undone by tapping it again and changes
 * nothing; a mis-tap that sets a chore aside takes the card off the board for the rest of the day.
 * Cheapest mistake nearest the mistake. It is the same argument the decline's own placement is
 * made from, carried one step further, rather than a competing one.
 */
const CardWithAnswers = ({
    card,
    kiosk,
    buttonSize,
    opensByDefault,
    onDecline,
    children,
}: CardWithAnswersProps) => {
    /*
     * Open state lives here, and nowhere else. It is deliberately NOT hoisted into `BoardPage`
     * beside the completion signals and it is deliberately not stored: §3.2 asks for hidden by
     * default, one tap to open, and the opened state forgotten again by the next day. State that
     * belongs to one card for the length of one visit is exactly what a local `useState` is, and
     * anything with a longer life would have to be deliberately reset — which is the version that
     * eventually is not.
     *
     * ⚠ It holds "what she did to this card", not "whether it is open" — `undefined` until she taps
     * — and the difference is what lets `StepVisibility.Always` work. Seeding the state with the
     * preference instead would read it on the first render, which is before the query answers, and
     * every card would stay shut for the one member who asked for them open. See `guidanceIsOpen`.
     */
    const [toggled, setToggled] = useState<boolean | undefined>(undefined);
    const open = guidanceIsOpen(toggled, opensByDefault);
    const panelId = useId();

    return (
        <div className={cn('flex flex-col', kiosk ? 'gap-4' : 'gap-3')}>
            {children}

            {/* The controls and whatever they open are one group, held closer to each other than
                the block is to the next card. The board's own gap between cards is the same size as
                the gap under a card, so without this the opened panel sits exactly as near the card
                BELOW it as to the one it belongs to — and a panel that appears to explain the wrong
                chore is worse than no panel. The card-to-controls gap is left alone: that one is
                deliberately full-sized, so a finger aimed at the card and landing low finds card. */}
            <div className='flex flex-col gap-2'>
                <span className='flex flex-wrap items-center gap-3'>
                    {card.guidance && (
                        <Button
                            variant='ghost'
                            size={buttonSize}
                            // Right when shut, down when open — the two states of a disclosure, and
                            // the only two chevrons the icon set has. `aria-expanded` is what
                            // actually carries it; the chevron is for everybody else.
                            iconLeft={open ? 'chevron-down' : 'chevron-right'}
                            onClick={() => setToggled(!open)}
                            aria-expanded={open}
                            aria-controls={panelId}
                            aria-label={format(strings.chores.board.guidance.openAction, {
                                title: card.entry.title,
                            })}
                        >
                            {strings.chores.board.guidance.open}
                        </Button>
                    )}

                    {card.canDecline && (
                        <Button
                            variant='ghost'
                            size={buttonSize}
                            onClick={() => onDecline(card)}
                            // `ml-auto` rather than a `justify-end` on the row, so the decline stays
                            // on the right whether or not a disclosure sits beside it.
                            className='ml-auto'
                            // The visible label is two words shared by every card on the board, so
                            // the spoken one carries the chore. It contains the visible text
                            // verbatim, so voice control can still reach it by what is written.
                            aria-label={format(strings.chores.board.notTodayAction, {
                                title: card.entry.title,
                            })}
                        >
                            {strings.chores.board.notToday}
                        </Button>
                    )}
                </span>

                {/* Rendered whether or not it is open, and hidden rather than absent.
                    `aria-controls` has to resolve to a real element or it is a dangling reference —
                    a screen reader is then told the button controls something that is not there, on
                    the one control whose job is to say "there is more here". The `hidden` attribute
                    takes it out of the accessibility tree as well as off the screen. */}
                {card.guidance && (
                    <GuidancePanel
                        id={panelId}
                        guidance={card.guidance}
                        kiosk={kiosk}
                        open={open}
                    />
                )}
            </div>
        </div>
    );
};

interface GuidancePanelProps {
    /** Ties the panel to the control that opened it. */
    id: string;
    /** What the household wrote down, minus the first move. */
    guidance: ChoreGuidance;
    /** Whether this is the wall tablet. */
    kiosk: boolean;
    /** Whether the member has opened it. Shut, it is off the screen and out of the a11y tree. */
    open: boolean;
}

/**
 * What the household said about a chore, opened.
 *
 * The three sections are drawn in a fixed order and are never re-arranged, re-worded or hidden
 * individually: the whole value of this panel is that it is the same shape, in the same place, with
 * the same words, every time (`NEURODIVERGENCE.md` §3.3). The reason comes first because it answers
 * the question that arrives before the work does — the order is settled and explained in
 * `boardState.ChoreGuidance`.
 *
 * ⚠ **Nothing here is interactive, and that is the feature.** No tick box, no checkbox, no "3 of 5
 * left", no progress, nothing that dims or that the card waits for. Steps never gate completion:
 * the card above is one tap from done with every line untouched, and the model could not record a
 * half-done chore if a screen asked it to — there is no tick command and no tick event. A control
 * here would be inventing a procedure the household never agreed to, and a procedure is a thing you
 * can fail.
 */
const GuidancePanel = ({ id, guidance, kiosk, open }: GuidancePanelProps) => {
    const heading = cn('font-bold text-home-text-secondary', kiosk ? 'text-home-body' : 'text-home-body-s');
    const body = cn('text-home-text-primary', kiosk ? 'text-home-body-l' : 'text-home-body');

    return (
        <div
            id={id}
            hidden={!open}
            className={cn(
                'flex flex-col rounded-home-lg border-2 border-home-border-subtle bg-home-subtle',
                kiosk ? 'gap-5 px-6 py-5' : 'gap-4 px-4 py-3',
                // The attribute alone loses to `flex`, since a utility class outranks the user-agent
                // rule behind `[hidden]`. Both, and the class last so `cn` keeps it.
                !open && 'hidden'
            )}
        >
            {guidance.whyItMatters && (
                <div className='flex flex-col gap-1'>
                    <span className={heading}>{strings.chores.board.guidance.whyHeading}</span>
                    <p className={body}>{guidance.whyItMatters}</p>
                </div>
            )}

            {guidance.steps.length > 0 && (
                <div className='flex flex-col gap-2'>
                    <span className={heading}>{strings.chores.board.guidance.stepsHeading}</span>
                    <ol className='flex flex-col gap-2'>
                        {guidance.steps.map((step, position) => (
                            <li key={step} className='flex items-start gap-3'>
                                {/* The numeral says which order, and nothing else. Hidden from a
                                    screen reader because the list already carries the position, and
                                    kept plainly a number rather than anything that could be mistaken
                                    for something to tick. */}
                                <span
                                    aria-hidden='true'
                                    className={cn(
                                        'inline-flex shrink-0 items-center justify-center rounded-home-pill',
                                        'bg-home-xp-track font-bold text-home-xp-ink home-tnum',
                                        kiosk ? 'size-9 text-home-body' : 'size-7 text-home-body-s'
                                    )}
                                >
                                    {position + 1}
                                </span>
                                <span className={body}>{step}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            {guidance.doneLooksLike && (
                <div className='flex flex-col gap-1'>
                    <span className={heading}>{strings.chores.board.guidance.doneHeading}</span>
                    <p className={body}>{guidance.doneLooksLike}</p>
                </div>
            )}
        </div>
    );
};

/** A labelled rule between two bands of cards. */
const Divider = ({ label }: { label: string }) => (
    <div className='flex items-center gap-3 pt-2'>
        <span aria-hidden='true' className='h-0.5 flex-1 rounded-home-pill bg-home-border-subtle' />
        <span className='text-home-body-s font-bold text-home-text-tertiary'>{label}</span>
        <span aria-hidden='true' className='h-0.5 flex-1 rounded-home-pill bg-home-border-subtle' />
    </div>
);
