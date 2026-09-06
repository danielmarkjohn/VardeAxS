import { ArcContext } from '@cratis/arc.react';
import { useDialog } from '@cratis/arc.react/dialogs';
import { useCallback, useContext, useMemo, useState } from 'react';

import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { activeMembers } from '../../Household/Members/householdPageState';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useQueryReach } from '../../useQueryReach';
import { AllRewards } from './Catalog';
import { OfferRewardDialog, type OfferRewardDialogProps } from './OfferRewardDialog';
import { rewardsCatalogGate } from './rewardsPageState';
import { RewardsView } from './RewardsView';
import { Withdraw } from './Withdraw/Withdraw';

/**
 * The reward catalogue container.
 *
 * `AllRewards` is observable, so offering or withdrawing repaints off the change stream. Nothing is
 * hidden optimistically: a row that vanishes before the server has agreed is a row that has to come
 * back, and a catalogue that flickers is one nobody trusts.
 */
export const RewardsPage = () => {
    const { surface } = useSurfaceMode();
    const { reconnectQueries } = useContext(ArcContext);
    const [rewardsResult] = AllRewards.use();
    const [membersResult] = AllMembers.use();
    const [withdraw] = Withdraw.use();

    const [showWithdrawn, setShowWithdrawn] = useState(true);
    const [withdrawingRewardId, setWithdrawingRewardId] = useState<string | undefined>(
        undefined,
    );
    const [problems, setProblems] = useState<string[]>([]);
    /** Which attempt at reaching the house this is; see {@link useQueryReach}'s wait key. */
    const [attempt, setAttempt] = useState(0);

    const [OfferRewardDialogWrapper, showOfferRewardDialog] = useDialog<
        object,
        OfferRewardDialogProps
    >(OfferRewardDialog);

    const members = membersResult.data;

    const membersById = useMemo(
        () => new Map(members.map((member) => [member.id.toString(), member.name])),
        [members],
    );

    const recipients = useMemo(
        () =>
            activeMembers(members).map((member) => ({
                id: member.id.toString(),
                name: member.name,
            })),
        [members],
    );

    const onWithdraw = useCallback(
        async (rewardId: string) => {
            setWithdrawingRewardId(rewardId);
            setProblems([]);

            const reward = rewardsResult.data.find(
                (candidate) => candidate.id.toString() === rewardId,
            );
            if (!reward) {
                setWithdrawingRewardId(undefined);
                return;
            }

            withdraw.rewardId = reward.id;
            const commandResult = await withdraw.execute();
            setWithdrawingRewardId(undefined);

            if (commandResult.isSuccess) {
                withdraw.clear();
                return;
            }

            setProblems(
                commandProblemsOrFallback(
                    commandResult.validationResults.map(
                        (validation) => validation.message,
                    ),
                    commandResult.exceptionMessages,
                    strings.parent.shared.failed,
                ),
            );
        },
        [rewardsResult.data, withdraw],
    );

    /*
     * ── When the house stops answering ───────────────────────────────────────────────────────────
     *
     * Both queries ride the one SSE hub, so a hub that is gone is gone for both. No latch is needed
     * around `isPerforming` because these are observables: every delivered result is built with
     * `isPerforming: false` and there is no re-perform to raise it again, so the flag falls once and
     * stays down. `reconnectQueries` is the only recovery an observable has, and `attempt` is what
     * restarts the deadline so a tap during the outage does not redraw the notice it just cleared.
     */
    const isWaiting = rewardsResult.isPerforming || membersResult.isPerforming;
    const reach = useQueryReach(isWaiting, undefined, attempt);

    const onTryAgain = useCallback(() => {
        setAttempt((count) => count + 1);
        reconnectQueries?.();
    }, [reconnectQueries]);

    const gate = rewardsCatalogGate({
        hasAnswered: !isWaiting,
        hasRewards: rewardsResult.data.length > 0,
        unreachable: reach === 'unreachable',
    });

    // `AppShell` supplies the page shell; these are only what goes inside it.
    if (gate === 'waiting') {
        return (
            <EmptyState
                icon='clock'
                title={strings.app.loading}
                size='lg'
                headingLevel='h1'
            />
        );
    }

    if (gate === 'noAnswer') {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    return (
        <>
            <RewardsView
                rewards={rewardsResult.data}
                membersById={membersById}
                surface={surface}
                isLoading={rewardsResult.isPerforming}
                showWithdrawn={showWithdrawn}
                onToggleWithdrawn={() => setShowWithdrawn((current) => !current)}
                onOffer={() => void showOfferRewardDialog({ members: recipients })}
                onWithdraw={(rewardId) => void onWithdraw(rewardId)}
                withdrawingRewardId={withdrawingRewardId}
                problems={problems}
            />

            <OfferRewardDialogWrapper {...({} as OfferRewardDialogProps)} />
        </>
    );
};
