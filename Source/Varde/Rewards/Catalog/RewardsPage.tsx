import { useDialog } from '@cratis/arc.react/dialogs';
import { useCallback, useMemo, useState } from 'react';

import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { AllRewards } from './Catalog';
import { OfferRewardDialog, type OfferRewardDialogProps } from './OfferRewardDialog';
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
    const [rewardsResult] = AllRewards.use();
    const [membersResult] = AllMembers.use();
    const [withdraw] = Withdraw.use();

    const [showWithdrawn, setShowWithdrawn] = useState(true);
    const [withdrawingRewardId, setWithdrawingRewardId] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<string[]>([]);

    const [OfferRewardDialogWrapper, showOfferRewardDialog] = useDialog<
        object,
        OfferRewardDialogProps
    >(OfferRewardDialog);

    const members = membersResult.data;

    const membersById = useMemo(
        () => new Map(members.map(member => [member.id.toString(), member.name])),
        [members]
    );

    const recipients = useMemo(
        () => members.map(member => ({ id: member.id.toString(), name: member.name })),
        [members]
    );

    const onWithdraw = useCallback(
        async (rewardId: string) => {
            setWithdrawingRewardId(rewardId);
            setProblems([]);

            const reward = rewardsResult.data.find(
                candidate => candidate.id.toString() === rewardId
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
                    commandResult.validationResults.map(validation => validation.message),
                    commandResult.exceptionMessages,
                    strings.parent.shared.failed
                )
            );
        },
        [rewardsResult.data, withdraw]
    );

    return (
        <>
            <RewardsView
                rewards={rewardsResult.data}
                membersById={membersById}
                surface={surface}
                isLoading={rewardsResult.isPerforming}
                showWithdrawn={showWithdrawn}
                onToggleWithdrawn={() => setShowWithdrawn(current => !current)}
                onOffer={() => void showOfferRewardDialog({ members: recipients })}
                onWithdraw={rewardId => void onWithdraw(rewardId)}
                withdrawingRewardId={withdrawingRewardId}
                problems={problems}
            />

            <OfferRewardDialogWrapper {...({} as OfferRewardDialogProps)} />
        </>
    );
};
