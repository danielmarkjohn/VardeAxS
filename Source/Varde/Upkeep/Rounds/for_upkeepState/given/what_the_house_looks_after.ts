import type { UpkeepRoundLike } from '../../upkeepState';

/**
 * One thing the household looks after, with only the field a spec is about stated.
 *
 * @param overrides What this spec is actually about.
 * @returns A round the state module can read.
 */
export const looksAfter = (overrides: Partial<UpkeepRoundLike> = {}): UpkeepRoundLike => ({
    upkeepId: 'a1',
    title: 'Bytte batteri i røykvarsleren',
    cadence: 12,
    lastSeenOn: '2025-11-02',
    hasComeRound: false,
    hasNeverBeenSeenTo: false,
    ...overrides,
});

/**
 * A household part-way through a year, as the server would order it — by name.
 *
 * The bike has come round and the kettle has not, which is the ordinary mixed state the screen has
 * to draw.
 */
export const aHouseholdInAugust: readonly UpkeepRoundLike[] = [
    looksAfter({
        upkeepId: 'a1',
        title: 'Avkalke vannkokeren',
        cadence: 4,
        lastSeenOn: '2026-07-01',
        hasComeRound: false,
    }),
    looksAfter({
        upkeepId: 'a2',
        title: 'Bytte batteri i røykvarsleren',
        cadence: 12,
        lastSeenOn: '2025-01-02',
        hasComeRound: true,
    }),
    looksAfter({
        upkeepId: 'a3',
        title: 'Service på sykkelen',
        cadence: 12,
        lastSeenOn: '0001-01-01',
        hasComeRound: true,
        hasNeverBeenSeenTo: true,
    }),
];
