/*
 * Routines — the same handful of steps, in the same order, every morning and every evening.
 *
 * The member-facing side on `/house/routines` is the one that matters most: a routine is a sequence
 * somebody is walking through right now, so its words have to be short enough to read while
 * standing up and holding a toothbrush. The catalogue on `/parent/routineplans` is where the steps
 * are authored, and it may be wordier.
 *
 * Only the navigation labels exist so far; the screens themselves fill this in.
 */
const routines = {
    nav: {
        /** The `/house/routines` pill. */
        routines: 'Routines',
        /** The routine being walked through right now, and the screen's own heading. */
        today: 'Today’s routine',
        /** The `/parent/routineplans` pill — where routines are authored. */
        catalog: 'Routine plans',
    },
} as const;

export default routines;
