import { useCallback, useEffect, useRef, useState } from 'react';

import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { useSignedInMember } from '../../Identity/IdentityContext';
import type { NotificationKind } from '../NotificationKind';
import { ForMember } from './Preferences';
import { Current, QuietHours } from './QuietHours/QuietHours';
import { Set as SetPreference } from './Set/Set';
import { NotificationSettingsView } from './NotificationSettingsView';
import {
    mayChooseQuietHours,
    quietWindowOf,
    type QuietWindow,
} from './notificationSettingsState';

/** What the pickers show before the household's own window has arrived. */
const unknownWindow: QuietWindow = { from: 0, until: 0 };

/**
 * Who hears about what, and when the house is quiet.
 *
 * On `/parent/settings`: reading the inbox is everybody's, deciding what gets sent to whom is not.
 *
 * ⚠ `ForMember` here is the one at the BOTTOM of `Preferences.ts`. The class above it, `Unspoken`, is
 * a reducer seed the proxy generator emitted as a query route because it is a public static returning
 * a read model — it answers "a member who has never expressed a preference", which is empty
 * preferences, so a screen wired to it would render nothing and look like a projection problem. The
 * empty `roles` array is a hint and not the test; the test is the C# declaration.
 *
 * ── Whose settings ───────────────────────────────────────────────────────────────────────────────
 *
 * The signed-in member's own. `SetValidator` allows a parent to change a child's, which is a real
 * thing a parent needs when the loop stops closing — but choosing the member needs a picker, and the
 * one in `Household/Members/Listing` is not this module's to mount here. Until it is, a child has no
 * route to their own preferences at all, because this screen is behind the parent gate.
 *
 * ── Why each save refetches ──────────────────────────────────────────────────────────────────────
 *
 * Both queries are snapshots. `ForMember` resolves defaults at query time, so the answer after a
 * `Set` is the server's, not an optimistic guess — which matters because the value a switch lands on
 * is the one `WantsToHearAbout` computes and not the one the browser sent.
 */
export const NotificationSettingsPage = () => {
    const member = useSignedInMember();

    const [preferences, refreshPreferences] = ForMember.use({ memberId: member.memberId });
    const [quietHours, refreshQuietHours] = Current.use();
    const [setPreference] = SetPreference.use();
    const [setQuietHours] = QuietHours.use();

    const [savingKind, setSavingKind] = useState<NotificationKind | undefined>(undefined);
    const [preferenceProblems, setPreferenceProblems] = useState<readonly string[]>([]);

    const [chosen, setChosen] = useState<QuietWindow>(unknownWindow);
    const [isSavingQuietHours, setIsSavingQuietHours] = useState(false);
    const [quietHoursSaved, setQuietHoursSaved] = useState(false);
    const [quietHoursProblems, setQuietHoursProblems] = useState<readonly string[]>([]);

    const current = quietWindowOf(quietHours.data);

    // `PerformQuery` is a fresh closure every render, so the callbacks below reach it through a ref
    // rather than closing over it and being rebuilt each time.
    const refreshPreferencesRef = useRef(refreshPreferences);
    refreshPreferencesRef.current = refreshPreferences;
    const refreshQuietHoursRef = useRef(refreshQuietHours);
    refreshQuietHoursRef.current = refreshQuietHours;

    // Adopt the window in force whenever the server's answer moves — the first load, and again after
    // a save. Keyed on the two hours rather than on the object, which is a new instance every query.
    useEffect(() => {
        if (!current) return;
        setChosen({ from: current.from, until: current.until });
    }, [current?.from, current?.until]);

    const choose = useCallback(
        async (kind: NotificationKind, enabled: boolean) => {
            setSavingKind(kind);
            setPreferenceProblems([]);

            setPreference.memberId = member.memberId;
            setPreference.kind = kind;
            setPreference.enabled = enabled;

            const commandResult = await setPreference.execute();
            setSavingKind(undefined);

            if (!commandResult.isSuccess) {
                setPreferenceProblems(
                    commandProblemsOrFallback(
                        commandResult.validationResults.map(validation => validation.message),
                        commandResult.exceptionMessages,
                        strings.notifications.settings.preferences.failed
                    )
                );
            }

            await refreshPreferencesRef.current();
        },
        [setPreference, member.memberId]
    );

    const saveQuietHours = useCallback(async () => {
        setIsSavingQuietHours(true);
        setQuietHoursSaved(false);
        setQuietHoursProblems([]);

        setQuietHours.from = chosen.from;
        setQuietHours.until = chosen.until;

        const commandResult = await setQuietHours.execute();
        setIsSavingQuietHours(false);

        if (commandResult.isSuccess) {
            setQuietHoursSaved(true);
            await refreshQuietHoursRef.current();
            return;
        }

        // The server owns the "a window cannot start and end at the same hour" rule and says so in
        // the household's language. Nothing here re-words it, and nothing here pre-empts it.
        setQuietHoursProblems(
            commandProblemsOrFallback(
                commandResult.validationResults.map(validation => validation.message),
                commandResult.exceptionMessages,
                strings.notifications.settings.quietHours.failed
            )
        );
    }, [setQuietHours, chosen.from, chosen.until]);

    return (
        <NotificationSettingsView
            preferences={preferences.data}
            isLoadingPreferences={preferences.isPerforming}
            savingKind={savingKind}
            preferenceProblems={preferenceProblems}
            onChoose={(kind, enabled) => void choose(kind, enabled)}
            mayChoose={mayChooseQuietHours(member.role)}
            current={current}
            isLoadingQuietHours={quietHours.isPerforming}
            chosen={chosen}
            isSavingQuietHours={isSavingQuietHours}
            quietHoursSaved={quietHoursSaved}
            quietHoursProblems={quietHoursProblems}
            onQuietHoursChange={window => {
                setQuietHoursSaved(false);
                setChosen(window);
            }}
            onSaveQuietHours={() => void saveQuietHours()}
        />
    );
};
