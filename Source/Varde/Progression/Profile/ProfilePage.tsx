import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Avatar,
    Button,
    Card,
    cn,
    CoinAmount,
    EmptyState,
    LevelBadge,
    NoAnswerNotice,
    NoAnswerScreen,
    PageHeader,
    PageShell,
    StreakFlame,
    XpBar,
} from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

// The recent past comes from `Progression/Done`, which composes it off `MemberCompletionLog` and
// drops the dates on the way out. This page used to derive the same section from today's BOARD,
// because the log had no query at all — which is why it could only ever be headed "Done today" and
// why the section reset to an empty circle every midnight. The board is no longer read here.
import { MemberPreferencesCard } from '../../Household/Members/Preferences/MemberPreferencesCard';
import { MyCodeCard } from '../../Household/Members/SetPin/MyCodeCard';
import {
    MyProfileCard,
    type ProfileIdentity,
} from '../../Household/Members/SetProfile/MyProfileCard';
import { useIdentity, useSignedInMember } from '../../Identity/IdentityContext';
import {
    queryDataToShow,
    retainQueryAnswer,
    type RetainedQueryAnswer,
} from '../../queryAnswerState';
import { useQueryReach } from '../../useQueryReach';
import { LedgerSheet } from '../../Rewards/Ledger/LedgerSheet';
import { DoneList } from '../Done/DoneList';
import { Mine as MyRecentWork, type MemberDone } from '../Done/Done';
import { belongsToMember, rowsOf } from '../Done/doneState';
import { ForMember as ProfileForMember, type MemberProfile } from './Profile';
import { figureTiles, hasLoaded, levelProgressOf } from './profileState';

/**
 * The row of figures, laid out for exactly the tiles this member asked for.
 *
 * Three literals rather than one interpolation: Tailwind scans source with a regex at build time, so
 * a class name built at runtime is never emitted — while the element inspector shows it applied.
 */
