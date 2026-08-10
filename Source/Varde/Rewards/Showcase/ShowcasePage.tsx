import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card, cn, CoinAmount, EmptyState, Icon, PageHeader, PageShell } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { useSignedInMember } from '../../Identity/IdentityContext';
import { RewardKind } from '../RewardId';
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

    const [showcase] = ShowcaseForMember.use({ memberId: member.memberId });

    const kiosk = surface === 'kiosk';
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
        <PageShell variant={surface} contentClassName='gap-6'>
            <PageHeader
                title={strings.rewards.showcase.title}
                size={kiosk ? 'kiosk' : 'md'}
                onBack={() => navigate('/')}
                actions={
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
                }
            />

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
                    {affordable.map(entry => (
                        <RewardRow key={entry.rewardId.toString()} entry={entry} tone='affordable'>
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
                    {savingUpFor.map(entry => (
                        <RewardRow key={entry.rewardId.toString()} entry={entry} tone='saving'>
                            <SavingBar progress={entry.progressTowards} />
                            <p className='text-home-body-s font-semibold text-home-coin-ink home-tnum'>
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
                    {locked.map(entry => (
                        <RewardRow key={entry.rewardId.toString()} entry={entry} tone='locked'>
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

/** One of the three bands, with its heading. */
const Band = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className='flex flex-col gap-3'>
        <h2 className='text-home-title-s font-bold text-home-text-primary'>{title}</h2>
        {children}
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
        className={cn('flex flex-col gap-3 border-2', toneClasses[tone])}
    >
        <div className='flex flex-wrap items-center gap-3'>
            <span
                className={cn(
                    'min-w-0 flex-1 text-home-title-s font-bold',
                    tone === 'locked' ? 'text-home-locked-ink' : 'text-home-text-primary'
                )}
            >
                {entry.title}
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

        <span className='text-home-body-s font-semibold text-home-text-tertiary'>
            {kindName(entry.kind)}
        </span>

        {children}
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
