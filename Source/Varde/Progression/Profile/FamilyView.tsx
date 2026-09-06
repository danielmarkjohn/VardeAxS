import {
    Avatar,
    Button,
    Card,
    CoinAmount,
    EmptyState,
    LevelBadge,
    PageHeader,
    StreakFlame,
    Toolbar,
    XpBar,
    helperText,
} from 'Components';
import strings, { format } from 'Strings';

import type { MemberProfile } from './Profile';
import { gameFiguresFor, householdOrder, waitingTotal } from './familyPageState';
import { levelProgressOf } from './profileState';

/** Props for {@link FamilyView}. */
export interface FamilyViewProps {
    /** Every member's standing, in the order `Everyone` returned it. Never re-sorted. */
    profiles: readonly MemberProfile[];
    /** The query has not answered yet. */
    isLoading: boolean;
    /**
     * Called when the parent opens somebody's board to help with it today.
     *
     * ⚠ **This was the first control on this screen, and it was the only screen in the application
     * where a parent sees every member and could do nothing about any of them** — 0 hits for
     * `onClick`, `Button` or `navigate`, against 19 on `BoardView`. That absence is why the helping
     * half of `Chores/Decline` and `Chores/Complete` had nowhere to live: both validators admit a
     * parent acting for a child, and there was no per-member surface for such a control to sit on.
     *
     * It is drawn identically on every card, including the reader's own. A control that appeared on
     * some cards and not others would be the first thing on this screen that made one member's card
     * look different from another's, which is the one property `FamilyCard` is built to preserve —
     * and "help yourself" is a harmless second door onto a board the member already has.
     */
    onHelp: (profile: MemberProfile) => void;
    /** Opens one member's explainable money history. */
    onLedger: (profile: MemberProfile) => void;
}

const countOfChores = (count: number): string =>
    count === 1
        ? strings.parent.family.choresOne
        : format(strings.parent.family.choresMany, { count });

const figureLabel =
    'text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary';

/**
 * One member's card.
 *
 * Every card is the same size, the same shape and the same emphasis. That uniformity is the design —
 * a card that grows, glows or gains a badge because of what is on it turns a set of standings into a
 * ranking, and the difference between the two is whether a seven-year-old can look at this screen and
 * conclude she is losing.
 *
 * ── What a member who has left the game shows: her name, her face, and nothing standing in ───────
 *
 * ⚠ **Not "turned off", and not a dash, an empty cell or a greyed figure.** This screen is opened on
 * an always-on tablet in a kitchen the whole household walks through, so a caption naming her opt-out
 * announces a private choice to everybody in the house — which is worse than showing the level she
 * declined. Declining is supposed to cost nothing, and a label reporting the decline is a cost. The
 * absence must be **structural rather than announced**, the same rule household periods are held to.
 *
 * ── How the alignment survives that, which is the harder half ────────────────────────────────────
 *
 * A card that is conspicuously emptier than the one beside it is a comparison drawn by layout, and
 * the layout would draw it for free. Three things stop it:
 *
 *   • **The cards are grid items**, so every card in a row is already exactly as tall as the tallest.
 *     The box never varies; only what is inside it does.
 *   • **`justify-between` anchors both ends.** Name and face sit on the top edge of every card, and
 *     the two household facts sit on the bottom edge of every card. A card with no game band has more
 *     air in the middle — and air in the middle is not a slot, because nothing was ever reserved
 *     there. What the eye reads across a row of cards is the shared edges, and those still line up.
 *   • **The bottom `dl` is exactly two cells on every card, always.** *Done today* and *Waiting* are
 *     facts about a household member rather than about a player, so they are not hers to lose. They
 *     used to be the second row of a four-cell grid whose first row held the game, which is why a
 *     member with one figure switched off left a hole in it.
 *
 * The game band itself is a flex row rather than a grid, so one figure fills the width instead of
 * sitting beside a gap. `gameFiguresFor` decides whether the band exists at all, and it is specced.
 */
