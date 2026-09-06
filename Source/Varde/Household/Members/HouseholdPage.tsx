import { ArcContext } from '@cratis/arc.react';
import { useDialog } from '@cratis/arc.react/dialogs';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { NoAnswerNotice, NoAnswerScreen } from 'Components';

import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import {
    queryDataToShow,
    retainQueryAnswer,
    type RetainedQueryAnswer,
} from '../../queryAnswerState';
import { useIdentity } from '../../Identity/IdentityContext';
import { useQueryReach } from '../../useQueryReach';
import { AddMemberDialog, type AddMemberDialogProps } from './AddMemberDialog';
import { HouseholdView } from './HouseholdView';
import { AllMembers, type Member } from './Listing/Listing';
import { Rejoin } from './Rejoin/Rejoin';
import { SetPinSheet, type SetPinMember } from './SetPin/SetPinSheet';
import { SetRoleSheet, type SetRoleMember } from './SetRole/SetRoleSheet';
import { StepBackSheet, type StepBackMember } from './StepBack/StepBackSheet';
import { takenAvatars } from './householdPageState';

/**
 * Household administration container.
 *
 * `AllMembers` is observable, so a member added in the dialog appears in the table off the change
 * stream — including one added from another device, which is the case a refetch after `execute()`
 * would miss. The same is what refreshes the sign-in code column after `SetPin`: `RequiresPin` is
 * projected from `MemberPinSet` and `MemberPinCleared`, so the row updates itself and the sheet has
 * nothing to refetch.
 *
 * The screen itself is gated to the administrator by `AppShell`. `Add`, `SetRole`, `StepBack` and
 * `Rejoin` carry the same server role; `SetPin` separately admits the member changing their own
 * code. The gate is the courtesy and each command remains the authority boundary.
 */
export const HouseholdPage = () => {
    const { reconnectQueries } = useContext(ArcContext);
    // Only for scoping a kept form draft to whoever is typing — never for deciding what this screen
    // may do. That is `AppShell`'s gate and, behind it, `Add`'s own `[Roles(Administrator)]`.
    const { member, refresh: refreshIdentity } = useIdentity();
    // Only the table/cards choice hangs off this — see `MemberCards`. It is a question about how
    // much room a row has, not about which device somebody is holding.
    const { surface } = useSurfaceMode();
    const [membersResult] = AllMembers.use();
    const [rejoin] = Rejoin.use();
    const [AddMemberDialogWrapper, showAddMemberDialog] = useDialog<
        object,
        AddMemberDialogProps
    >(AddMemberDialog);

    const [changingCodeFor, setChangingCodeFor] = useState<SetPinMember | undefined>(
        undefined,
    );
    const [changingRoleFor, setChangingRoleFor] = useState<SetRoleMember | undefined>(
        undefined,
    );
    const [steppingBack, setSteppingBack] = useState<StepBackMember | undefined>(
        undefined,
    );
    const [rejoiningMemberId, setRejoiningMemberId] = useState<string | undefined>(
        undefined,
    );
    const [problems, setProblems] = useState<readonly string[]>([]);
    const [attempt, setAttempt] = useState(0);
    const [isRetrying, setIsRetrying] = useState(false);
    const lastMembers = useRef<RetainedQueryAnswer<Member[]> | undefined>(undefined);
    const householdKey = 'complete-household';
    const isRoster = (): boolean => true;

    lastMembers.current = retainQueryAnswer(
        membersResult,
        householdKey,
        lastMembers.current,
        isRoster,
    );
    const members =
        queryDataToShow(membersResult, householdKey, lastMembers.current, isRoster) ?? [];
    const taken = useMemo(() => takenAvatars(members), [members]);

    useEffect(() => {
        if (!member) return;

        const current = members.find(
            (candidate) => candidate.id.toString() === member.memberId.toString(),
        );
        if (current && (!current.isHere || current.role !== member.role)) {
            refreshIdentity();
        }
    }, [member, members, refreshIdentity]);

    const welcomeBack = useCallback(
        async (target: Member) => {
            if (rejoiningMemberId) return;

            setProblems([]);
            setRejoiningMemberId(target.id.toString());
            rejoin.memberId = target.id;
            const result = await rejoin.execute();
            setRejoiningMemberId(undefined);

            if (!result.isSuccess) {
                setProblems(
                    commandProblemsOrFallback(
                        result.validationResults.map((rejection) => rejection.message),
                        result.exceptionMessages,
                        strings.parent.household.rejoin.failed,
                    ),
                );
                return;
            }

            rejoin.clear();
            refreshIdentity();
        },
        [refreshIdentity, rejoin, rejoiningMemberId],
    );
    useEffect(() => {
        if (isRetrying && membersResult.isReady && membersResult.isSuccess) {
            setIsRetrying(false);
        }
    }, [isRetrying, membersResult.isReady, membersResult.isSuccess]);

    const reach = useQueryReach(
        membersResult.isPerforming || isRetrying,
        undefined,
        attempt,
    );
    const failed = !isRetrying && membersResult.isReady && !membersResult.isSuccess;
    const unreachable = failed || reach === 'unreachable';
    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        setIsRetrying(true);
        reconnectQueries?.();
    }, [reconnectQueries]);

    if (unreachable && members.length === 0) {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    return (
        <>
            {unreachable && <NoAnswerNotice stale onTryAgain={onTryAgain} />}
            <HouseholdView
                members={members}
                isLoading={reach === 'waiting'}
                surface={surface}
                onAddMember={() =>
                    void showAddMemberDialog({
                        taken,
                        memberId: member?.memberId.toString() ?? '',
                    })
                }
                onChangeCode={(target) => {
                    setProblems([]);
                    setChangingCodeFor({ id: target.id, name: target.name });
                }}
                onChangeRole={(target) => {
                    setProblems([]);
                    setChangingRoleFor({
                        id: target.id,
                        name: target.name,
                        role: target.role,
                    });
                }}
                onStepBack={(target) => {
                    setProblems([]);
                    setSteppingBack({ id: target.id, name: target.name });
                }}
                onRejoin={(target) => void welcomeBack(target)}
                rejoiningMemberId={rejoiningMemberId}
                problems={problems}
            />

            <AddMemberDialogWrapper {...({} as AddMemberDialogProps)} />

            <SetPinSheet
                member={changingCodeFor}
                onClose={() => setChangingCodeFor(undefined)}
            />

            <SetRoleSheet
                member={changingRoleFor}
                onClose={() => setChangingRoleFor(undefined)}
                onChanged={refreshIdentity}
            />

            <StepBackSheet
                member={steppingBack}
                onClose={() => setSteppingBack(undefined)}
                onChanged={refreshIdentity}
            />
        </>
    );
};
