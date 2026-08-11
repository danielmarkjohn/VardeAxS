import { useCallback, useRef, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { BoardShapingSection } from './BoardShapingSection';
import { MemberPreferencesView } from './MemberPreferencesView';
import { ForMember } from './Preferences';
import { Set as SetPreferences } from './Set/Set';
import {
    gameSettingRows,
    hasResolved,
    withGameSetting,
    type GameSetting,
    type PreferencesLike,
} from './memberPreferencesState';

/** Props for {@link MemberPreferencesCard}. */
export interface MemberPreferencesCardProps {
    /** Whose settings these are. */
    readonly memberId: Guid;
}

/**
 * The way in to decision D11: the member's own switches for the levelling game.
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
 * ── Why every save refetches ─────────────────────────────────────────────────────────────────────
 *
 * `ForMember` is a snapshot that resolves the defaults at query time, so the value a switch lands on
 * is the server's answer rather than an optimistic guess. It also matters here more than usual: a
 * member who has never changed anything has no stored document at all, so the first tap turns a
 * resolved set of defaults into a real record, and the refetch is what proves it landed.
 */
export const MemberPreferencesCard = ({ memberId }: MemberPreferencesCardProps) => {
    const [preferences, refreshPreferences] = ForMember.use({ memberId });
    const [setPreferences] = SetPreferences.use();

    const [isSaving, setIsSaving] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    // `PerformQuery` is a fresh closure every render, so the callback below reaches it through a ref
    // rather than closing over it and being rebuilt each time.
    const refreshRef = useRef(refreshPreferences);
    refreshRef.current = refreshPreferences;

    const current = preferences.data;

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

            // ⚠ All twelve dimensions, every time. `Set` replaces the whole record rather than
            // applying a delta, so the nine this screen does not offer have to be sent back exactly
            // as they arrived or they are reset to whatever the payload happened to carry. This is
            // the reason the command is read before it is written.
            setPreferences.memberId = memberId;
            setPreferences.celebration = wanted.celebration;
            setPreferences.motion = wanted.motion;
            setPreferences.palette = wanted.palette;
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

            // ⚠ The parameters again, and they are not optional. `PerformQuery` does not remember
            // the arguments the hook was mounted with — a bare `refreshRef.current()` re-performs
            // the query with no `memberId`, which never reaches the network at all and leaves the
            // result holding the query's `{}` default. The panels then read that as "no record" and
            // both draw their own failure state — «That did not save» — over a save the server
            // accepted, which is measurable in a browser: the board changes and the settings screen
            // says it did not.
            await refreshRef.current({ memberId });
        },
        [memberId, setPreferences]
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

    return (
        <>
            <MemberPreferencesView
                rows={gameSettingRows(current)}
                isLoading={preferences.isPerforming}
                isSaving={isSaving}
                problems={problems}
                onChoose={(setting, on) => void choose(setting, on)}
            />

            {/* The second panel, mounted here rather than inside `MemberPreferencesView` because
                this is where the record and the save already are. Drawing it from the view would
                mean threading both of them through a component whose whole job is that it decides
                nothing. Its own controls carry the `hasResolved` guard, so it cannot post an
                unanswered record either. */}
            <BoardShapingSection
                preferences={current}
                isSaving={isSaving}
                problems={problems}
                onChange={wanted => void save(wanted)}
            />
        </>
    );
};
