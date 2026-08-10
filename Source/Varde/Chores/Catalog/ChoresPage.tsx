import { useDialog } from '@cratis/arc.react/dialogs';
import { useCallback, useMemo, useState } from 'react';

import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useIdentity } from '../../Identity/IdentityContext';
import { Retire } from '../Retire/Retire';
import { AllChores } from './Catalog';
import { ChoresView } from './ChoresView';
import { DefineChoreDialog, type DefineChoreDialogProps } from './DefineChoreDialog';

/**
 * The chore catalogue container.
 *
 * Both queries are observable, so defining or retiring a chore repaints the table off the change
 * stream rather than off a refetch this component has to remember to trigger. That is also why
 * nothing here is optimistic: the round trip is the update.
 */
export const ChoresPage = () => {
    const { surface } = useSurfaceMode();
    /*
     * ⚠ Read here and handed down, rather than read inside the dialog. The dialog is what a kept
     * draft belongs to, and the member it belongs to is the one who is *signed in* — never the
     * assignee it names, and never an id off a row in the table behind it. Passing it as a prop is
     * what makes that visible at the one place a future edit would get it wrong.
     *
     * `useIdentity` rather than `useSignedInMember`: an unnamed member is a valid answer to "whose
     * draft is this", and it turns the feature off rather than throwing on a screen that works.
     */
    const { member } = useIdentity();
    const [choresResult] = AllChores.use();
    const [membersResult] = AllMembers.use();
    const [retire] = Retire.use();

    const [showRetired, setShowRetired] = useState(true);
    const [retiringChoreId, setRetiringChoreId] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<string[]>([]);

    const [DefineChoreDialogWrapper, showDefineChoreDialog] = useDialog<
        object,
        DefineChoreDialogProps
    >(DefineChoreDialog);

    const members = membersResult.data;

    const membersById = useMemo(
        () => new Map(members.map(member => [member.id.toString(), member.name])),
        [members]
    );

    const assignees = useMemo(
        () => members.map(member => ({ id: member.id.toString(), name: member.name })),
        [members]
    );

    const onRetire = useCallback(
        async (choreId: string) => {
            setRetiringChoreId(choreId);
            setProblems([]);

            const chore = choresResult.data.find(candidate => candidate.id.toString() === choreId);
            if (!chore) {
                setRetiringChoreId(undefined);
                return;
            }

            retire.choreId = chore.id;
            const commandResult = await retire.execute();
            setRetiringChoreId(undefined);

            if (commandResult.isSuccess) {
                retire.clear();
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
        [choresResult.data, retire]
    );

    return (
        <>
            <ChoresView
                chores={choresResult.data}
                membersById={membersById}
                surface={surface}
                isLoading={choresResult.isPerforming}
                showRetired={showRetired}
                onToggleRetired={() => setShowRetired(current => !current)}
                onDefine={() =>
                    void showDefineChoreDialog({
                        members: assignees,
                        memberId: member?.memberId.toString() ?? '',
                    })
                }
                onRetire={choreId => void onRetire(choreId)}
                retiringChoreId={retiringChoreId}
                problems={problems}
            />

            {/*
             * The wrapper is a mount point, not a configured instance — `useDialog` renders it only
             * while the dialog is open and hands it the props passed to `showDefineChoreDialog`.
             */}
            <DefineChoreDialogWrapper {...({} as DefineChoreDialogProps)} />
        </>
    );
};