const FamilyCard = ({
    profile,
    onHelp,
    onLedger,
}: {
    profile: MemberProfile;
    onHelp: (profile: MemberProfile) => void;
    onLedger: (profile: MemberProfile) => void;
}) => {
    const f = strings.parent.family;
    const memberId = String(profile.memberId ?? profile.name);
    const progress = levelProgressOf(profile);
    const game = gameFiguresFor(profile);

    return (
        <Card padding='md' className='flex flex-col justify-between gap-4'>
            {/*
             * `min-h-16` is `LevelBadge size='md'` — `size-16` — stated again here so the identity
             * row is the same height whether or not there is a badge in it. Both are rem, so the
             * match holds at every surface scale; measured at kiosk, 80 px either way.
             *
             * Without it the avatar-and-name block is 70 px against the badge's 80, so a card with no
             * badge centred the name **5 px higher than her siblings'**. Small, and a tell about
             * exactly the thing that must not be told. Nothing is drawn in the reserved height — the
             * row simply stops changing size according to whether somebody is playing.
             */}
            <div className='flex min-h-16 items-center justify-between gap-4'>
                <div className='flex min-w-0 items-center gap-3'>
                    <Avatar
                        name={profile.name}
                        avatar={profile.avatar}
                        seed={memberId}
                        size='md'
                    />
                    <p className='truncate text-home-body-l font-bold text-home-text-primary'>
                        {profile.name}
                    </p>
                </div>
                {game.showsLevels && <LevelBadge level={profile.level} size='md' />}
            </div>

            {game.any && (
                <div className='flex flex-col gap-4'>
                    {game.showsLevels && (
                        <XpBar
                            progress={progress.progress}
                            level={progress.level}
                            xpToNextLevel={
                                progress.atMaxLevel ? undefined : progress.xpToNextLevel
                            }
                            atMaxLevel={progress.atMaxLevel}
                            size='sm'
                        />
                    )}

                    <dl className='m-0 flex gap-3'>
                        {game.showsLevels && (
                            <div className='flex flex-1 flex-col gap-1'>
                                <dt className={figureLabel}>{f.experience}</dt>
                                <dd className='home-tnum m-0 text-home-body font-semibold text-home-text-primary'>
                                    {profile.totalExperience}{' '}
                                    {strings.parent.shared.experienceSuffix}
                                </dd>
                            </div>
                        )}

                        {game.showsStreak && (
                            <div className='flex flex-1 flex-col gap-1'>
                                <dt className={figureLabel}>{f.streak}</dt>
                                <dd className='m-0 text-home-body font-semibold text-home-text-primary'>
                                    <StreakFlame days={profile.streak} size='sm' />
                                </dd>
                            </div>
                        )}
                    </dl>
                </div>
            )}

            {/* Two cells on every card, in every state. Neither is declinable: what got done today
                and what is still owed are facts about a member of a household, not about a player. */}
            <dl className='m-0 grid grid-cols-2 gap-3'>
                <div className='flex flex-col gap-1'>
                    <dt className={figureLabel}>{f.doneToday}</dt>
                    <dd className='m-0 text-home-body font-semibold text-home-text-primary'>
                        {countOfChores(profile.choresDoneToday)}
                    </dd>
                </div>

                <div className='flex flex-col gap-1'>
                    <dt className={figureLabel}>{f.waiting}</dt>
                    <dd className='m-0'>
                        {/*
                         * Dashed gold: earned, not yet handed over. Never "balance".
                         *
                         * ⚠ `profile.showsMoneyWaiting` arrives here and is deliberately NOT read,
                         * which is the one place on this card where a member's own answer is not
                         * acted on — the game band above honours `showsLevels` and `showsStreak`.
                         * **That difference is settled, not pending.** Those two govern *the game*,
                         * and a member who leaves the game leaves it everywhere. This is money a
                         * parent still owes a child, and hiding a debt from the person who has to
                         * pay it serves forgetting rather than the child — so her preference governs
                         * her own screens and stops there. `MemberProfile.Everyone` does not apply
                         * `Tally.AsSeenBy` for the same reason, and `waitingTotal` below adds up the
                         * same unsilenced figures. Do not "finish the job" by branching here: that
                         * would make a member's answer about her own screen into an answer about
                         * what a parent may see, which is a different question that was decided the
                         * other way.
                         */}
                        <CoinAmount amount={profile.owed} tone='pending' size='sm' />
                    </dd>
                </div>
            </dl>

            {/* The way in to helping with her day, and the only control this screen has ever had.
                Deliberately at the bottom, under the four rows: a card that led with an action would
                read as a thing to do about a person, and the standings above are the screen. */}
            {/* ⚠ **The visible label carries her name, and that is a correction made by running the
                app rather than a preference.** It read «Hjelp til i dag» on every card with the name
                only in the `aria-label`, which is the ordinary shape — and then measurement showed
                the name above it is not always there to read: at a 1280 px viewport the
                `xl:grid-cols-3` below fires while `PageShell variant='phone'` still caps the column
                at 38rem, so the cards are 192 px and every member's name truncates to **2 px wide**.
                A control that cannot say whose day it opens is a control a parent taps by guessing
                at an avatar. Saying it here also makes the visible and spoken names identical, which
                is what voice control wants anyway. The grid defect itself is older than this control
                and is recorded in
                `Planning/backlog/DEFECT-PLATFORM-the-second-caller-nobody-can-be.md`. */}
            <div className='flex flex-col gap-2'>
                <Button
                    variant='secondary'
                    size='md'
                    iconLeft='coin'
                    block
                    aria-label={format(strings.rewards.ledger.openFor, {
                        name: profile.name,
                    })}
                    onClick={() => onLedger(profile)}
                >
                    {strings.rewards.ledger.open}
                </Button>
                <Button
                    variant='secondary'
                    size='md'
                    iconLeft='list'
                    block
                    onClick={() => onHelp(profile)}
                >
                    {format(strings.chores.helping.open, { name: profile.name })}
                </Button>
            </div>
        </Card>
    );
};

