import type { PeriodTodayLike } from '../../periodBannerState';

/**
 * A day the household has said nothing about.
 *
 * The answer for every household until somebody declares a period, and for most days afterwards.
 */
export const anOrdinaryDay = (overrides: Partial<PeriodTodayLike> = {}): PeriodTodayLike => ({
    isInForce: false,
    name: '',
    emptiesTheDay: false,
    suppressesAfterSchool: false,
    ...overrides,
});

/**
 * A day the household is away from home.
 *
 * Both surfaces are empty, so both have something to explain.
 */
export const aDayAway = (name = 'Hytta'): PeriodTodayLike => ({
    isInForce: true,
    name,
    emptiesTheDay: true,
    suppressesAfterSchool: true,
});

/**
 * A holiday at home.
 *
 * ⚠ `emptiesTheDay` is false and `suppressesAfterSchool` is true, and the two disagreeing is the
 * whole reason they are two fields. The house is still here and so is the washing-up.
 */
export const aHolidayAtHome = (name = 'Påske'): PeriodTodayLike => ({
    isInForce: true,
    name,
    emptiesTheDay: false,
    suppressesAfterSchool: true,
});