const tileColumnsFor = (count: number): string => {
    if (count === 4) return 'lg:grid-cols-4';
    if (count === 3) return 'lg:grid-cols-3';
    return 'lg:grid-cols-2';
};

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
    const { refresh: refreshIdentity } = useIdentity();
    const { surface } = useSurfaceMode();
    const navigate = useNavigate();

    const memberId = member.memberId;
    const [profile, refreshProfile] = ProfileForMember.use({ memberId });

    // No parameters: `Mine` takes the member from the session, so this list cannot be pointed at a
    // sibling. Called here rather than inside `DoneList` because a page owns its queries — and
    // because two components calling one generated query class leave one of them holding the
    // default, silently.
    const [recent, refreshRecent] = MyRecentWork.use();

    const memberKey = memberId.toString();
    const lastProfile = useRef<RetainedQueryAnswer<MemberProfile> | undefined>(undefined);
    lastProfile.current = retainQueryAnswer(
        profile,
        memberKey,
        lastProfile.current,
        hasLoaded,
    );
    const standing = queryDataToShow(profile, memberKey, lastProfile.current, hasLoaded);
    const hasProfile = standing !== undefined;
    const [attempt, setAttempt] = useState(0);
    const [ledgerOpen, setLedgerOpen] = useState(false);
    const [profileIdentity, setProfileIdentity] = useState<ProfileIdentity | undefined>(
        undefined,
    );
    const profileReach = useQueryReach(
        profile.isPerforming || !hasProfile,
        undefined,
        `${memberKey}:${attempt}`,
    );
    const profileFailed = profile.isReady && !profile.isSuccess;
    const profileUnreachable = profileFailed || profileReach === 'unreachable';

    const lastRecent = useRef<RetainedQueryAnswer<MemberDone> | undefined>(undefined);
    const recentBelongsToMember = (done: MemberDone): boolean =>
        belongsToMember(done, memberKey);
    lastRecent.current = retainQueryAnswer(
        recent,
        memberKey,
        lastRecent.current,
        recentBelongsToMember,
    );
    const recentData = queryDataToShow(
        recent,
        memberKey,
        lastRecent.current,
        recentBelongsToMember,
    );
    const hasRecent = recentData !== undefined;
    const [recentAttempt, setRecentAttempt] = useState(0);
    const recentReach = useQueryReach(
        recent.isPerforming || !hasRecent,
        undefined,
        `${memberKey}:${recentAttempt}`,
    );
    const recentFailed = recent.isReady && !recent.isSuccess;
    const recentUnreachable = recentFailed || recentReach === 'unreachable';

    useEffect(() => setProfileIdentity(undefined), [memberKey]);
    useEffect(() => {
        if (
            standing &&
            profileIdentity?.name === standing.name &&
            profileIdentity.avatar === standing.avatar
        ) {
            setProfileIdentity(undefined);
        }
    }, [profileIdentity, standing]);

    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        void refreshProfile({ memberId });
    }, [memberId, refreshProfile]);

    const onTryRecentAgain = useCallback(() => {
        setRecentAttempt((previous) => previous + 1);
        void refreshRecent();
    }, [refreshRecent]);

    const kiosk = surface === 'kiosk';

    /*
     * `'wall'`, never `variant={surface}`. `SurfaceMode` and `PageShellVariant` share three of four
     * member names, so passing the surface straight through type-checks and quietly asks for
     * `'kiosk'` — the board variant, which is `overflow-hidden` because nobody standing at a fridge
     * discovers content below the fold. This page is the other kind: it grows with the household's
     * history, so it must own a scroll rather than a clip. Today the clip does not bite, because
     * `#root` is `min-height: 100dvh` and the document grows past it; it would bite the moment any
     * ancestor bounds the height, and the variant is wrong either way.
     */
    const shellVariant = kiosk ? 'wall' : surface;

    if (!hasProfile) {
        return (
            <PageShell variant={shellVariant} contentClassName='gap-6'>
                <PageHeader
                    title={strings.progression.profile.title}
                    size={kiosk ? 'kiosk' : 'md'}
                    onBack={() => navigate('/')}
                />

                {profileUnreachable ? (
                    <NoAnswerScreen
                        surface={surface}
                        headingLevel='h2'
                        onTryAgain={onTryAgain}
                    />
                ) : (
                    <EmptyState
                        icon='clock'
                        title={strings.app.loading}
                        size='lg'
                        headingLevel='h2'
                    />
                )}
            </PageShell>
        );
    }

    const shownName = profileIdentity?.name ?? standing.name;
    const shownAvatar = profileIdentity?.avatar ?? standing.avatar;
    const progress = levelProgressOf(standing);
    const tiles = figureTiles(standing);

    return (
        <PageShell variant={shellVariant} contentClassName='gap-6'>
            <PageHeader
                title={strings.progression.profile.title}
                size={kiosk ? 'kiosk' : 'md'}
                onBack={() => navigate('/')}
            />

            {profileUnreachable && <NoAnswerNotice stale onTryAgain={onTryAgain} />}

            {/*
             * ── One band for who she is, rather than a centred stack ─────────────────────────────
             *
             * The stack was written for the phone and inherited by the wall tablet, where it cost
             * 620 px of the first screen to say a name and a level: avatar, name, badge and bar
             * each on a line of their own, centred in a column 1180 px wide. Measured at
             * 1280x800 the day's completions and the preference switches both started below the
             * fold, and the fold is where a child stops looking.
             *
             * Side by side they are the same four things in 250 px, and the reading is better —
             * face, name and level are one thought, and the bar belongs under the name it is
             * measuring rather than under the badge. The phone keeps the stack: `sm:` is 640 px,
             * which no phone this household owns reaches in portrait.
             *
             * ⚠ `showsLevels` and `showsStreak` are honoured here, not just on the server. The
             * server already zeroes the numbers a member switched off — but a zeroed level still
             * draws as "Level 1" with an empty bar under it, and a member who has just turned the
             * game off would read that as the switch having done nothing. `MemberProfile` carries
             * the two flags for exactly this: they are what tells a reader the zero is a silence
             * rather than a score. Drawing the badge from the number alone is the bug the flags
             * exist to prevent.
             */}
            <Card
                padding='lg'
                className='flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7'
            >
                <Avatar
                    name={shownName}
                    avatar={shownAvatar}
                    seed={standing.memberId.toString()}
                    size='xl'
                />

                {/*
                 * `w-full` is load-bearing on the phone: the card centres its children, which makes
                 * this column shrink to the width of the name, and `XpBar`'s own `w-full` then
                 * resolves against that — a progress bar the width of the word "Emily". In the row
                 * layout `flex-1` wins on the main axis, so it costs nothing there.
                 */}
                <div className='flex w-full min-w-0 flex-1 flex-col items-center gap-4 sm:items-start'>
                    <p
                        className={cn(
                            'font-bold text-home-text-primary',
                            kiosk ? 'text-home-display' : 'text-home-title-m',
                        )}
                    >
                        {shownName}
                    </p>
                    {standing.showsLevels && (
                        <XpBar
                            progress={progress.progress}
                            level={progress.level}
                            xpToNextLevel={
                                progress.atMaxLevel ? undefined : progress.xpToNextLevel
                            }
                            atMaxLevel={progress.atMaxLevel}
                            size={kiosk ? 'kiosk' : 'lg'}
                        />
                    )}
                </div>

                {standing.showsLevels && (
                    <LevelBadge level={progress.level} size={kiosk ? 'kiosk' : 'lg'} />
                )}
            </Card>

            {/*
             * One row of figures on any surface wide enough for it. The count is branched rather
             * than interpolated — Tailwind scans source with a regex, so a built class name is
             * never emitted while the inspector shows it applied — and it is branched at all
             * because three tiles in a four-column track leaves a hole where the streak would be,
             * which reads as something missing rather than something switched off.
             *
             * ⚠ Both optional tiles are gated on the member's own answer, never on the number. The
             * server zeroes the streak and, for the member reading her own profile, the money she
             * asked not to see — so a tile drawn from the value alone shows a cold flame and a
             * dashed `0 kr`, which is the choice rendered as a deficit. `figureTiles` is the one
             * place that decides, and it is specced.
             */}
            <div
                className={cn(
                    'grid grid-cols-1 gap-4 sm:grid-cols-2',
                    tileColumnsFor(tiles.count),
                )}
            >
                {tiles.showsStreak && (
                    <StatTile label={strings.progression.profile.streak}>
                        <StreakFlame
                            days={standing.streak}
                            size={kiosk ? 'kiosk' : 'lg'}
                        />
                    </StatTile>
                )}

                {tiles.showsWaiting && (
                    <StatTile label={strings.progression.profile.waiting}>
                        {/* Dashed outline, always. The money has not moved and the screen must not
                            suggest it has. */}
                        <CoinAmount
                            amount={standing.owed}
                            tone='pending'
                            size={kiosk ? 'kiosk' : 'xl'}
                        />
                    </StatTile>
                )}

                <StatTile label={strings.progression.profile.earned}>
                    <CoinAmount
                        amount={standing.totalEarned}
                        tone='coin'
                        size={kiosk ? 'xl' : 'lg'}
                    />
                </StatTile>

                <StatTile label={strings.progression.profile.handedOver}>
                    <CoinAmount
                        amount={standing.totalPaidOut}
                        tone='plain'
                        size={kiosk ? 'xl' : 'lg'}
                    />
                </StatTile>
            </div>

            <Button
                variant='secondary'
                size='child'
                iconLeft='coin'
                block
                onClick={() => setLedgerOpen(true)}
            >
                {strings.rewards.ledger.open}
            </Button>

            {/*
             * What she has done beside the switches, two thirds to one, and the ratio is the point:
             * the work is the reason she opened this screen, and the switches are furniture. They
             * were stacked, which put D11's way in a full screen below the last completion on the
             * wall tablet — a control that works perfectly and that nobody scrolls to.
             *
             * `items-start` so the shorter of the two does not stretch to match the taller; a
             * preferences card padded out to the height of a busy week looks like a bug.
             */}
            <div className='grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start'>
                <div className='lg:col-span-2'>
                    <DoneList
                        rows={rowsOf(recentData ?? recent.data)}
                        hasAnswered={hasRecent}
                        kiosk={kiosk}
                        unreachable={recentUnreachable}
                        onTryAgain={onTryRecentAgain}
                    />
                </div>

                {/*
                 * Decision D11's way in, and it is on this screen for a reason — see the remarks on
                 * `MemberPreferencesCard`. Always in the same place: a member looking for her own
                 * progress finds it first, and the switches for the game sit beside it rather than
                 * in front of it.
                 */}
                {/*
                 * ⚠ `onSaved` re-reads THIS page's profile, and the arguments are passed again.
                 * `PerformQuery` hands whatever it is given straight to `queryInstance.perform`, so
                 * a bare `refreshProfile()` re-performs a query whose required `memberId` is
                 * undefined — no GET is issued, the result falls back to the generated `{}` default,
                 * `hasLoaded` goes false and the whole screen drops to its loading state after a
                 * save that succeeded. That exact shape cost this panel a day already; see the
                 * remarks on `MemberPresentationContext.refresh`.
                 *
                 * Why it is needed at all: the switches govern figures composed by `MemberProfile`,
                 * which is a different query from the preferences the card refreshes for itself. Off
                 * this callback, the tile a member just switched off holds its value until she
                 * navigates away and back — measured in a browser, the switch moved inside a second
                 * while the coin above it stayed for five.
                 */}
                {/*
                 * A column, so the code card stacks under the switches rather than being
                 * auto-placed onto a second grid row in column one — the exact trap
                 * `MemberPreferencesCard`'s own wrapper comment records, one level up.
                 */}
                <div className='flex flex-col gap-6'>
                    <MyProfileCard
                        memberId={memberId}
                        name={shownName}
                        avatar={shownAvatar}
                        onChanged={(identity) => {
                            setProfileIdentity(identity);
                            refreshIdentity();
                            void refreshProfile({ memberId });
                        }}
                    />

                    <MemberPreferencesCard
                        memberId={memberId}
                        onSaved={() => void refreshProfile({ memberId })}
                    />

                    {/*
                     * ⚠ Her own sign-in code, and this is the whole reachability of the ruling that
                     * a member may change it. `SetPin` was `[Roles(Administrator)]`, so the answer
                     * to "my sister has watched me type mine" was *find an administrator* — which
                     * makes the credential's own purpose unserviceable, because the threat the PIN
                     * answers is a sibling. The command is open to every member now and
                     * `SetPinValidator` decides whose is whose; this is the way in.
                     */}
                    <MyCodeCard />
                </div>
            </div>

            <LedgerSheet
                open={ledgerOpen}
                memberId={memberId}
                name={shownName}
                onClose={() => setLedgerOpen(false)}
            />
        </PageShell>
    );
};

/**
 * One labelled figure. The label is under the value, because the value is what she is looking for.
 *
 * `justify-center` rather than `justify-start`: in a row of four the tiles hold values of different
 * heights — a flame, a dashed coin, two plain ones — and a top-aligned row of them reads as four
 * unrelated cards rather than one set of figures.
 */
const StatTile = ({ label, children }: { label: string; children: ReactNode }) => (
    <Card
        padding='md'
        className='flex flex-col items-center justify-center gap-2 text-center'
    >
        {children}
        <span className='text-home-body-s font-semibold text-home-text-tertiary'>
            {label}
        </span>
    </Card>
);
