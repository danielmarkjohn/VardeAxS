import type { FocusableDay } from '../../weekFocusState';

/*
 * Builders for the week-focus specs.
 *
 * `FocusableDay` is two fields, so a spec says only which day it means and which one is today. The
 * keys are real dates because that is what both weeks key on — `calendarWeekState` builds
 * `2026-8-3` and `mealWeekState` builds `2026-08-03` — and the decision must not care which shape
 * it is handed.
 */

/** The Monday every builder here hangs off. 3 August 2026 is a Monday. */
export const monday = '2026-08-03';

/** A day of that week, by offset from the Monday. */
export const dayOf = (offset: number): string => `2026-08-${String(3 + offset).padStart(2, '0')}`;

/** One day, today or not. */
export const aDay = (offset: number, isToday = false): FocusableDay => ({
    key: dayOf(offset),
    isToday,
});

/**
 * A whole week.
 * @param todayOffset Which of the seven is today, or `undefined` for a week the household paged to.
 */
export const aWeek = (todayOffset?: number): readonly FocusableDay[] =>
    Array.from({ length: 7 }, (_, offset) => aDay(offset, offset === todayOffset));
