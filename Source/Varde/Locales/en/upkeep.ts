/*
 * Upkeep — the work that comes round every few months and is invisible between times.
 *
 * ── The one rule every word here follows ─────────────────────────────────────────────────────────
 *
 * **Say it about the thing, never about the household.** The smoke alarm wants a battery; nobody
 * failed to change it. That is the shape `Planning/NEXT-WAVE.md` §4 carves out as the only permitted
 * line about neglected work — about the chore, never with a name first, never a count — and it is
 * the whole reason this screen can exist without becoming a debt ledger.
 *
 * So: no "overdue", no "late", no "still not done", no "you have N things waiting", no exclamation
 * and no colour that means alarm. The group is called *wants doing* rather than *needs attention*
 * because attention is something a person failed to give and doing is something a thing is ready
 * for.
 *
 * ── What is deliberately not here ────────────────────────────────────────────────────────────────
 *
 * No string containing a number of months elapsed, no "N months late", no count of the wants-doing
 * group, and no word for how far behind anything is. The server sends a boolean precisely so those
 * sentences cannot be written, and a template here with a `{months}` in it would be the first step
 * back to the ledger. There is also no message for a rule the server owns — a cadence out of range
 * is refused server-side in the household's language, and a second copy here is a second thing that
 * can disagree.
 */
const upkeep = {
    nav: {
        /** The `/parent/upkeep` pill. */
        upkeep: 'Upkeep',
    },

    /** The screen's heading. Names what the list is, not what the reader should do about it. */
    title: 'Upkeep',
    /**
     * Shown when a command was refused and said nothing usable.
     *
     * A fallback only. The server answers in the household's language, and what it says is rendered
     * unrewritten — this exists so a refusal is never silent, which is the worst of the three
     * outcomes.
     */
    failed: 'That did not go through.',
    /** Sits under the heading and says what the screen is for. */
    subtitle: 'The things around the house that come round every few months.',

    groups: {
        /**
         * The heading over the things that have come round.
         *
         * About the objects. "Needs attention" was rejected: attention is something a person failed
         * to give, and this is a statement about what a thing is ready for.
         */
        wantsDoing: 'Wants doing',
        /** The heading over everything else. */
        resting: 'Nothing needed just now',
    },

    card: {
        /** Prefixes the day it was last seen to. */
        lastDone: 'Last done',
        /** Shown instead when nobody has ever recorded doing it. A fact, not a reproach. */
        neverDone: 'Not done since it was written down',
        /** Describes the cadence. `{months}` is the number of months. */
        aboutEvery: 'About every {months} months',
        /** The button that records a doing. Indicative — names the state, not a command. */
        seeToIt: 'Done today',
        /** The control that stops the household looking after something. */
        letGo: 'Stop looking after this',
    },

    empty: {
        /** Nothing is written down at all. An invitation rather than a verdict. */
        title: 'Nothing written down yet',
        /** Sits under {@link title}. Names the kind of thing this screen is for. */
        description:
            'Things like changing the smoke alarm battery, servicing the bike or descaling the kettle.',
    },

    add: {
        /** Opens the form. */
        open: 'Write something down',
        /** The form's heading. */
        title: 'Something to look after',
        /** The name field. */
        name: 'What is it',
        /** A concrete example, shown as the field's placeholder. */
        namePlaceholder: 'Bytte batteri i røykvarsleren',
        /** The cadence field. */
        howOften: 'About how often',
        /** The "not chosen yet" option in the cadence picker. */
        howOftenUnchosen: 'Choose how often',
        /** The last-done field. */
        lastDone: 'When was it last done',
        /** The option meaning nobody remembers, which is the ordinary case. */
        lastDoneUnknown: 'Nobody remembers',
        /** Saves the new item. */
        save: 'Write it down',
        /** Abandons the form. */
        cancel: 'Cancel',
    },

    /**
     * The cadences offered in the picker.
     *
     * A short list of round spans rather than a free number, because the value is an estimate and a
     * spinner inviting "7" implies a precision nobody has. The server accepts anything from two to
     * sixty months, so this list can grow without a backend change.
     */
    cadences: {
        /** Every two months. */
        everyTwoMonths: 'Every couple of months',
        /** Every three months. */
        quarterly: 'Every three months',
        /** Every six months. */
        twiceAYear: 'Twice a year',
        /** Every twelve months. */
        onceAYear: 'Once a year',
        /** Every twenty-four months. */
        everyTwoYears: 'Every couple of years',
        /** Every sixty months. */
        everyFiveYears: 'Every five years',
    },
} as const;

export default upkeep;
