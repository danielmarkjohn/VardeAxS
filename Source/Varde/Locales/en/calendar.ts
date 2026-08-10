/*
 * The shared family calendar.
 *
 * Written in the household's register rather than the parent one, and that is the whole point of
 * the module having its own file: every calendar screen lives under `/house/*`, where a
 * seven-year-old is a first-class reader. A ten-year-old writing down her own football training is
 * the shared calendar working — see the Calendar module notes — so nothing here may read as an
 * instruction from an adult to a child.
 *
 * Only the navigation labels exist so far; the screens themselves fill this in.
 */
const calendar = {
    nav: {
        /** The `/house/today` pill, and the agenda's own heading. */
        today: 'Today',
        /** The `/house/calendar` pill — the week grid. */
        calendar: 'Calendar',
        /** One event, opened from the week. */
        event: 'Event',
    },
} as const;

export default calendar;
