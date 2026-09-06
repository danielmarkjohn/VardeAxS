import { useCallback, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Card,
    cn,
    CoinAmount,
    EmptyState,
    Icon,
    NoAnswerScreen,
    PageHeader,
    PageShell,
} from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { useSignedInMember } from '../../Identity/IdentityContext';
import { useQueryReach } from '../../useQueryReach';
import { RewardKind } from '../RewardKind';
import { ForMember as ShowcaseForMember, type ShowcaseEntry } from './Showcase';

/** The household's own word for what a reward actually is. Untranslated in both languages. */
const kindName = (kind: RewardKind): string => {
    switch (kind) {
        case RewardKind.cash:
            return strings.rewards.kind.cash.name;
        case RewardKind.experience:
            return strings.rewards.kind.experience.name;
        case RewardKind.savingsGoal:
            return strings.rewards.kind.savingsGoal.name;
        default:
            return '';
    }
};

/**
 * What the child can spend what she has earned on.
 *
 * Three bands, in this order, and the order is the argument: what she can have **now**, what she is
 * **saving towards**, and what another level or two would **open up**. The last band is the whole
 * payoff of the unlock ladder — levels gate availability and never change a price, so a locked
 * reward is a promise about what is coming rather than a price she cannot meet.
 *
 * Read-only by design. Claiming a reward is a conversation with a parent that happens in the
 * kitchen; this screen is the thing she brings to it.
 */
