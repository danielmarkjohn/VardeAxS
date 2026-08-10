import type { PreferencesLike } from '../../memberPreferencesState';

/**
 * A member's settings, with everything the spec is not about held at what a child gets before she
 * has changed anything.
 *
 * ⚠ The nine dimensions nothing reads yet are given deliberately un-default values here, so a spec
 * about the three that do can still prove they travelled back unchanged. A builder that filled them
 * with the defaults would pass whether `withGameSetting` preserved them or rebuilt them.
 *
 * @param overrides What this spec is about.
 * @returns The settings to work from.
 */
export const preferences = (overrides: Partial<PreferencesLike> = {}): PreferencesLike => ({
    celebration: 3,
    motion: 2,
    palette: 2,
    timeDisplay: 3,
    steps: 1,
    boardCap: 3,
    boardOrder: 2,
    showLevels: true,
    showStreak: false,
    showLockedWork: true,
    showMoneyWaiting: true,
    tickSteps: true,
    ...overrides,
});
