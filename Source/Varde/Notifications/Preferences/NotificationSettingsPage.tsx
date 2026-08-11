import { useCallback, useEffect, useRef, useState } from 'react';

import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { useQueryReach } from '../../useQueryReach';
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
 * ⚠ **Mounted twice, on `/house/inbox/settings` and on `/parent/settings`, and the first of those is
 * a defect being closed rather than a convenience.** This comment used to read *"On
 * `/parent/settings`: reading the inbox is everybody's, deciding what gets sent to whom is not"* —
 * which is true of quiet hours and false of everything else on the screen. `Set` and `ForMember` are
 * both `[Roles(Child, Parent, Administrator)]`; choosing what lands in your own inbox is the same
 * act as reading it. Behind the parent gate a child could neither change the setting nor see what it
 * was, and the note further down this file said so at the time.
 *
 * The page needed no change to make that work, which is the tell that the route was always the
 * mistake: `mayChooseQuietHours` already hides the one parent-only control, so a child opening this
 * gets her four switches and a read-back of the household's quiet window. That is the shape Kitchen
 * uses everywhere — gate the control, never the door.
 *
 * The parent route stays. Quiet hours is a household policy and a parent goes looking for it in the
 * parent shell; the same screen answers two different people's questions.
 *
 * ⚠ `ForMember` is the query. There used to be a second thing in this proxy to avoid — `Unspoken`, a
 * reducer seed that Arc emitted as a query route because it was a public static returning a read
 * model. It answered "a member who has never expressed a preference", so a screen wired to it would
 * have rendered nothing and looked like a projection problem. It is gone: the seed now lives on its
 * own class and is off the wire entirely, along with eleven others like it.
 *
 * The lesson it leaves behind is still live, so keep it in mind when reading any generated proxy: an
 * empty `roles` array is a hint that something is wrong, never the test. The test is the C#
 * declaration, and what it means depends on the accessibility — a private helper is emitted into the
 * proxy but never registered with the server, while a public one is a real unauthenticated route.
 *
 * ── Whose settings ───────────────────────────────────────────────────────────────────────────────
 *
 * The signed-in member's own. `SetValidator` allows a parent to change a child's, which is a real
 * thing a parent needs when the loop stops closing — but choosing the member needs a picker, and the
 * one in `Household/Members/Listing` is not this module's to mount here. That remains open.
 *
 * The sentence that followed it — *"Until it is, a child has no route to their own preferences at
 * all, because this screen is behind the parent gate"* — is answered by the household route above.
 * A child reaches her own settings; nobody yet reaches anybody else's.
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

    /*
     * ⚠ **A refetch must pass the parameters again, and only a browser can see that it did not.**
     *
     * `PerformQuery` hands its argument straight to `queryInstance.perform(args)` and remembers
     * nothing from the mount — `QueryFor.perform` falls back to `this.parameters`, which `useQuery`
     * never assigns. So `refreshPreferences()` reached `ValidateRequestArguments` with no
     * `memberId`, which returns false for a query whose `requiredRequestParameters` is
     * `['memberId']`, and the call resolved to `noSuccess` **without issuing a request at all**.
     *
     * Measured in a real browser on this page, not inferred: flipping a switch produced
     * `POST /api/notifications/preferences/set` and no `GET .../for-member` after it. The screen
     * therefore rendered whatever the failed read fell back to — the query's `{}` default — over a
     * save the server had accepted.
     *
     * The rule is exactly this and no broader: a refetch of a query **with required parameters**
     * must be given them. `refreshQuietHours` below is left bare on purpose, because
     * `QuietHours.Current` declares none and `ValidateRequestArguments` returns true for an empty
     * expectation. Passing `{}` there would suggest a parameter exists.
     *
     * The refs are the pre-existing part: `PerformQuery` is a fresh closure every render, so the
     * callbacks below reach it through a ref rather than closing over it and being rebuilt.
     */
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

            await refreshPreferencesRef.current({ memberId: member.memberId });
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

    /*
     * One deadline over both queries, because "am I still short of something" is one question on a
     * screen with two panels — and in the failure this covers, a dropped LAN, they go together.
     *
     * ⚠ Both panels already draw an honest `unanswered` line, and both were unreachable: each is
     * gated on `isLoading…`, which on a transport failure never goes false, so «Ser etter …» won and
     * went on winning. The copy those authors wrote for exactly this moment had no way of being
     * shown. That is the recurring shape here — the guard is right and the layer beneath it defeats
     * it — and it is why the fix is a deadline rather than new words.
     */
    const reach = useQueryReach(
        preferences.isPerforming || quietHours.isPerforming,
        undefined,
        member.memberId.toString()
    );

    return (
        <NotificationSettingsView
            preferences={preferences.data}
            isLoadingPreferences={preferences.isPerforming}
            hasNoAnswer={reach === 'unreachable'}
            onTryAgain={() => {
                // `memberId` for the one that declares it, bare for the one that does not — see the
                // note on the refs above.
                void refreshPreferencesRef.current({ memberId: member.memberId });
                void refreshQuietHoursRef.current();
            }}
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