export const ShowcasePage = () => {
    const member = useSignedInMember();
    const { surface } = useSurfaceMode();
    const navigate = useNavigate();

    const [showcase, refreshShowcase] = ShowcaseForMember.use({
        memberId: member.memberId,
    });

    /*
     * ── The balance is the reason this screen needed a deadline ──────────────────────────────────
     *
     * ⚠ **`data.spendable ?? 0` reads a failed query as nought kroner.** The generated `defaultValue`
     * is `{}`, and Arc leaves a query that failed at the transport reporting `isSuccess: true,
     * isPerforming: true` for ever (`queryReachState.ts`) — so a dropped LAN drew a complete header
     * over «Du har 0 kr» to a child with 55 kr saved. That is worse than a spinner by the same
     * argument `mayClaimNothingToday` makes about an empty board: a spinner is visibly ignorant, and
     * a zero is a specific, checkable, wrong statement about her own money.
     *
     * The empty state below was already guarded the right way round and stays as it is; what was
     * missing is that nothing ever ended the wait, and that the header claimed a figure meanwhile.
     */
    const answeredFor = useRef<string | undefined>(undefined);
    const memberKey = member.memberId.toString();
    if (!showcase.isPerforming) answeredFor.current = memberKey;
    const hasAnswered = answeredFor.current === memberKey;

    /*
     * ⚠ The wait key is what lets the *Try again* below work during the outage it appears in. The tap
     * re-performs a query that is still out, so `isPerforming` never goes false across it and the
     * clock would otherwise still hold the first wait — redrawing the notice in the frame she cleared
     * it. `memberKey` rides along for the switch-mid-flight case the ref above already guards.
     */
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(
        showcase.isPerforming,
        undefined,
        `${memberKey}:${attempt}`,
    );

    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        void refreshShowcase({ memberId: member.memberId });
    }, [member.memberId, refreshShowcase]);

    const kiosk = surface === 'kiosk';

    /*
     * `'wall'`, never `variant={surface}`. `SurfaceMode` and `PageShellVariant` share three of four
     * member names, so passing the surface straight through type-checks and quietly asks for
     * `'kiosk'` — the board variant, which is `overflow-hidden` because the always-on board must
     * never hide anything below a fold nobody will scroll past. The catalogue is the opposite kind
     * of page: it is three bands that grow every time a parent adds a prize, so it must own a
     * scroll rather than a clip. Today the clip does not bite — `#root` is `min-height: 100dvh`, so
     * the document grows past the viewport instead — but it would the moment an ancestor bounds the
     * height, and asking for the board's layout on a page that is not the board is wrong anyway.
     */
    const shellVariant = kiosk ? 'wall' : surface;

    const data = showcase.data;
    const affordable = data.affordable ?? [];
    const savingUpFor = data.savingUpFor ?? [];
    const locked = data.locked ?? [];
    const nothingAtAll = affordable.length + savingUpFor.length + locked.length === 0;

    const levelsToGo = (levels: number): string =>
        levels === 1
            ? strings.rewards.showcase.oneLevelToGo
            : format(strings.rewards.showcase.levelsToGo, { levels });

    return (
        <PageShell variant={shellVariant} contentClassName='gap-6'>
            <PageHeader
                title={strings.rewards.showcase.title}
                size={kiosk ? 'kiosk' : 'md'}
                onBack={() => navigate('/')}
                /* ⚠ No figure until the query has spoken. `?? 0` on an unanswered query is not a
                   placeholder, it is a claim about her savings — and the header is exactly where she
                   looks to check them. The back control stays whatever happens: on a wall tablet
                   there is no address bar, so a screen that cannot say anything must at least still
                   let her leave. */
                actions={
                    hasAnswered ? (
                        <span className='flex items-center gap-3'>
                            <span className='text-home-body-l font-semibold text-home-text-secondary'>
                                {strings.rewards.showcase.youHave}
                            </span>
                            <CoinAmount
                                amount={data.spendable ?? 0}
                                tone='coin'
                                size={kiosk ? 'kiosk' : 'xl'}
                            />
                        </span>
                    ) : undefined
                }
            />

            {!hasAnswered && reach === 'unreachable' && (
                <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />
            )}

            {nothingAtAll && !showcase.isPerforming && (
                <EmptyState
                    icon='trophy'
                    size='lg'
                    title={strings.rewards.showcase.empty}
                    description={strings.rewards.showcase.emptyHint}
                />
            )}

            {affordable.length > 0 && (
                <Band title={strings.rewards.showcase.affordable}>
                    {affordable.map((entry) => (
                        <RewardRow
                            key={entry.rewardId.toString()}
                            entry={entry}
                            tone='affordable'
                        >
                            <Icon
                                name='check-circle'
                                size={kiosk ? 40 : 30}
                                strokeWidth={2.4}
                                className='text-home-done-fill'
                            />
                        </RewardRow>
                    ))}
                </Band>
            )}

            {savingUpFor.length > 0 && (
                <Band title={strings.rewards.showcase.savingUpFor}>
                    {savingUpFor.map((entry) => (
                        <RewardRow
                            key={entry.rewardId.toString()}
                            entry={entry}
                            tone='saving'
                        >
                            <SavingBar progress={entry.progressTowards} />
                            <p className='home-tnum text-home-body-s font-semibold text-home-coin-ink'>
                                {format(strings.rewards.showcase.stillNeeded, {
                                    amount: entry.stillNeeded,
                                })}
                            </p>
                        </RewardRow>
                    ))}
                </Band>
            )}

            {locked.length > 0 && (
                <Band title={strings.rewards.showcase.locked}>
                    {locked.map((entry) => (
                        <RewardRow
                            key={entry.rewardId.toString()}
                            entry={entry}
                            tone='locked'
                        >
                            <span className='inline-flex items-center gap-2 text-home-body-s font-semibold text-home-locked-ink'>
                                <Icon name='lock' size={20} />
                                {levelsToGo(entry.levelsUntilUnlocked)}
                            </span>
                        </RewardRow>
                    ))}
                </Band>
            )}
        </PageShell>
    );
};

