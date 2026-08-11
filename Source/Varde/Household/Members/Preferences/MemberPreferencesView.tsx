import {
    Button,
    Card,
    EmptyState,
    SegmentedControl,
    Toggle,
    errorText,
    helperText,
} from 'Components';
import strings from 'Strings';

import type { LookName } from 'DesignSystem';

import { LookPicker } from './LookPicker';
import type { GameSetting, GameSettingRow } from './memberPreferencesState';
import type {
    SensoryChoice,
    SensorySetting,
    SensorySettingRow,
} from './memberPresentationState';

/** Props for {@link MemberPreferencesView}. */
export interface MemberPreferencesViewProps {
    /** The switches to draw, in the order they are drawn. Empty until the settings arrive. */
    readonly rows: readonly GameSettingRow[];
    /** The sensory rows to draw, in the order they are drawn. Empty until the settings arrive. */
    readonly sensoryRows: readonly SensorySettingRow[];
    /** The settings query has not answered yet, and still might. */
    readonly isLoading: boolean;
    /**
     * The settings query stopped answering, so no switches are coming.
     *
     * ⚠ **Separate from `isLoading` going false, because otherwise this panel says the wrong
     * sentence.** With no rows and nothing else to go on it fell through to `copy.failed` — *"That
     * did not save"* — which describes a save that was refused. During an outage nobody saved
     * anything: the panel had simply never been given the member's settings. Naming a save that
     * never happened is the confident-false-statement shape, and it is worse than a spinner, because
     * a spinner is at least honest about knowing nothing.
     */
    readonly isUnreachable: boolean;
    /** Asks the house for the settings again. */
    readonly onTryAgain: () => void;
    /** A switch is in flight, so none of them responds. */
    readonly isSaving: boolean;
    /** Server messages from a change that came back refused. */
    readonly problems: readonly string[];
    /** Records that the member does, or does not, want this part of the game. */
    readonly onChoose: (setting: GameSetting, on: boolean) => void;
    /** Records how loud the member wants the app to be. */
    readonly onChooseSensory: (choice: SensoryChoice) => void;
    /** The look in force, or nothing until the settings arrive. */
    readonly look: LookName | undefined;
    /** Every look on offer. */
    readonly lookOptions: readonly LookName[];
    /** Whether this member is on the quiet palette, so the swatches preview it. */
    readonly lowStimulus: boolean;
    /** Records which colours the member wants her app drawn in. */
    readonly onChooseLook: (look: LookName) => void;
}

/**
 * The member's own switches: the levelling game, and how loud the app is allowed to be.
 *
 * Drawn on the member's own progress screen — the screen showing the level badge, the experience bar
 * and the streak — so the switch sits beside the thing it governs and the effect of a tap is visible
 * without navigating anywhere. Decision D11 makes the game declinable per member; this is the way in.
 *
 * The panel is always in the same place at the bottom of the screen, never behind a disclosure and
 * never announced. A settings control that moves, or that has to be revealed, cannot be navigated
 * from memory — and one the app offers unprompted is a question nobody asked to be asked.
 *
 * ── Two groups, under two headings ───────────────────────────────────────────────────────────────
 *
 * The switches in the first card answer "what do I want to be part of"; the rows in the second
 * answer "how much can I take today". Keeping them apart is what lets somebody find the second group
 * without reading the first, which is the whole point of it — the afternoon you need to turn the app
 * down is not an afternoon for reading a settings screen top to bottom. Neither group ever changes
 * shape between visits, and the refusals sit under both because either half can be refused.
 */
