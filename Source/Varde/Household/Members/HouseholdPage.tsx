import { useDialog } from '@cratis/arc.react/dialogs';
import { useMemo, useState } from 'react';

import { AddMemberDialog, type AddMemberDialogProps } from './AddMemberDialog';
import { HouseholdView } from './HouseholdView';
import { AllMembers } from './Listing/Listing';
import { SetPinSheet, type SetPinMember } from './SetPin/SetPinSheet';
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
 * The screen itself is gated to the administrator by `AppShell`, and both `Add` and `SetPin` carry
 * `roles: ['Administrator']` on the server. The gate is the courtesy; the command is the boundary.
 */
export const HouseholdPage = () => {
    const [membersResult] = AllMembers.use();
    const [AddMemberDialogWrapper, showAddMemberDialog] = useDialog<object, AddMemberDialogProps>(
        AddMemberDialog
    );

    const [changingCodeFor, setChangingCodeFor] = useState<SetPinMember | undefined>(undefined);

    const members = membersResult.data;
    const taken = useMemo(() => takenAvatars(members), [members]);

    return (
        <>
            <HouseholdView
                members={members}
                isLoading={membersResult.isPerforming}
                onAddMember={() => void showAddMemberDialog({ taken })}
                onChangeCode={member =>
                    setChangingCodeFor({ id: member.id, name: member.name })
                }
            />

            <AddMemberDialogWrapper {...({} as AddMemberDialogProps)} />

            <SetPinSheet
                member={changingCodeFor}
                onClose={() => setChangingCodeFor(undefined)}
            />
        </>
    );
};