/**
 * The household overview.
 *
 * ⚠ Not a leaderboard, and it must not become one. The order is the server's — role, then name — and
 * there is deliberately no sort control, no ranking, no position number, no "most" or "best", and no
 * card that looks different because of what is on it. See `familyPageState.ts` for the reasoning and
 * the guard specs.
 *
 * What it IS for: a parent seeing, in one place, where everyone stands and what is still owed, so
 * the payout queue is opened before somebody has been waiting a fortnight.
 */
export const FamilyView = ({
    profiles,
    isLoading,
    onHelp,
    onLedger,
}: FamilyViewProps) => {
    const f = strings.parent.family;
    const members = householdOrder(profiles);
    const waiting = waitingTotal(members);

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader title={f.title} subtitle={f.subtitle} />

            {members.length > 0 && (
                <Toolbar ariaLabel={f.waiting}>
                    <span className='text-home-caption font-bold tracking-[0.07em] text-home-text-tertiary uppercase'>
                        {f.waiting}
                    </span>
                    <CoinAmount amount={waiting} tone='pending' size='lg' />
                </Toolbar>
            )}

            {isLoading && members.length === 0 && (
                <EmptyState icon='clock' title={strings.parent.shared.loading} />
            )}

            {!isLoading && members.length === 0 && (
                <EmptyState
                    icon='house'
                    title={f.empty.title}
                    description={f.empty.description}
                />
            )}

            {/* ⚠ **Two columns at most, and the third one was removed rather than never written.**
                `xl:` reads the VIEWPORT, while the grid below sits inside a container that
                `PageShell variant='phone'` caps at 38rem — and `phone` is the default surface, so an
                ordinary 1280 px laptop fired the `xl:` breakpoint and laid three cards out in 608 px.
                Measured at 192 px per card: every member's name truncated to **two pixels wide**, on
                the one screen whose job is to show you who lives here, and the helping control under
                it overflowed its own card.

                Two columns is the conservative correction rather than the ideal one: `desktop`
                (72rem) and `wall` (100%) both have room for three and now draw two. The ideal fix is
                a container query, which Tailwind v4 supports and this repository does not use
                anywhere yet — introducing it is a design-system decision, and it is written up
                beside the measurement in
                `Planning/backlog/DEFECT-PLATFORM-the-second-caller-nobody-can-be.md`. */}
            {members.length > 0 && (
                <div className='grid gap-4 sm:grid-cols-2'>
                    {members.map((profile) => (
                        <FamilyCard
                            key={String(profile.memberId ?? profile.name)}
                            profile={profile}
                            onHelp={onHelp}
                            onLedger={onLedger}
                        />
                    ))}
                </div>
            )}

            {members.length > 0 && <p className={helperText}>{f.notARanking}</p>}
        </div>
    );
};
