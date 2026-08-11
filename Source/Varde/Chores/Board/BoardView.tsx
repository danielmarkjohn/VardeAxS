import { Fragment, useId, useState, type ReactNode, type Ref } from 'react';

import {
    Avatar,
    Button,
    ChoreCard,
    choreUtterance,
    choreUtteranceApplies,
    CoinAmount,
    cn,
    EmptyState,
    IconButton,
    LevelBadge,
    NoAnswerNotice,
    PageShell,
    pressable,
    StreakFlame,
    transitionBase,
    useSpeech,
    XpBar,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { isParent } from '../../appShellState';
import { PeriodBanner, usePeriodBanner } from '../../Household/Periods/Today/PeriodBanner';
import { levelProgressOf } from '../../Progression/Profile/profileState';
import type { MemberProfile } from '../../Progression/Profile/Profile';
import type { BoardCard, BoardDensity, BoardGroups, ChoreGuidance } from './boardState';
import {
    boardChrome,
    guidanceIsOpen,
    isDayComplete,
    mayClaimNothingToday,
    totalsFor,
} from './boardState';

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
    /**
     * How large the reward half may draw itself, from `boardDensityFor` and the room the frame has.
     *
     * ⚠ **The surface does not answer this and must not be asked to.** `'kiosk'` says the device is
     * on a kitchen wall and is read from a metre away — it says nothing about how many pixels that
     * device has, and the two 10" wall tablets this app has been measured on differ by 200 px of
     * height. Sizing the reward from the surface is how a board calibrated at 1280x800 came to put
     * its own way out below the fold at 1024x600. Only meaningful on `'kiosk'`; the other surfaces
     * scroll, so nothing there has to fit.
     */
    density: BoardDensity;
    /**
     * A ref the page puts on the board's frame so it can measure it.
     *
     * Handed straight to {@link PageShell}'s `contentRef`. The board does not read it — measuring is
     * `BoardPage`'s job and deciding is `boardDensityFor`'s.
     */
    frameRef?: Ref<HTMLDivElement>;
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
    /**
     * Whether the board query has come back at least once for this member.
     *
     * ⚠ Load-bearing, and it is not the same question as "are there any cards". An unanswered board
     * query and an empty Saturday both arrive as `[]`; without this the screen states the second
     * when it means the first. See `mayClaimNothingToday`.
     */
    boardHasAnswered?: boolean;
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
    density,
    frameRef,
    levellingUp,
    onComplete,
    onDecline,
    onOpenProfile,
    onOpenRewards,
    onOpenParentScreens,
    onSignOut,
    error,
    unreachable = false,
    boardHasAnswered = true,
    onTryAgain,
}: BoardViewProps) => {
    const kiosk = surface === 'kiosk';
    /*
     * ── The one condition the whole vertical layout turns on ─────────────────────────────────────
     *
     * `tight` is *"this frame cannot seat the full-size furniture and a whole chore"*, and it is
     * deliberately not *"this is the wall tablet"*. The two were the same question for as long as
     * the only wall tablet anybody measured was 1280x800; they came apart the moment a 1024x600 one
     * was, and the screen that had been calibrated on the first put its own controls below the fold
     * on the second. `kiosk` is still in the condition because it is the only surface that cannot
     * scroll — everywhere else a header too tall for the screen costs a gesture, not a chore.
     */
    const tight = kiosk && density === 'compact';
    const progress = levelProgressOf(profile);
    const totals = totalsFor(groups.done);
    const dayComplete = isDayComplete(groups);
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

    /*
     * ── Hearing a card ───────────────────────────────────────────────────────────────────────────
     *
     * `DECIDED-D19` — the app never makes a sound of its own, and a member may ask to hear what one
     * card says. `speak` is reached from a tap handler and from nowhere else on this screen; there
     * is no effect, no timer and no completion hook that calls it, and adding one would be the app
     * having taken the floor in a kitchen.
     *
     * ⚠ Asked ONCE, here, rather than per card. `canSpeak` decides whether a card gets a footer at
     * all (see `renderCard`), so it is a layout input, and a screen cannot lay itself out around an
     * answer each row fetched separately. It is also false until the browser's voice list arrives —
     * `speechSynthesis.getVoices()` is asynchronous on its first call in Chrome — so the control
     * appears a frame or two after the board does, which is correct and is the alternative to
     * hiding it forever.
     */
    const { canSpeak, speak } = useSpeech();

    /**
     * Every control a child touches is `child` at the smallest, `kiosk` at arm's length.
     *
     * ⚠ **`tight` does not reach this line and must never reach it.** A tap target is a floor
     * `react.md` and UX.md → Accessibility fix rather than a preference, so it is the one thing on
     * this screen that does not get smaller when the screen does. Reclaiming the 30 px between
     * `kiosk` and `child` on the way out is the cheapest pixels on the board and the only ones that
     * cost a seven-year-old a missed tap.
     */
    const buttonSize = kiosk ? 'kiosk' : 'child';
    const cardVariant = kiosk ? 'kiosk' : 'phone';

    /*
     * ── What gives on a tight board, and what does not ───────────────────────────────────────────
     *
     * The rule is one line: **the type scale and the tap targets are floors; the ornament gives.**
     *
     * Everything below shrinks a *drawn shape* — a disc, a face, the thickness of a bar — and none
     * of it removes a thing the board says. Level, money, streak, name and progress are all still
     * on the screen at `compact`; they are smaller. Nothing here touches `text-home-*`, because the
     * kiosk type scale is the whole reason the surface exists: a board read from a metre away that
     * has been shrunk to fit is a board nobody can read, which is a worse failure than the one being
     * fixed and it looks like a success.
     *
     * ⚠ **The face is the exception that proves the rule, and it is why `Avatar` is not simply
     * dropped a size.** It is a `<button>` — it opens her profile — so its own floor is `tap-kiosk`,
     * not whatever looks right. The art goes from `xl` to `lg`; the button keeps the tap size
     * explicitly, so the target a finger aims at is unchanged and only the drawing inside it is
     * smaller.
     */
    const avatarSize = kiosk && !tight ? 'xl' : 'lg';
    const levelBadgeSize = kiosk ? (tight ? 'lg' : 'kiosk') : 'md';
    const xpBarSize = kiosk && !tight ? 'kiosk' : 'md';
    const flameSize = kiosk && !tight ? 'kiosk' : 'md';
    const coinSize = kiosk && !tight ? 'xl' : 'lg';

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

    /*
     * What this card would say out loud, or `undefined` when nothing may say it.
     *
     * ⚠ The very sentence `ChoreCard` puts in its `aria-label`, read from the same function. Not a
     * second one written for the voice: two sentences obliged to agree forever is how they come to
     * disagree, and the one that drifts is the one nobody can see drifting, because hearing it and
     * reading it are different senses on different days. See `Components/choreUtterance.ts`.
     *
     * `choreUtteranceApplies` is what keeps a struck-through card from being read out as work still
     * waiting — the sentence says «Ikke gjort ennå», which stops being true the moment she taps.
     */
    const utteranceFor = (card: BoardCard): string | undefined =>
        canSpeak && choreUtteranceApplies(card.status)
            ? choreUtterance({
                  title: card.entry.title,
                  experience: card.entry.experience,
                  reward: card.reward,
                  firstMove: card.firstMove,
              })
            : undefined;

    /* A card that offers an answer or an explanation gets a footer; see {@link CardWithAnswers}. */
    const renderCard = (card: BoardCard) => {
        const utterance = utteranceFor(card);

        return card.canDecline || card.guidance || utterance ? (
            <CardWithAnswers
                key={card.id}
                card={card}
                kiosk={kiosk}
                buttonSize={buttonSize}
                opensByDefault={guidanceOpensByDefault}
                onDecline={onDecline}
                // Bound here rather than handed `speak` and the card, so the footer stays a view
                // that renders what it is given. A card with no voice for it gets `undefined` and
                // draws no control at all — see {@link CardWithAnswersProps.onReadAloud}.
                onReadAloud={utterance ? () => speak(utterance) : undefined}
            >
                {renderChore(card)}
            </CardWithAnswers>
        ) : (
            <Fragment key={card.id}>{renderChore(card)}</Fragment>
        );
    };

    /*
     * The gap between the three blocks is TIGHTER on the kiosk than on the phone, which is the
     * opposite of how this file sizes everything else. The phone scrolls, so a gap there costs a
     * gesture; the kiosk cannot, so a gap there costs a chore. 20 px against 30 px, twice.
     */
    return (
        <PageShell
            variant={surface}
            drift={kiosk}
            contentRef={frameRef}
            // On a tight board the page padding is halved. `PageShell` already argues this for the
            // kiosk variant — on the one surface that cannot scroll, page padding is not whitespace,
            // it is content the room never sees — and a frame too short for its own furniture is
            // where that argument bites hardest. `className` is merged last, so this wins the
            // `py-6` the variant carries.
            className={cn(tight && 'py-2')}
            contentClassName={kiosk ? (tight ? 'gap-3' : 'gap-4') : 'gap-6'}
        >
            {/* `shrink-0` on the kiosk, with the same class on the controls at the bottom, so the
                cards are the only thing that gives. Both are flex items in a frame that is now a
                fixed height, and a flex item shrinks by default — without this, a day that also
                carries a level-up line, a refusal and the house-is-not-answering notice would take
                its room out of the reward and the way out, which are the two things this screen
                promises never move. See the vertical budget on the card region below.

                ⚠ **`min-h-0 overflow-y-auto` here — letting the header yield on a tight board so it
                can never push the controls off the bottom — was tried, measured, and is a worse
                defect than the one it fixes.** At 1024x600 it resolved the header to **22 px**: the
                face, the name, the money, the level and the experience bar all scrolled away inside
                a sliver, leaving a chore card floating under a pair of coloured arcs. The whole
                reward half of the board, gone, on the screen whose entire argument is *the header is
                the reward*. It is the same shape as the `flex-1` that once resolved to 0 and hid
                every chore — a box told it may shrink, in a frame with nothing to spare, shrinks to
                nothing — and it is worth recording rather than quietly reverting, because it is the
                obvious fix and it looks correct in the source. The way out is protected by the
                furniture being small enough to fit, not by the reward being allowed to vanish. */}
            <header className={cn('flex flex-col', tight ? 'gap-3' : 'gap-4', kiosk && 'shrink-0')}>
                {/* Two groups, one wrap point: who she is, and how she is doing. On the kiosk they
                    sit on one line; on a narrow phone the standing drops below the greeting whole.

                    ⚠ **This comment used to say "wraps rather than shrinks … nothing in the header
                    is ever squeezed to unreadable", and the header shrank.** The greeting carried
                    `min-w-0 flex-1 truncate`, and `min-w-0` is what let it yield: a flex row only
                    wraps once an item refuses to get smaller, so an `h1` that will shrink to nothing
                    absorbs every pixel the other three need and the row never breaks. Measured at
                    390 px: **a 46 px box for 165 px of text**, rendering «Hei, Emily!» as `He…` in
                    both themes. Her name, gone from her own board. The claim was true of the intent
                    and false of the CSS from the day it was written.

                    So the wrap point is structural now rather than incidental. `flex-wrap` alone
                    decides *that* it breaks; it never decided *where*, and with four loose children
                    the answer depended on how long the name was and whether the flame and the coins
                    happened to be drawn. Grouping fixes the break to the one place it reads well,
                    for every name and every combination of the optional pieces.

                    No `min-w-0` on either group, deliberately: that is the class that turned a wrap
                    into a squeeze. A name too long for one line wraps onto a second inside the `h1`,
                    which is the failure this screen should have. */}
                <div className='flex flex-wrap items-center gap-4'>
                    <span className='flex flex-1 items-center gap-4'>
                        <button
                            type='button'
                            onClick={onOpenProfile}
                            aria-label={strings.chores.board.openProfile}
                            className={cn(
                                'shrink-0 rounded-home-pill',
                                // The target keeps arm's-length size even where the face inside it
                                // does not. See the floors note above `avatarSize`.
                                kiosk && 'flex min-h-tap-kiosk min-w-tap-kiosk items-center justify-center',
                                transitionBase,
                                pressable,
                                'home-focus-ring'
                            )}
                        >
                            <Avatar
                                name={profile.name}
                                avatar={profile.avatar}
                                seed={profile.memberId.toString()}
                                size={avatarSize}
                            />
                        </button>

                        <h1
                            className={cn(
                                'font-bold text-home-text-primary',
                                kiosk ? 'text-home-display' : 'text-home-title-l'
                            )}
                        >
                            {format(strings.chores.board.greeting, { name: profile.name })}
                        </h1>
                    </span>

                    <span className='flex items-center gap-3'>
                        {/* ⚠ Gated on the preference, never on the number. The server already zeroes
                            `streak` for a member who has the streak switched off, so drawing from
                            the number alone puts a permanently cold flame above the fold on the
                            wall tablet — advertising the one mechanic she declined, every morning,
                            on the screen she cannot avoid. D11 makes the game declinable; a cold
                            flame is the decline rendered as a deficit. */}
                        {chrome.showsFlame && (
                            <StreakFlame days={profile.streak} size={flameSize} />
                        )}

                        {/* Only when there is something to wait for. A dashed zero is a reminder
                            that nothing has been earned, which is not a thing this app says. */}
                        {profile.owed > 0 && (
                            <CoinAmount amount={profile.owed} tone='pending' size={coinSize} />
                        )}

                        {chrome.showsLadder && (
                            <LevelBadge
                                level={progress.level}
                                size={levelBadgeSize}
                                celebrating={levellingUp}
                            />
                        )}
                    </span>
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
                        size={xpBarSize}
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
                worse than a scrollbar nobody uses — so it degrades to scrolling rather than lying.

                ⚠ **This region did nothing at all until `PageShell`'s kiosk variant was given a
                height cap**, and it read as working the whole time. `min-h-0 flex-1 overflow-y-auto`
                needs a bounded ancestor to be `1` of something; there was none, so this box simply
                grew to fit every card and the document scrolled instead. Measured at 1280x800:
                2504 px of cards in a 2504 px box, scrolling nothing, inside a 3069 px shell.

                What that cost is the whole argument for the fix. A document that scrolls takes the
                header with it — the level, the money, the experience bar — so the further down her
                day she worked, the less of the reward was on the screen, on a tablet she cannot tilt
                and does not think to scroll back up. Now the reward and the way out stay put and
                only the work moves, which is UX.md's *the header is the reward and the body is the
                work* made literal.

                ⚠ And what a long day must never become is a number. There is no page count, no "4
                igjen" and no progress through the list: scrolling says the board continues, exactly
                as `hasMore` does, and neither says how far. See `capBoard` and {@link
                BoardViewProps.hasMore}.

                ── The vertical budget, measured, and what the budget was measuring wrongly ───────

                ⚠ **This block used to end "at 1280x800 there are 165 px to give, so the floor never
                binds and the board is unchanged", and every word of that is true and it is the
                wrong quantity.** Whether the *floor binds* and whether *a child can use the screen*
                are different questions, and the budget only ever asked the first. Measured on the
                live board at 1280x800 on 2026-08-11: the floor did not bind, the work window was
                165 px — and a chore card is **220 px**, so the number of whole chores visible on the
                wall tablet was **zero**. The budget also carried the card at 196 px, which no
                measurement supports; 220 is what the browser reports, and the 24 px it was out by is
                most of what made 165 look survivable. A correct-sounding paragraph reasoning about
                the wrong quantity is the reason this survived a whole pass whose job was to find it.

                The arithmetic, re-measured, at the two wall tablets this app has actually been run
                on. The door is listed because it is on the screen and excluded from every rule here
                because it is a *sibling* — see `boardFullDensityFloor`:

                                                    1280x800     1024x600
                    the household door, `App.tsx`        130          130
                    the shell's kiosk padding             60           60
                    this header, at full density         295          295
                    the two gaps                          40           40
                    the way out, at the kiosk tap size   110          110
                    ------------------------------------------------------
                    fixed                                635          635
                    left for the work                    165          -35

                **At 1024x600 the fixed furniture is larger than the screen**, and that is the whole
                defect. The work region cannot go below its floor, so the surplus came out of the
                bottom of the viewport: the controls were laid out at y=605 and never seen. The
                floor did not cause that — it made it visible, which is what a floor is for.

                What the file does about it is `boardDensityFor`: the ornament shrinks on a frame
                that cannot seat the full-size furniture and a whole card. That reclaims about 105 px
                of header and 30 px of padding and gaps, which is enough to bring the whole frame
                back inside the viewport at 1024x600 and enough at 1280x800 to seat a whole card for
                the first time.

                ⚠ **It is not enough for a whole card at 1024x600, and no honest arrangement of this
                file's own pixels is.** The floor, in kiosk rem: 4.75 for the door, 5.5 for the way
                out, 5.5 for the face (its own tap floor, not a preference), 11 for one card, and
                about 2 for padding and gaps — 28.75 rem against a 30 rem screen, with the experience
                bar, the level badge and every gap beyond the minimum still to pay for. The three
                levers that would close it all belong to somebody else and each is a product
                question, not a layout one: the door's height (`App.tsx`); `--spacing-chore-card-
                kiosk`, which renders 220 px where UX.md → Child board documents the kiosk card as
                160; and `--spacing-tap-kiosk`, which renders 110 px where UX.md → Accessibility
                documents the kiosk tap floor as 88, because the token is written in rem and only
                ever used where the root is 20 px. Any one of them closes the gap. None is taken
                here.

                ⚠ **`min-h-tap-kiosk` is the floor, and without it this region reaches zero and takes
                the whole board with it.** `flex-1` in a frame that is now a fixed height gives out
                whatever is left, and on a short screen there is nothing left: measured at 1024x600 —
                an ordinary cheap tablet — the work region resolved to **0 px**, so a child saw her
                name, her level, her money, the way out, and not one chore. A scroll region of zero
                height hides its contents permanently; no amount of scrolling reveals them.

                110 px rather than a whole card, because it is not a target for the layout, it is the
                floor below which the region stops being usable at all: `--spacing-tap-kiosk` is the
                size at which a standing adult or child reliably hits something, so a work region
                smaller than one tap is a work region nobody can work in. `react.md` fixes that
                number, which is why it is this one and not a round guess.

                ⚠ **It used to say here that the floor is "deliberately inert where it matters: at
                1280x800 there are 165 px to give, so the floor never binds and the board is
                unchanged."** That reads as reassurance and is not: a board drawing no whole chore is
                not an unchanged board, it is the same defect one viewport up. The floor is inert at
                1280x800 and the screen was broken there too. See the budget above.

                ⚠ It also **replaces** the `min-h-0` that used to be here rather than joining it, and
                writing both would have been a silent no-op: they are the same CSS property, so
                `cn`'s `tailwind-merge` keeps the last one and drops the other — the floor would have
                vanished with nothing to show for it. `min-h-0` was only ever here to override the
                `min-height: auto` a flex item gets by default, which is what stops a scroll region
                shrinking below its content. Any explicit value does that, so 110 px does both jobs
                at once. */}
            <div className={cn('flex flex-col gap-4', kiosk && 'min-h-tap-kiosk flex-1 overflow-y-auto')}>
                {/* The banner stands in for the ordinary empty state rather than sitting above it.
                    Two explanations for one empty screen is worse than either, and the generic one
                    ("nothing due today") would be the wrong half of the truth. */}
                {period && <PeriodBanner banner={period} surface='board' size='lg' />}

                {/* ⚠ The three conditions on this one are the sharpest part of the screen, and the
                    rule is in `mayClaimNothingToday` where it is specced rather than inline here. */}
                {mayClaimNothingToday(groups, {
                    boardHasAnswered,
                    unreachable,
                    hasPeriodBanner: Boolean(period),
                }) && (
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

            <div className={cn('flex flex-wrap items-center justify-between gap-3', kiosk && 'shrink-0')}>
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
    /**
     * Called when the member asks to hear this card, or `undefined` when nothing can say it.
     *
     * ⚠ `undefined` draws no control, and that is the whole of the degraded path. Norwegian voice
     * availability differs by platform and by browser, so on a device with no `nb-NO` voice the
     * speaker is **absent** rather than present-and-silent. A control that does nothing when tapped
     * is the single worst outcome for a seven-year-old's trust in a screen — worse than never
     * having offered.
     */
    onReadAloud?: () => void;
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
 *
 * ── Why the speaker is here rather than on the card, and why it is leftmost ────────────────────
 *
 * [D19](../../../Planning/Decisions/DECIDED-D19-the-app-is-silent-the-board-is-not.md) allows a
 * member to tap and hear what a card says. `IDEA-CHORES-the-board-cannot-be-heard` originally put
 * that control on `ChoreCard` — **it cannot go there.** The whole card is a `<button>`, so a
 * speaker inside it is a nested button: invalid markup that swallows its own taps, which is the
 * same fact the card's own `firstMove` documentation records. This row is the only legal place for
 * a second control, and it already exists.
 *
 * Leftmost, by the mis-tap argument above carried one step further. Speaking a card changes
 * nothing at all — no state, no board, no day — so it is the cheapest mistake of the three and
 * sits nearest the disc, where a mis-aimed completion lands. Cheapest thing under the most-missed
 * spot.
 *
 * ⚠ **It is icon-only, and that is the point rather than a saving.** Every other control here
 * carries its word; this one is addressed to somebody who is not reading the words, so a written
 * label on the button that exists *because* she cannot read would be the joke this feature must
 * not be. `IconButton`'s mandatory `label` carries the name for everybody who is reading.
 *
 * ⚠ **And it is drawn only where a voice exists for the current language.** `undefined` here means
 * absent, not disabled — see {@link CardWithAnswersProps.onReadAloud}.
 */
const CardWithAnswers = ({
    card,
    kiosk,
    buttonSize,
    opensByDefault,
    onDecline,
    onReadAloud,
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
                    {onReadAloud && (
                        <IconButton
                            icon='speaker'
                            variant='ghost'
                            size={buttonSize}
                            onClick={onReadAloud}
                            // The only name it has, and it carries the chore — a board of nine
                            // speakers would otherwise announce the same three words nine times
                            // with nothing to tell them apart. Same rule as the decline's.
                            label={format(strings.chores.board.readAloud, {
                                title: card.entry.title,
                            })}
                        />
                    )}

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
