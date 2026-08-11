import type { PreferencesLike } from '../../memberPreferencesState';

/**
 * A member's settings, with everything the spec is not about held at what a child gets before she
 * has changed anything.
 *
 * ⚠ **Every dimension a given spec is not about is set to a deliberately un-default value**, so the
 * spec can still prove it travelled back unchanged. A builder that filled them with the defaults
 * would pass whether `withGameSetting` preserved them or rebuilt them from scratch, which is the
 * exact defect the round-trip specs exist to catch.
 *
 * This used to say "the nine dimensions nothing reads yet", which was a count and a claim rather
 * than a rule, and both went stale the day three of the nine gained a control. The rule is what
 * matters and it has not changed.
 *
 * @param overrides What this spec is about.
 * @returns The settings to work from.
 */
export const preferences = (overrides: Partial<PreferencesLike> = {}): PreferencesLike => ({
    celebration: 3,
    motion: 2,
    palette: 2,
    // Sand rather than the Blåbær default, per the rule above: a builder holding the default here
    // would pass whether or not the look travelled back untouched through a sensory or game change.
    look: 4,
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
