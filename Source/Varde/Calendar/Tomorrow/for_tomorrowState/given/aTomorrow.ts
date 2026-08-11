import type {
    HouseholdTomorrowLike,
    TomorrowEventLike,
    TomorrowMealLike,
} from '../../tomorrowState';

/**
 * Tomorrow, as the server would have answered it, with only the fields a spec is about stated.
 *
 * Data-only, so an object literal satisfies the shape structurally — nothing here goes through the
 * generated class.
 *
 * ⚠ The default has `events` and `meals` present and empty, which is what an *answered* query looks
 * like on a quiet day. A spec about the unanswered case has to say so explicitly by passing `{}`,
 * because those two states differ by exactly this and confusing them is the defect the whole
 * `hasAnswered` guard exists for.
 *
 * @param overrides The fields this spec is about.
 * @returns The day.
 */
export const aTomorrow = (
    overrides: Partial<HouseholdTomorrowLike> = {}
): HouseholdTomorrowLike => ({
    date: '2026-03-03',
    isPeriodInForce: false,
    periodName: '',
    events: [],
    meals: [],
    ...overrides,
});

/**
 * One calendar entry landing on the day.
 *
 * All-day by default, because none of these specs is about the clock — `occurrenceTimeFor` and its
 * own specs own that, and restating it here would be a second place for the rule to drift.
 *
 * @param title What it is called.
 * @param notes What has to go in the bag, if anything.
 * @returns The entry.
 */
export const anEntry = (title: string, notes = ''): TomorrowEventLike => ({
    eventId: '11111111-1111-1111-1111-111111111111',
    title,
    kind: 0,
    location: '',
    notes,
    owner: '00000000-0000-0000-0000-000000000000',
    isRepeat: false,
    isAllDay: true,
    startsAt: undefined,
    endsAt: undefined,
});

/**
 * One meal planned for the day.
 *
 * @param name What the household calls it.
 * @returns The meal.
 */
export const aDish = (name: string): TomorrowMealLike => ({
    dish: '22222222-2222-2222-2222-222222222222',
    name,
});
