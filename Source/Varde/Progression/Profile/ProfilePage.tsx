import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Avatar,
    Card,
    cn,
    CoinAmount,
    EmptyState,
    Icon,
    LevelBadge,
    PageHeader,
    PageShell,
    StreakFlame,
    XpBar,
} from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

// The completions the profile lists come from the board rather than from a query of their own:
// `MemberCompletionLog` has no query method, so the only completions the frontend can see are the
// ones today's board reports as done. That is a real limit, and it is why this section is headed
// "Done today" rather than "Lately" — it promises exactly what it can deliver.
import { ForMember as BoardForMember } from '../../Chores/Board/Board';
import { buildBoard, totalsFor, type BoardCard } from '../../Chores/Board/boardState';
import { MemberPreferencesCard } from '../../Household/Members/Preferences/MemberPreferencesCard';
import { useSignedInMember } from '../../Identity/IdentityContext';
import { ForMember as ProfileForMember } from './Profile';
import { hasLoaded, levelProgressOf } from './profileState';

/**
 * The child's progress screen — "look how far I have come".
 *
 * Reached by tapping her own face on the board, and the one place in the app where the numbers are
 * allowed to be big. Two things are deliberately absent: any comparison with a sibling, and any
 * framing of money as a balance. A reward is earned in the app and *handed over* in the kitchen,
 * and the dashed `'pending'` coin is the visual difference between "you have this" and "you are
 * owed this".
 */
export const ProfilePage = () => {
    const member = useSignedInMember();
    const { surface } = useSurfaceMode();
    const navigate = useNavigate();

    const memberId = member.memberId;
    const [profile] = ProfileForMember.use({ memberId });
    const [board] = BoardForMember.use({ memberId });

    const kiosk = surface === 'kiosk';

    if (!hasLoaded(profile.data)) {
        return (
            <PageShell variant={surface}>
                <EmptyState icon='clock' title={strings.app.loading} size='lg' />
            </PageShell>
        );
    }

    const standing = profile.data;
    const progress = levelProgressOf(standing);
    const done = buildBoard(board.data).done;
    const totals = totalsFor(done);

    return (
        <PageShell variant={surface} contentClassName='gap-6'>
            <PageHeader
                title={strings.progression.profile.title}
                size={kiosk ? 'kiosk' : 'md'}
                onBack={() => navigate('/')}
            />

            {/*
             * ⚠ `showsLevels` and `showsStreak` are honoured here, not just on the server. The
             * server already zeroes the numbers a member switched off — but a zeroed level still
             * draws as "Level 1" with an empty bar under it, and a member who has just turned the
             * game off would read that as the switch having done nothing. `MemberProfile` carries
             * the two flags for exactly this: they are what tells a reader the zero is a silence
             * rather than a score. Drawing the badge from the number alone is the bug the flags
             * exist to prevent.
             */}
            <div className='flex flex-col items-center gap-4'>
                <Avatar
                    name={standing.name}
                    avatar={standing.avatar}
                    seed={standing.memberId.toString()}
                    size='xl'
                />
                <p className='text-home-title-m font-bold text-home-text-primary'>{standing.name}</p>
                {standing.showsLevels && (
                    <LevelBadge level={progress.level} size={kiosk ? 'kiosk' : 'lg'} />
                )}
            </div>

            {standing.showsLevels && (
                <XpBar
                    progress={progress.progress}
                    level={progress.level}
                    xpToNextLevel={progress.atMaxLevel ? undefined : progress.xpToNextLevel}
                    atMaxLevel={progress.atMaxLevel}
                    size={kiosk ? 'kiosk' : 'lg'}
                />
            )}

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                {standing.showsStreak && (
                    <StatTile label={strings.progression.profile.streak}>
                        <StreakFlame days={standing.streak} size={kiosk ? 'kiosk' : 'lg'} />
                    </StatTile>
                )}

                <StatTile label={strings.progression.profile.waiting}>
                    {/* Dashed outline, always. The money has not moved and the screen must not
                        suggest it has. */}
                    <CoinAmount amount={standing.owed} tone='pending' size={kiosk ? 'kiosk' : 'xl'} />
                </StatTile>

                <StatTile label={strings.progression.profile.earned}>
                    <CoinAmount amount={standing.totalEarned} tone='coin' size={kiosk ? 'xl' : 'lg'} />
                </StatTile>

                <StatTile label={strings.progression.profile.handedOver}>
                    <CoinAmount amount={standing.totalPaidOut} tone='plain' size={kiosk ? 'xl' : 'lg'} />
                </StatTile>
            </div>

            <section className='flex flex-col gap-3'>
                <h2 className='text-home-title-s font-bold text-home-text-primary'>
                    {strings.progression.profile.doneToday}
                </h2>

                {done.length === 0 ? (
                    <EmptyState icon='circle' title={strings.progression.profile.nothingToday} />
                ) : (
                    <>
                        {done.map(card => (
                            <CompletionRow key={card.id} card={card} />
                        ))}
                        <p className='text-right text-home-body font-bold text-home-text-secondary home-tnum'>
                            {totals.experience} {strings.chores.card.experienceSuffix}
                        </p>
                    </>
                )}
            </section>

            {/*
             * Decision D11's way in, and it is on this screen for a reason — see the remarks on
             * `MemberPreferencesCard`. Last, and always in the same place: a member looking for her
             * own progress finds it first, and the switches for the game are underneath it rather
             * than in front of it.
             */}
            <MemberPreferencesCard memberId={memberId} />
        </PageShell>
    );
};

/** One labelled figure. The label is under the value, because the value is what she is looking for. */
const StatTile = ({ label, children }: { label: string; children: ReactNode }) => (
    <Card padding='md' className='flex flex-col items-center gap-2 text-center'>
        {children}
        <span className='text-home-body-s font-semibold text-home-text-tertiary'>{label}</span>
    </Card>
);

/** One chore she finished today, with what it was worth. */
const CompletionRow = ({ card }: { card: BoardCard }) => (
    <Card padding='sm' elevated={false} className='flex items-center gap-3'>
        <Icon name='check-circle' size={28} strokeWidth={2.4} className='text-home-done-fill' />
        <span className='min-w-0 flex-1 truncate text-home-body-l font-semibold text-home-text-primary'>
            {card.entry.title}
        </span>
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-home-pill px-3 py-1 font-bold home-tnum',
                'bg-home-xp-track text-home-xp-ink text-home-body-s'
            )}
        >
            +{card.entry.experience} {strings.chores.card.experienceSuffix}
        </span>
        {/* A plikt shows nothing here either — the absence of money IS the statement. */}
        {card.reward !== undefined && card.reward > 0 && (
            <CoinAmount amount={card.reward} tone='coin' size='sm' signed />
        )}
    </Card>
);
