import {
    Avatar,
    Button,
    ChoreCard,
    CoinAmount,
    cn,
    EmptyState,
    LevelBadge,
    PageShell,
    pressable,
    StreakFlame,
    transitionBase,
    XpBar,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { isParent } from '../../appShellState';
import { levelProgressOf } from '../../Progression/Profile/profileState';
import type { MemberProfile } from '../../Progression/Profile/Profile';
import type { BoardCard, BoardGroups } from './boardState';
import { isBoardBare, isDayComplete, totalsFor } from './boardState';

/** Props for {@link BoardView}. */
export interface BoardViewProps {
    /** The member's standing — everything above the fold comes from here. */
    profile: MemberProfile;
    /** Today's chores, already sorted into bands by `buildBoard`. */
    groups: BoardGroups;
    /** Which surface this is being drawn on. Only the sizes differ; the layout does not. */
    surface: SurfaceMode;
    /** Play the level-badge pop and show the "Level 7!" line. */
    levellingUp: boolean;
    /** Called when a card is tapped. */
    onComplete: (card: BoardCard) => void;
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
    surface,
    levellingUp,
    onComplete,
    onOpenProfile,
    onOpenRewards,
    onOpenParentScreens,
    onSignOut,
    error,
}: BoardViewProps) => {
    const kiosk = surface === 'kiosk';
    const progress = levelProgressOf(profile);
    const totals = totalsFor(groups.done);
    const dayComplete = isDayComplete(groups);
    const bare = isBoardBare(groups);

    /** Every control a child touches is `child` at the smallest, `kiosk` at arm's length. */
    const buttonSize = kiosk ? 'kiosk' : 'child';
    const cardVariant = kiosk ? 'kiosk' : 'phone';

    const levelsToGo = (levels: number): string =>
        levels === 1
            ? strings.chores.board.oneLevelToGo
            : format(strings.chores.board.levelsToGo, { levels });

    const renderCard = (card: BoardCard) => (
        <ChoreCard
            key={card.id}
            title={card.entry.title}
            // The board carries no separate difficulty: `unlocksAt` IS how hard a chore is, which
            // is why it is also the level that reveals it. See UnlockLadder.
            difficulty={card.entry.unlocksAt}
            reward={card.reward}
            experience={card.entry.experience}
            status={card.status}
            variant={cardVariant}
            busy={card.busy}
            celebrating={card.celebrating}
            lockedReason={card.status === 'locked' ? levelsToGo(card.levelsUntilUnlocked) : undefined}
            onComplete={card.status === 'due' ? () => onComplete(card) : undefined}
            // A rejected completion shakes and stays exactly where it was. A chore that vanished
            // and came back would be worse than one that never moved.
            className={card.failed ? 'animate-home-shake' : undefined}
        />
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
                        <StreakFlame days={profile.streak} size={kiosk ? 'kiosk' : 'md'} />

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

                    <LevelBadge
                        level={progress.level}
                        size={kiosk ? 'kiosk' : 'md'}
                        celebrating={levellingUp}
                    />
                </div>

                <XpBar
                    progress={progress.progress}
                    level={progress.level}
                    xpToNextLevel={progress.atMaxLevel ? undefined : progress.xpToNextLevel}
                    atMaxLevel={progress.atMaxLevel}
                    size={kiosk ? 'kiosk' : 'md'}
                    animated={levellingUp}
                />

                {/* The second beat of a level-up: one gold line, no modal, nothing to dismiss. */}
                {levellingUp && (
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
            </header>

            {/* On the kiosk the board should not scroll, but clipping a chore out of existence is
                worse than a scrollbar nobody uses — so it degrades to scrolling rather than lying. */}
            <div className={cn('flex flex-col gap-4', kiosk && 'min-h-0 flex-1 overflow-y-auto')}>
                {bare && (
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

/** A labelled rule between two bands of cards. */
const Divider = ({ label }: { label: string }) => (
    <div className='flex items-center gap-3 pt-2'>
        <span aria-hidden='true' className='h-0.5 flex-1 rounded-home-pill bg-home-border-subtle' />
        <span className='text-home-body-s font-bold text-home-text-tertiary'>{label}</span>
        <span aria-hidden='true' className='h-0.5 flex-1 rounded-home-pill bg-home-border-subtle' />
    </div>
);
