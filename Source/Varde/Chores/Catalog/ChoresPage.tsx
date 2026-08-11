import { useDialog } from '@cratis/arc.react/dialogs';
import { useCallback, useMemo, useState } from 'react';

import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useIdentity } from '../../Identity/IdentityContext';
import {
    AmendChoreDialog,
    type AmendChoreDialogProps,
} from '../Amend/AmendChoreDialog';
import { canBeAmended } from '../Amend/amendChoreState';
import { AllDescriptions } from '../Describe/Describe';
import {
    DescribeChoreDialog,
    type DescribeChoreDialogProps,
} from '../Describe/DescribeChoreDialog';
import { saysAnything } from '../Describe/describeChoreState';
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
    /*
     * ⚠ Read here and handed down, never inside the dialog. `Describe` replaces all four fields at
     * once, so the form has to open holding whatever is already stored — a dialog that fetched its
     * own description would render at least one frame with nothing, and a parent who typed fast
     * enough would save four empty fields over a description that existed.
     *
     * Observable, like the chores beside it, so saving repaints the button's word off the change
     * stream rather than off a refetch this component has to remember to trigger.
     */
    const [descriptionsResult] = AllDescriptions.use();
    const [retire] = Retire.use();

    const [showRetired, setShowRetired] = useState(true);
    const [retiringChoreId, setRetiringChoreId] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<string[]>([]);

    const [DefineChoreDialogWrapper, showDefineChoreDialog] = useDialog<
        object,
        DefineChoreDialogProps
    >(DefineChoreDialog);

    const [DescribeChoreDialogWrapper, showDescribeChoreDialog] = useDialog<
        object,
        DescribeChoreDialogProps
    >(DescribeChoreDialog);

    const [AmendChoreDialogWrapper, showAmendChoreDialog] = useDialog<
        object,
        AmendChoreDialogProps
    >(AmendChoreDialog);

    const members = membersResult.data;

    const descriptionsByChoreId = useMemo(
        () =>
            new Map(
                descriptionsResult.data.map(description => [
                    description.id.toString(),
                    description,
                ])
            ),
        [descriptionsResult.data]
    );

    const describedChoreIds = useMemo(
        () =>
            new Set(
                [...descriptionsByChoreId.entries()]
                    .filter(([, description]) => saysAnything(description))
                    .map(([choreId]) => choreId)
            ),
        [descriptionsByChoreId]
    );

    const onDescribe = useCallback(
        (choreId: string) => {
            const chore = choresResult.data.find(
                candidate => candidate.id.toString() === choreId
            );
            if (!chore) return;

            void showDescribeChoreDialog({
                choreId,
                title: chore.title,
                kind: chore.kind,
                reward: chore.reward,
                experience: chore.experience,
                unlocksAt: chore.unlocksAt,
                description: descriptionsByChoreId.get(choreId),
            });
        },
        [choresResult.data, descriptionsByChoreId, showDescribeChoreDialog]
    );

    const membersById = useMemo(
        () => new Map(members.map(member => [member.id.toString(), member.name])),
        [members]
    );

    const assignees = useMemo(
        () => members.map(member => ({ id: member.id.toString(), name: member.name })),
        [members]
    );

    /*
     * ⚠ The chore's current terms are read here and handed down, never fetched inside the dialog.
     * `Chores/Amend` replaces all seven terms at once, so a form that opened holding nothing would
     * let a parent who typed fast enough save seven blanks over a chore that was correctly set up.
     * Same hazard, same answer, and the same reasoning as `onDescribe` above.
     */
    const onAmend = useCallback(
        (choreId: string) => {
            const chore = choresResult.data.find(
                candidate => candidate.id.toString() === choreId
            );
            if (!chore || !canBeAmended(chore)) return;

            void showAmendChoreDialog({
                choreId,
                chore,
                assignedTo: chore.assignedTo?.toString(),
                members: assignees,
            });
        },
        [assignees, choresResult.data, showAmendChoreDialog]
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
                describedChoreIds={describedChoreIds}
                onDescribe={onDescribe}
                onAmend={onAmend}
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
            <DescribeChoreDialogWrapper {...({} as DescribeChoreDialogProps)} />
            <AmendChoreDialogWrapper {...({} as AmendChoreDialogProps)} />
        </>
    );
};
