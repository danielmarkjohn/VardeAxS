import type { PreferencesLike } from '../../memberPreferencesState';

/**
 * A member's settings, with every dimension held at something that is *not* the default.
 *
 * ⚠ Deliberately un-default throughout, including the two this module owns. `Set` replaces the whole
 * record, so a spec proving that the other eleven travelled back untouched is only worth anything if
 * they were distinguishable from what a rebuilt payload would have carried — a builder full of
 * defaults would pass whether the record was preserved or reconstructed.
 *
 * @param overrides What the spec is about.
 * @returns The settings to work from.
 */
export const preferences = (overrides: Partial<PreferencesLike> = {}): PreferencesLike => ({
    celebration: 3,
    motion: 2,
    palette: 2,
    // Sand rather than the Blåbær default, per the rule above.
    look: 4,
    timeDisplay: 3,
    steps: 3,
    boardCap: 1,
    boardOrder: 2,
    showLevels: false,
    showStreak: true,
    showLockedWork: false,
    showMoneyWaiting: false,
    tickSteps: true,
    ...overrides,
});