/**
 * One of the three bands, with its heading.
 *
 * The rewards tile rather than stack, and the reason is the wall tablet. One reward per row put a
 * ten-character title and a price at opposite ends of a 1180 px card with nothing in between, and
 * five prizes came to a page 1458 px tall — so the saving goal she is working towards, and every
 * locked prize behind it, sat below the fold of the one screen whose entire job is to show her what
 * is coming. Three across is the same five prizes in a page of 1040 px, and the band headings
 * survive as the thing that makes the order — now, saving for, later — readable at a glance.
 *
 * The phone keeps one per row: `sm:` is 640 px and no phone here reaches it in portrait.
 */
const Band = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className='flex flex-col gap-3'>
        <h2 className='text-home-title-s font-bold text-home-text-primary'>{title}</h2>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {children}
        </div>
    </section>
);

/** How a reward row is drawn. Each tone carries an icon and a fill, never colour alone. */
type RewardTone = 'affordable' | 'saving' | 'locked';

const toneClasses: Record<RewardTone, string> = {
    affordable: 'bg-home-done-soft border-home-done-border',
    saving: 'bg-home-surface border-home-coin-fill',
    locked: 'bg-home-locked-soft border-home-locked-border',
};

/** One reward: what it is called, what kind of thing it is, what it costs, and where she stands. */
const RewardRow = ({
    entry,
    tone,
    children,
}: {
    entry: ShowcaseEntry;
    tone: RewardTone;
    children?: ReactNode;
}) => (
    <Card
        padding='md'
        bordered={false}
        className={cn('flex h-full flex-col gap-3 border-2', toneClasses[tone])}
    >
        {/*
         * The title owns a line of its own, and the price sits with the kind under it. Sharing the
         * top line cost the title half the tile — "Filmkveld med popcorn" came out as three words
         * on three lines beside a price with room to spare — and the title is the thing she is
         * choosing between. What it costs and what sort of thing it is are one thought and read
         * well together.
         */}
        <span
            className={cn(
                'text-home-title-s font-bold',
                tone === 'locked' ? 'text-home-locked-ink' : 'text-home-text-primary',
            )}
        >
            {entry.title}
        </span>

        <div className='flex flex-wrap items-center gap-3'>
            <span className='min-w-0 flex-1 text-home-body-s font-semibold text-home-text-tertiary'>
                {kindName(entry.kind)}
            </span>

            {/* A cash-out is priced at nothing on purpose — it asks for the balance rather than
                spending a fixed amount of it — so there is no number to show. */}
            {entry.price > 0 && (
                <CoinAmount
                    amount={entry.price}
                    tone={tone === 'locked' ? 'muted' : 'coin'}
                    size='lg'
                />
            )}
        </div>

        {/*
         * `mt-auto` so the tick, the saving bar and the lock line all sit on the tile's bottom edge
         * however tall its title ran. In a row of three, one two-line title otherwise steps its
         * neighbours' footers up by a line each and the row stops reading as a row.
         */}
        {children && <div className='mt-auto flex flex-col gap-2'>{children}</div>}
    </Card>
);

/**
 * How far the work has carried her towards the price.
 *
 * The number behind it is everything she has ever earned measured against the price, **not** what
 * is left in her wallet — so it only ever grows, and a parent settling up never makes it shrink.
 * The `{amount} kr to go` line beneath answers the wallet question instead, and the two are
 * allowed to disagree: a full bar above "40 kr to go" means she did the work and then took the
 * money home. See the remarks on `ShowcaseEntry` for the ruling.
 *
 * Deliberately NOT the gold gradient: that belongs to the XP bar and nothing else, which is what
 * makes experience findable at a glance on a busy screen. This is a flat coin-coloured fill.
 */
const SavingBar = ({ progress }: { progress: number }) => {
    const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);

    return (
        <div
            role='progressbar'
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={format(strings.rewards.showcase.earnedSoFar, { percent })}
            className='h-5 w-full overflow-hidden rounded-home-pill bg-home-muted shadow-home-inset'
        >
            <div
                className='h-full rounded-home-pill bg-home-coin-fill transition-[width] duration-[var(--home-duration-celebrate)] ease-home-out'
                style={{ width: `${percent}%` }}
            />
        </div>
    );
};
