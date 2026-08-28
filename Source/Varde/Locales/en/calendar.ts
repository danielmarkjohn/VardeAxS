/*
 * The shared family calendar.
 *
 * Written in the household's register rather than the parent one, and that is the whole point of
 * the module having its own file: every calendar screen lives under `/house/*`, where a
 * seven-year-old is a first-class reader. A ten-year-old writing down her own football training is
 * the shared calendar working — see the Calendar module notes — so nothing here may read as an
 * instruction from an adult to a child.
 *
 * The four phrasing rules from NEURODIVERGENCE.md §3.1 apply to every line below, in order:
 * describe the world and not the person; indicative and not imperative; record and not verdict;
 * never ask a question whose only acceptable answer is yes. That is why the agenda's three group
 * headings are the household's own questions rather than nouns, and why "Not happening" is what a
 * cancelled entry says instead of anything about who called it off.
 *
 * ⚠ No arrays anywhere in this tree. `strings` is a Proxy (see `Strings.ts`) and an array arrives at
 * the caller with no `length` and no `map` — it type-checks, renders nothing, and reads like a data
 * problem. Anything list-shaped is named keys, indexed by the caller through its own key list, the
 * way `calendarState.monthKeys` does it.
 */
const calendar = {
    nav: {
        /** The `/house/today` pill, and the agenda's own heading. */
        today: 'Today',
        /** The `/house/calendar` pill — the week grid. */
        calendar: 'Calendar',
        /** The `/house/upcoming` pill — the flat list of what is coming, further out than a week. */
        upcoming: 'Coming up',
        /** One event, opened from the week. */
        event: 'Event',
    },

    agenda: {
        /**
         * The three group headings, and the reason the agenda is worth building at all.
         *
         * ⚠ Three labelled groups per day, never one merged timeline with a kind flag. They are the
         * three questions a household actually asks, phrased as those questions — a heading reading
         * "Events" would answer none of them. Merging the groups makes the agenda carry less than
         * the three screens it replaced.
         */
        events: 'Where we have to be',
        meals: 'What we are eating',
        tasks: 'What we said we would do',
        /** A day that is drawn because it is today, with nothing on it. */
        nothing: 'Nothing on.',
        /** Every day in the span is empty. */
        empty: 'Nothing on for the next few days.',
        /** Under the empty state — the free week is a fact, not a failure. */
        emptyHint: 'The week is open.',
        /** Accessible name for the list of days. */
        label: 'What is happening',
        /** The toggle that narrows the agenda to one person. */
        mine: 'Mine',
        /** The toggle that opens it back up to the whole house. */
        everyone: 'The whole house',
        /** A task whose day has already gone. Never a count, never a colour on its own. */
        overdue: 'Was for an earlier day',
    },

    week: {
        /** The week grid's heading. */
        title: 'The week',
        /** Accessible name for the grid. */
        label: 'The family week',
        previous: 'Week before',
        next: 'Week after',
        thisWeek: 'This week',
        /** An empty day is drawn, not collapsed. The free Thursday is the point. */
        nothingOn: 'Nothing on',
        /** The button that opens the sheet. */
        add: 'Put something on',
        /** The same button's accessible name, which names the day the visible label leaves out. */
        addOn: 'Put something on — {weekday}',

        /**
         * The row of seven day tiles the wall tablet shows instead of seven columns.
         *
         * ⚠ The two day lines are presence, never a count. English has no way to write "{count} on"
         * that survives `1`, and neither tree may carry a phrase that reads wrong one day in seven.
         * The number is on the tile for anyone who can see it; the sentence only has to say whether
         * the day is free, which is the thing the strip exists to make visible.
         */
        strip: {
            /** Accessible name for the row itself. */
            label: 'The seven days',
            /** One tile, when something is on that day. */
            day: '{weekday} — something on',
            /** One tile, when the day is free. The free Thursday is the point of drawing all seven. */
            dayFree: '{weekday} — nothing on',
        },
    },

    event: {
        /** The label over the time on the entry's own screen. */
        when: 'When',
        /** No clock time on it at all. */
        allDay: 'All day',
        /** Both halves arrive already formatted by the state module. */
        timeRange: '{start}–{end}',
        /** A start with no end. */
        from: 'From {time}',
        where: 'Where',
        notes: 'Anything else',
        whose: 'Whose',
        /** An entry nobody owns belongs to the family, not to nobody. */
        household: 'The whole house',
        /** The owner is set but this screen cannot say who it is. */
        someone: 'Somebody in the house',
        /** This landing came from the repeat rather than from the entry's own day. */
        repeats: 'Comes back',
        /**
         * ⚠ A fact about the entry, never about who moved it. `EventCancelled` carries nothing —
         * not who, not when, not why — because this app keeps no record of who changed whose plans.
         */
        movedFrom: 'Moved from {day}',
        /** The heading over the list of moves. */
        moved: 'What moved',
        /** Nothing has ever moved on this entry. */
        neverMoved: 'This one has stayed where it was.',
        cancelled: 'Not happening',
        /** Said once, under the cancelled marker. There is no uncancel, by design. */
        cancelledHint: 'It stays here so the day still makes sense.',
        /** The entry the URL names is not there. */
        missing: 'That one is not here.',
        kind: {
            appointment: 'Appointment',
            school: 'School',
            activity: 'Activity',
            birthday: 'Birthday',
            holiday: 'Holiday',
            trip: 'Trip',
            reminder: 'Reminder',
        },
    },

    /**
     * How a day is written as a heading.
     *
     * A template rather than a formatter: English writes "Tue 11 Aug" and Bokmål "tir. 11. aug",
     * and the difference is word order and punctuation, which is the language's business. The three
     * values arrive already resolved — the weekday and month from `strings.common`, the day number
     * as a plain integer.
     */
    day: {
        heading: '{weekday} {day} {month}',
    },

    repeat: {
        /** No repeat at all. */
        never: 'Just once',
        everyWeek: 'Every week',
        everyOtherWeek: 'Every other week',
        everyNWeeks: 'Every {weeks} weeks',
        /** `{days}` is the day list from `describeSchedule`. */
        onDays: '{interval}, {days}',
        /**
         * An open-ended repeat says nothing extra — "Every week" already means "and it keeps
         * going". `until` is only appended when there genuinely is an end.
         */
        until: 'Until {day}',
        /** The repeat and its end, joined. The separator belongs to the language, not the caller. */
        andUntil: '{repeat} · {until}',
    },

    schedule: {
        /** The sheet's own title. */
        title: 'Put it on the calendar',
        eventTitle: 'What is it',
        titlePlaceholder: 'Swimming',
        kind: 'What sort of thing',
        chooseKind: 'Choose one…',
        day: 'Which day',
        whose: 'Whose is it',
        /** The owner option that puts it on the household's calendar. */
        wholeHouse: 'The whole house',
        /** The owner option that puts it on the signed-in member's. */
        mine: 'Mine',
        startsAt: 'Starts',
        endsAt: 'Ends',
        /** Leaving both times empty makes it an all-day entry. */
        noTime: 'No time — all day',
        where: 'Where',
        wherePlaceholder: 'The dentist',
        notes: 'Anything else',
        repeat: 'Does it come back',
        repeatDays: 'Which days',
        until: 'Until',
        save: 'Put it on',
        saving: 'Putting it on',
        /** Said when the server refused and sent nothing to say. */
        refused: 'That did not go on. Try again.',
    },

    cancel: {
        /** The control. Indicative, not an imperative, and it never says "delete". */
        title: 'It is not happening',
        /** The confirm step, phrased as what will be true afterwards. */
        confirm: 'It comes off the calendar and stays in the log.',
        /** There is no uncancel. Say so before, not after. */
        hint: 'Putting it back on means writing it again.',
        save: 'Take it off',
        refused: 'That did not come off. Try again.',
    },

    /**
     * Moving an entry to another day or time.
     *
     * A move keeps the entry's identity, so nothing here may suggest re-entering it: the dentist
     * that slipped to Tuesday is the same appointment, and the calendar has to be able to tell that
     * apart from having booked twice.
     */
    move: {
        /** The control on the entry's own screen. States the new world, as the cancel one does. */
        open: 'It is on another day',
        /** The sheet's own title. */
        title: 'When is it now',
        /** Said under the fields, because a move is the one edit that changes nothing else. */
        hint: 'It keeps its name, its place and whose it is.',
        day: 'Which day',
        startsAt: 'Starts',
        endsAt: 'Ends',
        /** Clearing both times makes it all-day — the same rule the schedule sheet states. */
        noTime: 'No time — all day',
        /** Why the submit control is not live: nothing is actually different yet. */
        unchanged: 'It is still on the same day, at the same time.',
        save: 'Move it',
        saving: 'Moving it',
        refused: 'It did not move. Try again.',
    },

    /**
     * Changing when an entry comes back.
     *
     * ⚠ The pattern is replaced whole, never merged, and {@link recur.hint} is what says so. A
     * household that reads this form as "add a Thursday" and finds the fortnightly interval gone has
     * been misled by the form rather than by the server.
     */
    recur: {
        /** The control, when the entry already comes back. */
        open: 'Change when it comes back',
        /** The control, when it does not come back yet. */
        start: 'Make it come back',
        /** The sheet's own title. */
        title: 'When does it come back',
        /** Said every time. See the note above: this is the whole rule, not the part that changed. */
        hint: 'This sets the whole pattern at once.',
        /** Under the choice, when it is set to just once. The entry keeps its own single day. */
        offHint: 'It stays on its own day.',
        repeat: 'Does it come back',
        repeatDays: 'Which days',
        until: 'Until',
        /** Why the submit control is not live. */
        unchanged: 'It already comes back like this.',
        save: 'Save it',
        saving: 'Saving it',
        refused: 'The pattern did not change. Try again.',
    },

    upcoming: {
        title: 'Coming up',
        /** Nothing at all in the window. */
        empty: 'Nothing coming up.',
        /** `{days}` is a plain integer. */
        inDays: 'In {days} days',
        /** Exactly one day away, so the plural above would read wrong. */
        tomorrow: 'Tomorrow',
    },

    /**
     * «I morgen» — the one-day screen, read at bedtime.
     *
     * ⚠ **Every line here is indicative and none of them is a count.** §3.1's four rules bite
     * hardest on this screen, because it is opened at the worst possible hour to hand somebody a
     * list: the day is *described*, never assigned. There is no "you have", no "remember to", no
     * "don't forget" — and the backend carries no chores, routines or tasks, so there is nothing
     * here to write such a sentence about even if somebody wanted to. See `Tomorrow.cs`.
     *
     * `nav` is short on purpose: the pill row already wraps on both surfaces.
     */
    tomorrow: {
        /** The pill. */
        nav: 'Tomorrow',
        /** The screen's heading. */
        title: 'Tomorrow',
        /**
         * The two group headings, kept as the household's own questions rather than nouns — the
         * same call the agenda makes, and for the same reason.
         */
        events: 'Where we have to be',
        meals: 'What we are eating',
        /** The whole day, with nothing on it and nothing announced about it. */
        empty: 'Tomorrow is an ordinary day.',
        /**
         * The sentence under it.
         *
         * A statement about the day, never a nudge to go and fill it. "Nothing planned yet" would
         * be the app noticing a gap, which is the reading §3.1 rules out.
         */
        emptyHint: 'Nothing is written down for it.',
        /**
         * The banner when the household has announced something about the day.
         *
         * `{name}` is the family's own word — «Påske», «Hytta» — and never a kind. The sentence is
         * built so that whatever word arrives reads as a statement of fact.
         */
        period: 'Tomorrow is {name}.',
        /** The region label for the day's contents. */
        label: 'What tomorrow holds',
    },
} as const;

export default calendar;
