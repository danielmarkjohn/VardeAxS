import { ArcContext } from '@cratis/arc.react';
import { useDialog } from '@cratis/arc.react/dialogs';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { activeMembers } from '../../Household/Members/householdPageState';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useIdentity } from '../../Identity/IdentityContext';
import { useQueryReach } from '../../useQueryReach';
import { AmendChoreDialog, type AmendChoreDialogProps } from '../Amend/AmendChoreDialog';
import { canBeAmended } from '../Amend/amendChoreState';
import { AsPublished } from '../Ceiling/Ceiling';
import { readCeiling } from '../Ceiling/weeklyCeilingState';
import { AllDescriptions } from '../Describe/Describe';
import {
    DescribeChoreDialog,
    type DescribeChoreDialogProps,
} from '../Describe/DescribeChoreDialog';
import { saysAnything } from '../Describe/describeChoreState';
import { Retire } from '../Retire/Retire';
import { AllChores } from './Catalog';
import { choresCatalogGate } from './choresPageState';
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
    const { reconnectQueries } = useContext(ArcContext);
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
    /*
     * ⚠ The weekly ceiling is read **here**, and not inside the note that draws it, for two separate
     * reasons that happen to have the same answer.
     *
     * The first is the trigger. `AllChores` is observable and pushes; `AsPublished` is a one-shot
     * composed read, so left alone the two disagree at exactly the moment the figure exists for.
     * Measured on `/parent/chores` before this line: raising a chore from 10 kr to 17 kr repainted
     * its row off the change stream in **504 ms** while the note went on saying **160 kr** for the
     * fifteen seconds it was watched — the true figure was **209 kr**, and only a reload produced
     * it. A parent adjusts a price, watches the row change, and reads a ceiling describing the
     * board as it was. That is worse than showing no ceiling at all: the number's whole purpose is
     * to bound what the household has committed to *while the committing is happening*, and a stale
     * one is trusted precisely because it looks live.
     *
     * The second is that only one component on a page may call a given generated query class — the
     * other silently receives the default value, which for this query is `{}` and renders as
     * nothing. The note used to call it itself and was documented as safe to mount exactly once;
     * making it follow the board needs the catalogue's data, which lives here, so the query comes up
     * to meet it and the answer goes down as a prop.
     */
    const [ceilingResult, rereadCeiling] = AsPublished.use();
    const [retire] = Retire.use();

    const [showRetired, setShowRetired] = useState(true);
    const [retiringChoreId, setRetiringChoreId] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<string[]>([]);
    /** Which attempt at reaching the house this is; see {@link useQueryReach}'s wait key. */
    const [attempt, setAttempt] = useState(0);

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

    /*
     * The board's push drives the re-read. Define, Amend and Retire all land in `AllChores`, so
     * every way a parent can move the ceiling from this screen arrives here as a new array.
     *
     * ⚠ Keyed on the catalogue's data wholesale, deliberately, and **not** on a digest of the terms
     * the arithmetic actually consumes. A digest would re-read less often and would be a second
     * list obliged to agree with `Reckoning.From` forever; the day somebody added a field to the
     * server's sum and not to the digest, the symptom would be this exact defect again, silently,
     * and no gate in this repository can see it. Re-reading after a rename costs one small query
     * and cannot be wrong.
     *
     * `rereadCeiling` is deliberately not a dependency: the hook hands back a fresh closure on
     * every render, so depending on it would re-read on every render.
     */
    useEffect(() => {
        void rereadCeiling();
    }, [choresResult.data]);

    /*
     * Decided here rather than in the view, so every rule about what the figure *means* — whether
     * there is anything worth saying, whether the second figure adds anything, what a figure that
     * has not arrived yet counts as — stays in the pure module that is specced without a DOM.
     */
    const ceiling = readCeiling({
        ceiling: ceilingResult.data,
        isPerforming: ceilingResult.isPerforming,
        isSuccess: ceilingResult.isSuccess,
    });

    const members = membersResult.data;

    const descriptionsByChoreId = useMemo(
        () =>
            new Map(
                descriptionsResult.data.map((description) => [
                    description.id.toString(),
                    description,
                ]),
            ),
        [descriptionsResult.data],
    );

    const describedChoreIds = useMemo(
        () =>
            new Set(
                [...descriptionsByChoreId.entries()]
                    .filter(([, description]) => saysAnything(description))
                    .map(([choreId]) => choreId),
            ),
        [descriptionsByChoreId],
    );

    const onDescribe = useCallback(
        (choreId: string) => {
            const chore = choresResult.data.find(
                (candidate) => candidate.id.toString() === choreId,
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
        [choresResult.data, descriptionsByChoreId, showDescribeChoreDialog],
    );

    const membersById = useMemo(
        () => new Map(members.map((member) => [member.id.toString(), member.name])),
        [members],
    );

    const assignees = useMemo(
        () =>
            activeMembers(members).map((member) => ({
                id: member.id.toString(),
                name: member.name,
            })),
        [members],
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
                (candidate) => candidate.id.toString() === choreId,
            );
            if (!chore || !canBeAmended(chore)) return;

            void showAmendChoreDialog({
                choreId,
                chore,
                assignedTo: chore.assignedTo?.toString(),
                members: assignees,
            });
        },
        [assignees, choresResult.data, showAmendChoreDialog],
    );

    const onRetire = useCallback(
        async (choreId: string) => {
            setRetiringChoreId(choreId);
            setProblems([]);

            const chore = choresResult.data.find(
                (candidate) => candidate.id.toString() === choreId,
            );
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
                    commandResult.validationResults.map(
                        (validation) => validation.message,
                    ),
                    commandResult.exceptionMessages,
                    strings.parent.shared.failed,
                ),
            );
        },
        [choresResult.data, retire],
    );

    /*
     * ── When the house stops answering ───────────────────────────────────────────────────────────
     *
     * The three observable queries above all ride the one SSE hub, so a hub that is gone is gone for
     * all of them. `AsPublished` is deliberately NOT in this expression: it is a one-shot on a
     * different transport, it answers perfectly well while the hub is down, and waiting on it would
     * make the deadline depend on the query least likely to be out.
     *
     * No latch is needed around `isPerforming` because these are observables — the flag falls once
     * and stays down, there being no re-perform to raise it again.
     */
    const isWaiting =
        choresResult.isPerforming ||
        membersResult.isPerforming ||
        descriptionsResult.isPerforming;
    const reach = useQueryReach(isWaiting, undefined, attempt);

    /* `reconnectQueries` is the only recovery an observable has; `attempt` restarts the deadline so
       a tap during the outage does not redraw the notice in the frame it was cleared. */
    const onTryAgain = useCallback(() => {
        setAttempt((count) => count + 1);
        reconnectQueries?.();
    }, [reconnectQueries]);

    const gate = choresCatalogGate({
        hasAnswered: !isWaiting,
        hasChores: choresResult.data.length > 0,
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
            <ChoresView
                chores={choresResult.data}
                membersById={membersById}
                describedChoreIds={describedChoreIds}
                ceiling={ceiling}
                onDescribe={onDescribe}
                onAmend={onAmend}
                surface={surface}
                isLoading={choresResult.isPerforming}
                showRetired={showRetired}
                onToggleRetired={() => setShowRetired((current) => !current)}
                onDefine={() =>
                    void showDefineChoreDialog({
                        members: assignees,
                        memberId: member?.memberId.toString() ?? '',
                    })
                }
                onRetire={(choreId) => void onRetire(choreId)}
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
