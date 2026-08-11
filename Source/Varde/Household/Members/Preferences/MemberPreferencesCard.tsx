import { useCallback, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import type { LookName } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { BoardShapingSection } from './BoardShapingSection';
import { MemberPreferencesView } from './MemberPreferencesView';
import { useMemberPresentation } from './MemberPresentationContext';
import { Set as SetPreferences } from './Set/Set';
import {
    gameSettingRows,
    hasResolved,
    withGameSetting,
    type GameSetting,
    type PreferencesLike,
} from './memberPreferencesState';
import {
    lookChoices,
    presentationOf,
    sensorySettingRows,
    withLook,
    withSensoryChoice,
    type SensoryChoice,
} from './memberPresentationState';

/** Props for {@link MemberPreferencesCard}. */
export interface MemberPreferencesCardProps {
    /** Whose settings these are. */
    readonly memberId: Guid;
    /**
     * Called once the server has accepted a change and the settings have been re-read.
     *
     * ⚠ **For the screens that draw something these settings govern, and it is not optional
     * politeness.** This panel refreshes the *preferences* query, which is what repaints the switch
     * and the app's presentation attributes. It knows nothing about the other queries on the page —
     * and `MemberProfile` is a separate query that composes the figures these switches decide. So
     * without this, a member taps *Money waiting* off, watches the switch move, and the dashed coin
     * two inches above it stays exactly where it was until she navigates away and back. Measured in
     * a browser: the switch flipped inside a second and the tile held its 55 kr through a full five.
     * That is a control that looks broken while working perfectly, which is the failure this whole
     * panel exists to stop.
     */
    readonly onSaved?: () => void;
}

/**
 * The way in to decision D11 and to the sensory settings: the member's own switches.
 *
 * ── Whose screen this belongs on ─────────────────────────────────────────────────────────────────
 *
 * The member's own, and that is the decision rather than a placement detail. D11 rules the game
 * declinable **per member**, and `SetValidator` already allows a child to set her own
 * (`session.Is(memberId) || session.IsParent`). Mounting this behind the parent gate instead would
 * have reproduced, one level up, exactly the defect it exists to close: the notification-preferences
 * screen is `[Roles(Child, Parent, Administrator)]` on the server, genuinely filters a child's inbox,
 * and is routed parent-only — so a child has no route to her own settings at all. A switch a member
 * cannot reach is not an opt-out, and an opt-out somebody has to ask a parent for is not the escape
 * hatch D11 describes as reachable "without a conversation about it".
 *
 * A parent can still change a child's, because the validator says so — but through the child's own
 * screen, in front of her, rather than out of a console she never sees.
 *
 * ── Why this does not run the query itself ───────────────────────────────────────────────────────
 *
 * ⚠ **It used to, and it must not any more.** Two components calling one generated query class on
 * the same page leave one of them holding the query's default value, and which one loses is not
 * ours to choose. The moment `MemberPresentationProvider` started reading `ForMember` to paint the
 * app, a second `ForMember.use` here would have been that defect — with the settings panel as the
 * likely loser, showing a member switches that did not describe her own settings. The provider owns
 * the one call; this reads what it got and asks it to re-read after a save.
 *
 * ── Why every save refetches ─────────────────────────────────────────────────────────────────────
 *
 * `ForMember` is a snapshot that resolves the defaults at query time, so the value a switch lands on
 * is the server's answer rather than an optimistic guess. It also matters here more than usual: a
 * member who has never changed anything has no stored document at all, so the first tap turns a
 * resolved set of defaults into a real record, and the refetch is what proves it landed — and it is
 * the refetch that repaints the app, because the provider applies the attributes from the same
 * value this panel is drawn from.
 */
export const MemberPreferencesCard = ({ memberId, onSaved }: MemberPreferencesCardProps) => {
    const { preferences: current, isLoading, isUnreachable, refresh } = useMemberPresentation();
    const [setPreferences] = SetPreferences.use();

    const [isSaving, setIsSaving] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    /**
     * Posts a whole record.
     *
     * Shared by every control on this screen rather than one per panel, so there is exactly one
     * place that knows the twelve assignments below have to be twelve. The panels differ in which
     * dimension they move; none of them differs in what a save is.
     */
    const save = useCallback(
        async (wanted: PreferencesLike) => {
            setIsSaving(true);
            setProblems([]);

            // ⚠ All thirteen dimensions, every time. `Set` replaces the whole record rather than
            // applying a delta, so the ones this screen does not offer have to be sent back exactly
            // as they arrived or they are reset to whatever the payload happened to carry. This is
            // the reason the command is read before it is written.
            //
            // ⚠ It was twelve until `look` landed, and a line missing from this list is the quietest
            // defect this screen can have: the save succeeds, the switch the member touched moves,
            // and an unrelated setting is silently reset. No gate can see it — the command spec
            // passes because the spec sends a whole record, and the build cannot know this list was
            // meant to be exhaustive.
            setPreferences.memberId = memberId;
            setPreferences.celebration = wanted.celebration;
            setPreferences.motion = wanted.motion;
            setPreferences.palette = wanted.palette;
            setPreferences.look = wanted.look;
            setPreferences.timeDisplay = wanted.timeDisplay;
            setPreferences.steps = wanted.steps;
            setPreferences.boardCap = wanted.boardCap;
            setPreferences.boardOrder = wanted.boardOrder;
            setPreferences.showLevels = wanted.showLevels;
            setPreferences.showStreak = wanted.showStreak;
            setPreferences.showLockedWork = wanted.showLockedWork;
            setPreferences.showMoneyWaiting = wanted.showMoneyWaiting;
            setPreferences.tickSteps = wanted.tickSteps;

            const commandResult = await setPreferences.execute();
            setIsSaving(false);

            if (!commandResult.isSuccess) {
                setProblems(
                    commandProblemsOrFallback(
                        commandResult.validationResults.map(rejection => rejection.message),
                        commandResult.exceptionMessages,
                        strings.household.preferences.failed
                    )
                );
            }

            // ⚠ The provider's refresh, not a bare re-perform of the query. This screen used to call
            // `PerformQuery`'s refresh with no arguments, and `PerformQuery` does not remember the
            // parameters the hook was mounted with — so the re-perform carried no `memberId`, never
            // reached the network at all, and left the result holding the query's `{}` default. Both
            // panels then read that as "no record" and drew their own failure state — «That did not
            // save» — over a save the server had accepted and the board had already obeyed, so the
            // screen took one change per page load and lied about it. Two agents found that
            // independently on the same day. Reading the provider removes the shape entirely: the
            // parameters live in the one place that owns the call.
            await refresh();

            // After the refresh, never instead of it: the page's own queries have to be re-read
            // against the record the server confirmed rather than the one this screen hoped for.
            onSaved?.();
        },
        [memberId, onSaved, refresh, setPreferences]
    );

    const choose = useCallback(
        async (setting: GameSetting, on: boolean) => {
            // The switches are disabled until the query has answered, so this cannot normally fire
            // early — but the guard stays, because the failure it prevents is a whole record posted
            // with every field undefined.
            if (!hasResolved(current)) return;
            await save(withGameSetting(current, setting, on));
        },
        [current, save]
    );

    const chooseSensory = useCallback(
        async (choice: SensoryChoice) => {
            if (!hasResolved(current)) return;
            await save(withSensoryChoice(current, choice));
        },
        [current, save]
    );

    const chooseLook = useCallback(
        async (look: LookName) => {
            if (!hasResolved(current)) return;
            await save(withLook(current, look));
        },
        [current, save]
    );

    // The presentation rather than the raw record, so the swatches read the same mapping the app is
    // painted from. `undefined` until the query answers, which is what keeps the card off screen
    // rather than drawing four swatches with none of them lit.
    const presentation = presentationOf(current);

    return (
        /*
         * One element, not a fragment, and that is load-bearing rather than tidiness.
         *
         * ⚠ `ProfilePage` mounts this inside a `lg:grid-cols-3` grid, where the day takes
         * `lg:col-span-2`. A fragment does not exist in layout, so each panel returned from here
         * became its own grid item: the sensory panel took column three, and the board-shaping panel
         * was auto-placed onto a **second row, in column one**, with the other two thirds empty.
         * Measured on the kiosk at 1280x800 before this wrapper existed: it started at y=2261 in a
         * 3247 px page — nearly three screens below the fold, in a 373 px column, beside nothing.
         *
         * The panel worked perfectly and had no way in, which is the shape this project keeps
         * producing. Wrapping makes the pair one grid item, so both settings panels stack in the
         * third column beside the day, which is what the grid was written for.
         */
        <div className='flex flex-col gap-6'>
            <MemberPreferencesView
                rows={gameSettingRows(current)}
                sensoryRows={sensorySettingRows(current)}
                isLoading={isLoading}
                isUnreachable={isUnreachable}
                onTryAgain={() => void refresh()}
                isSaving={isSaving}
                problems={problems}
                onChoose={(setting, on) => void choose(setting, on)}
                onChooseSensory={choice => void chooseSensory(choice)}
                look={presentation?.look}
                lookOptions={lookChoices}
                lowStimulus={presentation?.lowStimulus ?? false}
                onChooseLook={look => void chooseLook(look)}
            />

            {/* The board-shaping panel, mounted here rather than inside `MemberPreferencesView`
                because this is where the record and the save already are. Drawing it from the view
                would mean threading both of them through a component whose whole job is that it
                decides nothing. Its own controls carry the `hasResolved` guard, so it cannot post an
                unanswered record either. */}
            <BoardShapingSection
                preferences={current}
                isUnreachable={isUnreachable}
                isSaving={isSaving}
                problems={problems}
                onChange={wanted => void save(wanted)}
            />
        </div>
    );
};
