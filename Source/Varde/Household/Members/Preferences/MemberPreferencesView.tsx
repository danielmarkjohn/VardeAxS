import { Card, EmptyState, Toggle, errorText, helperText } from 'Components';
import strings from 'Strings';

import type { GameSetting, GameSettingRow } from './memberPreferencesState';

/** Props for {@link MemberPreferencesView}. */
export interface MemberPreferencesViewProps {
    /** The switches to draw, in the order they are drawn. Empty until the settings arrive. */
    readonly rows: readonly GameSettingRow[];
    /** The settings query has not answered yet. */
    readonly isLoading: boolean;
    /** A switch is in flight, so none of them responds. */
    readonly isSaving: boolean;
    /** Server messages from a change that came back refused. */
    readonly problems: readonly string[];
    /** Records that the member does, or does not, want this part of the game. */
    readonly onChoose: (setting: GameSetting, on: boolean) => void;
}

/**
 * The member's own switches for the levelling game.
 *
 * Drawn on the member's own progress screen — the screen showing the level badge, the experience bar
 * and the streak — so the switch sits beside the thing it governs and the effect of a tap is visible
 * without navigating anywhere. Decision D11 makes the game declinable per member; this is the way in.
 *
 * The panel is always in the same place at the bottom of the screen, never behind a disclosure and
 * never announced. A settings control that moves, or that has to be revealed, cannot be navigated
 * from memory — and one the app offers unprompted is a question nobody asked to be asked.
 */
export const MemberPreferencesView = ({
    rows,
    isLoading,
    isSaving,
    problems,
    onChoose,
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
        }
    };

    return (
        <section className='flex flex-col gap-3'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>{copy.heading}</h2>

            <Card padding='md' className='flex flex-col gap-2'>
                <p className={helperText}>{copy.hint}</p>

                {rows.length === 0 && (
                    <EmptyState
                        icon='clock'
                        size='sm'
                        title={isLoading ? copy.loading : copy.failed}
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

                {problems.length > 0 && (
                    <div role='alert' className='flex flex-col gap-1'>
                        {problems.map(problem => (
                            <p key={problem} className={errorText}>
                                {problem}
                            </p>
                        ))}
                    </div>
                )}
            </Card>
        </section>
    );
};
