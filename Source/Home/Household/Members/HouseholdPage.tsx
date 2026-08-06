import { useDialog } from '@cratis/arc.react/dialogs';
import { useMemo } from 'react';

import { AddMemberDialog, type AddMemberDialogProps } from './AddMemberDialog';
import { HouseholdView } from './HouseholdView';
import { AllMembers } from './Listing/Listing';
import { takenAvatars } from './householdPageState';

/**
 * Household administration container.
 *
 * `AllMembers` is observable, so a member added in the dialog appears in the table off the change
 * stream — including one added from another device, which is the case a refetch after `execute()`
 * would miss.
 *
 * The screen itself is gated to the administrator by `AppShell`, and `Add` carries
 * `roles: ['Administrator']` on the server. The gate is the courtesy; the command is the boundary.
 */
export const HouseholdPage = () => {
    const [membersResult] = AllMembers.use();
    const [AddMemberDialogWrapper, showAddMemberDialog] = useDialog<object, AddMemberDialogProps>(
        AddMemberDialog
    );

    const members = membersResult.data;
    const taken = useMemo(() => takenAvatars(members), [members]);

    return (
        <>
            <HouseholdView
                members={members}
                isLoading={membersResult.isPerforming}
                onAddMember={() => void showAddMemberDialog({ taken })}
            />

            <AddMemberDialogWrapper {...({} as AddMemberDialogProps)} />
        </>
    );
};
