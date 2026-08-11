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
import { householdOrder, waitingTotal } from './familyPageState';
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
     * ⚠ **This is the only control on this screen, and it was the only screen in the application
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
}

const countOfChores = (count: number): string =>
    count === 1 ? strings.parent.family.choresOne : format(strings.parent.family.choresMany, { count });

/**
 * One member's card.
 *
 * Every card is identical: same size, same fields, same order, same emphasis. That uniformity is the
 * design — a card that grows, glows or gains a badge because of what is on it turns a set of
 * standings into a ranking, and the difference between the two is whether a seven-year-old can look
 * at this screen and conclude she is losing.
 */
const FamilyCard = ({
    profile,
    onHelp,
}: {
    profile: MemberProfile;
    onHelp: (profile: MemberProfile) => void;
}) => {
    const f = strings.parent.family;
    const memberId = String(profile.memberId ?? profile.name);
    const progress = levelProgressOf(profile);

    return (
        <Card padding='md' className='flex flex-col gap-4'>
            <div className='flex items-center justify-between gap-4'>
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
                {/*
                 * ⚠ A member who has switched levels off has no badge here, and no bar under it.
                 * The server already zeroes both, so drawing them from the numbers alone would put
                 * "Level 1" and an empty bar on her card next to a sibling at level 5 — rendering a
                 * choice as a deficit, on the one screen whose whole design is that it must never
                 * rank anybody. `showsLevels` is what distinguishes the two, and it is the reason
                 * `MemberProfile` carries the flag at all.
                 */}
                {profile.showsLevels && <LevelBadge level={profile.level} size='md' />}
            </div>

            {profile.showsLevels && (
                <XpBar
                    progress={progress.progress}
                    level={progress.level}
                    xpToNextLevel={progress.atMaxLevel ? undefined : progress.xpToNextLevel}
                    atMaxLevel={progress.atMaxLevel}
                    size='sm'
                />
            )}

            {/* The four rows stay four whatever anybody has switched off. Only the value changes —
                a card that loses a row is a card that looks different for a reason a reader will
                try to interpret. */}
            <dl className='m-0 grid grid-cols-2 gap-3'>
                <div className='flex flex-col gap-1'>
                    <dt className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
                        {f.experience}
                    </dt>
                    <dd className='m-0 home-tnum text-home-body font-semibold text-home-text-primary'>
                        {profile.showsLevels ? (
                            <>
                                {profile.totalExperience} {strings.parent.shared.experienceSuffix}
                            </>
                        ) : (
                            f.optedOut
                        )}
                    </dd>
                </div>

                <div className='flex flex-col gap-1'>
                    <dt className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
                        {f.streak}
                    </dt>
                    <dd className='m-0 text-home-body font-semibold text-home-text-primary'>
                        {profile.showsStreak ? (
                            <StreakFlame days={profile.streak} size='sm' />
                        ) : (
                            f.optedOut
                        )}
                    </dd>
                </div>

                <div className='flex flex-col gap-1'>
                    <dt className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
                        {f.doneToday}
                    </dt>
                    <dd className='m-0 text-home-body font-semibold text-home-text-primary'>
                        {countOfChores(profile.choresDoneToday)}
                    </dd>
                </div>

                <div className='flex flex-col gap-1'>
                    <dt className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
                        {f.waiting}
                    </dt>
                    <dd className='m-0'>
                        {/*
                         * Dashed gold: earned, not yet handed over. Never "balance".
                         *
                         * ⚠ `profile.showsMoneyWaiting` arrives here and is deliberately NOT read,
                         * which is the one place on this card where a member's own answer is
                         * ignored — the two rows above honour `showsLevels` and `showsStreak`. The
                         * difference is that those govern the game, while this is money a parent
                         * still owes a child, and whether her presentation choice may hide a debt
                         * from the person who owes it is a household decision nobody has taken.
                         * `MemberProfile.Everyone` does not silence the figure either, so this view
                         * shows exactly what it showed before the setting gained a control. If that
                         * decision is ever taken the other way, this is the branch that takes it —
                         * and `waitingTotal` below has to follow, or the row and the total disagree.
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
            <Button
                variant='secondary'
                size='md'
                iconLeft='list'
                block
                onClick={() => onHelp(profile)}
            >
                {format(strings.chores.helping.open, { name: profile.name })}
            </Button>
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
export const FamilyView = ({ profiles, isLoading, onHelp }: FamilyViewProps) => {
    const f = strings.parent.family;
    const members = householdOrder(profiles);
    const waiting = waitingTotal(members);

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader title={f.title} subtitle={f.subtitle} />

            {members.length > 0 && (
                <Toolbar ariaLabel={f.waiting}>
                    <span className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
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
                    {members.map(profile => (
                        <FamilyCard
                            key={String(profile.memberId ?? profile.name)}
                            profile={profile}
                            onHelp={onHelp}
                        />
                    ))}
                </div>
            )}

            {members.length > 0 && <p className={helperText}>{f.notARanking}</p>}
        </div>
    );
};