export const MemberPreferencesView = ({
    rows,
    sensoryRows,
    isLoading,
    isUnreachable,
    onTryAgain,
    isSaving,
    problems,
    onChoose,
    onChooseSensory,
    look,
    lookOptions,
    lowStimulus,
    onChooseLook,
}: MemberPreferencesViewProps) => {
    const copy = strings.household.preferences;

    // Read inside the render so switching language re-reads the tree rather than freezing whichever
    // one the bundle booted in. Exhaustive over `GameSetting`, so a switch added later is a compile
    // error here rather than a nameless row on a settings panel.
    const wordingFor = (setting: GameSetting) => {
        switch (setting) {
            case 'levels':
                return copy.levels;
            case 'streak':
                return copy.streak;
            case 'comingSoon':
                return copy.comingSoon;
            case 'money':
                return copy.money;
        }
    };

    const sensoryWordingFor = (setting: SensorySetting) => {
        switch (setting) {
            case 'celebration':
                return copy.sensory.celebration;
            case 'motion':
                return copy.sensory.motion;
            case 'palette':
                return copy.sensory.palette;
        }
    };

    // One lookup for all seven choices rather than one per row, which is what the flat
    // `SensoryChoice` union buys: adding a tier is a compile error here, in the one place that has
    // to name it, rather than an unlabelled segment on a tablet.
    const choiceLabel = (choice: SensoryChoice): string => {
        switch (choice) {
            case 'full':
                return copy.sensory.celebration.full;
            case 'quiet':
                return copy.sensory.celebration.quiet;
            case 'still':
                return copy.sensory.celebration.still;
            case 'fromSystem':
                return copy.sensory.motion.fromSystem;
            case 'reduced':
                return copy.sensory.motion.reduced;
            case 'standard':
                return copy.sensory.palette.standard;
            case 'lowStimulus':
                return copy.sensory.palette.lowStimulus;
        }
    };

    return (
        <section className='flex flex-col gap-3'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>{copy.heading}</h2>

            <Card padding='md' className='flex flex-col gap-2'>
                <p className={helperText}>{copy.hint}</p>

                {/* Three states, not two. ⚠ The third was a spinner that never stopped until the
                    provider grew a deadline, and the moment it stopped it landed on `copy.failed` —
                    a sentence about a save nobody made. `common.noAnswer.child` is this app's one
                    way of saying the house went quiet, in the register this screen needs: it is
                    drawn on `/progress`, which is a child's route. */}
                {rows.length === 0 && (
                    <EmptyState
                        icon={isUnreachable ? 'wifi-off' : 'clock'}
                        size='sm'
                        title={
                            isUnreachable
                                ? strings.common.noAnswer.child.line
                                : isLoading
                                  ? copy.loading
                                  : copy.failed
                        }
                        description={
                            isUnreachable ? strings.common.noAnswer.child.hint : undefined
                        }
                        action={
                            isUnreachable ? (
                                <Button
                                    variant='secondary'
                                    size='child'
                                    iconLeft='repeat'
                                    onClick={onTryAgain}
                                >
                                    {strings.common.tryAgain}
                                </Button>
                            ) : undefined
                        }
                    />
                )}

                {rows.map(row => {
                    const wording = wordingFor(row.setting);

                    return (
                        <Toggle
                            key={row.setting}
                            checked={row.on}
                            /* Disabled rather than hidden. Removing the row would change the shape
                               of the panel between visits, which is the one thing a settings screen
                               must never do. */
                            disabled={isSaving || !row.inEffect}
                            label={wording.label}
                            description={
                                row.inEffect
                                    ? wording.description
                                    : copy.comingSoon.nothingLocked
                            }
                            onChange={on => onChoose(row.setting, on)}
                        />
                    );
                })}
            </Card>

            {/*
                A third question, and its own card. The first asks "what do I want to be part of",
                the second "how much can I take today", and this one "what do I want it to look
                like" — the only cheerful one in the panel, which is reason enough not to fold it
                under a heading about tolerance.

                It also must not join the sensory card for a concrete reason: `palette` is already
                labelled 'Colours' / «Farger» there, and two rows about colour under one heading is
                exactly the confusion the two-axis design exists to prevent.

                ⚠ Drawn only once the settings have arrived, like the rows above — but note this
                card carries NO empty state of its own. The one in the first card already says the
                house went quiet, and repeating it three times is a screen shouting about one
                outage. */}
            {look !== undefined && (
                <>
                    <h2 className='text-home-title-s font-bold text-home-text-primary'>
                        {copy.look.heading}
                    </h2>

                    <Card padding='md' className='flex flex-col gap-3'>
                        <p className={helperText}>{copy.look.hint}</p>

                        <LookPicker
                            value={look}
                            options={lookOptions}
                            lowStimulus={lowStimulus}
                            disabled={isSaving}
                            onChange={onChooseLook}
                        />
                    </Card>
                </>
            )}

            <h2 className='text-home-title-s font-bold text-home-text-primary'>
                {copy.sensory.heading}
            </h2>

            <Card padding='md' className='flex flex-col gap-4'>
                <p className={helperText}>{copy.sensory.hint}</p>

                {sensoryRows.map(row => {
                    const wording = sensoryWordingFor(row.setting);

                    return (
                        <div key={row.setting} className='flex flex-col gap-1'>
                            <SegmentedControl
                                label={wording.label}
                                value={row.choice}
                                /* `child`, because a seven-year-old is who reaches for this on the
                                   afternoon it matters. Density is bought with layout here, never
                                   with target size. */
                                size='child'
                                disabled={isSaving}
                                options={row.choices.map(choice => ({
                                    value: choice,
                                    label: choiceLabel(choice),
                                }))}
                                onChange={onChooseSensory}
                            />
                            <p className={helperText}>{wording.description}</p>
                        </div>
                    );
                })}
            </Card>

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <p key={problem} className={errorText}>
                            {problem}
                        </p>
                    ))}
                </div>
            )}
        </section>
    );
};
