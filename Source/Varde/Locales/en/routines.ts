/*
 * Routines — the same handful of steps, in the same order, every morning and every evening.
 *
 * The member-facing side on `/house/routines` is the one that matters most: a routine is a sequence
 * somebody is walking through right now, so its words have to be short enough to read while
 * standing up and holding a toothbrush. The catalogue on `/parent/routineplans` is where the steps
 * are authored, and it may be wordier.
 *
 * ── The four phrasing rules, applied in order, first match wins ──────────────────────────────────
 *
 * They come from `Planning/design/NEURODIVERGENCE.md` §3.1 and they are why the child-facing copy
 * below reads the way it does:
 *
 *   1. Describe the world, not the person. No second person — no "you", no "your plan".
 *   2. Indicative, not imperative. No command-form verb as a title, a button label or an empty
 *      state. That is why undo is "Not done after all" rather than "Put it back": the label names
 *      the state the world returns to, and leaves the child holding the fact and her own agency.
 *   3. Record, not verdict. State what happened, never how well. There is no "well done" here, and
 *      there must never be one — praise from a machine that has been watching is evaluation.
 *   4. Never ask a question whose only acceptable answer is yes.
 *
 * Plus the ceiling from `UX.md` §5.3: roughly a six-year-old's vocabulary, no sentence over eight
 * words on the child surface, and the word always kept beside the icon rather than replaced by it.
 *
 * ── What is deliberately not here ────────────────────────────────────────────────────────────────
 *
 * No missed count, no adherence rate, no streak, no broken-chain wording — `ROUTINES.md` §5: *"This
 * app reports. It does not nag."* Nothing in the model can even produce those numbers. And no
 * message for a rule the server owns: a blank *når* or an eighth step is refused server-side, in the
 * household's language, and a second copy of the sentence here is a second thing that can disagree.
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

    today: {
        /** The screen's heading. A statement about the day, not an instruction to the reader. */
        title: 'What happens next',
        /** Nothing runs today. No exclamation, no verdict, no "nothing to do!". */
        empty: 'No routines today.',
        /** Sits under {@link empty}. Says why the screen is bare without implying a failure. */
        emptyDescription: 'Nothing is planned for today.',
        /**
         * Every routine that runs today is finished.
         *
         * Said once, quietly, at the end of the whole day — never per tap. A screen that cheers each
         * tap teaches that the tap is the achievement.
         */
        dayFinished: 'Everything for today is done.',
        /** One routine's whole chain is ticked. Also said once, at the end of that chain. */
        finished: 'The whole plan is done.',
        /** The label above the one step in front of her. */
        next: 'Next',
        /**
         * What is left, never what is behind — `ROUTINES.md` §5.
         *
         * A count of the steps still ahead. Never a fraction: `1/3` is a completion rate, and a
         * completion rate shown to a seven-year-old is a score.
         */
        remaining: '{count} left',
        /** The same line when exactly one step is left. */
        oneRemaining: 'One left',
        /**
         * Undo, and it is a first-class visible control rather than a long-press.
         *
         * An app that cannot take a tap back teaches that taps are dangerous, and a child who is
         * careful about tapping stops using the plan. Undoing leaves no trace: nothing here says a
         * mistake was made, and nothing is drawn afterwards to record that it happened.
         */
        undo: 'Not done after all',
        /** Closes a routine already underway for the rest of today, at no cost. */
        finishForNow: 'Done for now',
        /** Opens the whole chain. One tap away, never gated, never the default. */
        showWholePlan: 'The whole plan',
        /** Closes it again, back to one step. */
        showOneStep: 'One at a time',
        /** Accessible name for the list of steps, once it is open. */
        wholePlanLabel: 'Every step in this plan',
        /** The plan holds no steps yet. A fact about the plan, never about the person reading it. */
        noSteps: 'Nothing is written in this plan yet.',
        /** Accessible name for the progress dots. Shape-coded, so a name has to carry the meaning. */
        progressLabel: 'How far the plan has come',
        /** Spoken state of a ticked step. */
        stepDone: 'Done',
        /** Spoken state of a step not ticked. Never "missed", never "late", never "still waiting". */
        stepNotDone: 'Not done yet',
        /** Spoken state of the one step in front of her. */
        stepNext: 'Next',
        /** A tick or an undo came back refused with nothing a child could act on. */
        failed: 'That did not go through.',
    },

    /**
     * The six events in the day a routine can hang off.
     *
     * ⚠ The names stay Norwegian in BOTH trees, like `Plikt` and `Oppdrag`. `ROUTINES.md` §2: these
     * strings are what the family says to each other, and an English vocabulary would sit between
     * the model and the conversation it models. The gloss is what crosses the language.
     *
     * The keys match the generated `Anchor` enum members exactly — `anchorState.anchorKey` maps one
     * to the other — and the enum's numbering is the order the day happens.
     */
    anchor: {
        nårJegVåkner: {
            name: 'Når jeg våkner',
            gloss: 'the first thing, before anything else has happened',
        },
        etterFrokost: { name: 'Etter frokost', gloss: 'the plate leaving the table' },
        etterSkolen: {
            name: 'Etter skolen',
            gloss: 'coming through the door — bag, shoes, jacket',
        },
        førMiddag: { name: 'Før middag', gloss: 'laying the table, washing hands' },
        etterMiddag: { name: 'Etter middag', gloss: 'clearing, the dishwasher' },
        førLeggetid: {
            name: 'Før leggetid',
            gloss: 'teeth, pyjamas, tomorrow’s bag by the door',
        },
    },

    /** The catalogue — a parent surface, so it is allowed to be denser and wordier. */
    plan: {
        title: 'Routine plans',
        subtitle: 'The sequences the household runs, in the order the day happens.',
        empty: 'No routines yet.',
        emptyDescription:
            'A routine is a few steps that happen in the same order every time.',
        /** Opens the editor with nothing in it. */
        newRoutine: 'A new routine',
        /** Opens the editor on an existing routine. */
        edit: 'Open this routine',
        /** The editor's heading when a routine is being written for the first time. */
        editorNewTitle: 'A new routine',
        /** The editor's heading once the routine exists. */
        editorTitle: 'This routine',
        /** Explains the two stages: the routine is named first, then the steps are written. */
        editorTwoStages: 'The routine is named first. The steps come after it exists.',
        titleField: 'What it is called',
        titlePlaceholder: 'The morning',
        whose: 'Whose routine it is',
        whenInTheDay: 'When in the day',
        days: 'Which days',
        /** Retiring. Names what happens to the day, not what happens to the routine. */
        retire: 'Take it out of the day',
        /** Shown on a routine that has been retired. Never "expired", never "abandoned". */
        retired: 'Not in the day any more',
        /** The filter that brings retired routines back into the list. */
        showRetired: 'Include the ones taken out',
        /** A routine whose day mask includes today. A fact, not a status. */
        inToday: 'In today',
        /** Heading over one routine's steps in the catalogue. */
        steps: 'The steps',
        /** Count of steps on a routine card. */
        stepCount: '{count} steps',
        /** The same, for exactly one. */
        oneStep: 'One step',
        /** A routine nobody has written steps into yet. */
        noSteps: 'No steps yet.',
        /** Fallback when a routine names a member who is no longer in the household. */
        unknownMember: 'Someone who has left',
        /** A command came back refused with nothing usable on it. */
        failed: 'That did not go through.',
    },

    step: {
        /**
         * ⚠ `Når` and `Så` are the household's own words for the two halves, and they stay Norwegian
         * in both trees. The contingency is the mechanic: "Når jeg er ferdig med frokost, så setter
         * jeg tallerkenen i oppvaskmaskinen" is a plan, and "puss tenner" is a bare imperative — the
         * control condition, not the treatment.
         */
        when: 'Når',
        whenHint: 'The thing that has just happened',
        whenPlaceholder: 'jeg er ferdig med frokost',
        then: 'Så',
        thenHint: 'The one thing that gets done',
        thenPlaceholder: 'setter jeg tallerkenen i oppvaskmaskinen',
        /**
         * Offers the previous step's *så* as this step's *når*.
         *
         * A suggestion, never an auto-fill — `ROUTINES.md` §6.2. The sentence has to be one the child
         * recognises as hers, and it is written at the table, not generated.
         */
        useThePreviousStep: 'Use the step before',
        completesChore: 'This also ticks a chore',
        noChore: 'Nothing on the board',
        add: 'Another step',
        remove: 'Take the step out',
        /** Reordering, one place at a time. The command sends the whole new order. */
        moveEarlier: 'Earlier in the plan',
        moveLater: 'Later in the plan',
        /**
         * Shown beside a disabled "Another step" once the plan holds as many as it can.
         *
         * A fact about the plan, not a telling-off, and not a re-implementation of the server rule —
         * `AddStep` still refuses an eighth step and still says so in the household's language.
         */
        full: 'Seven steps is as long as a routine goes.',
    },

    rehearsal: {
        /**
         * ⚠ A threshold, never a counter, and never asked for again once true — `ROUTINES.md` §2.
         *
         * An unrehearsed routine is not broken. It is a plan that has not yet had the one thing done
         * to it that makes plans work, so the wording states that and stops.
         */
        notYet: 'Not walked through yet',
        action: 'Walk through it out loud',
        done: 'Walked through',
        why: 'A plan works once it has been said out loud.',
    },
} as const;

export default routines;
