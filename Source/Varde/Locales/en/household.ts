const household = {
    avatarPicker: {
        label: 'Choose a picture',
        /** Announced for an avatar another member already signs in with. */
        taken: '{avatar}, already taken',
    },

    /**
     * The avatar catalogue.
     *
     * These are load-bearing for authentication, not decoration: a seven-year-old signs in by
     * finding her picture, and the name beside it is what she is read by a screen reader and what a
     * parent says out loud ("tap the fox"). The keys are the stable `Home.Common.Avatar` values and
     * never change; only these labels do.
     */
    avatars: {
        fox: 'Fox',
        cat: 'Cat',
        dog: 'Dog',
        owl: 'Owl',
        bear: 'Bear',
        rabbit: 'Rabbit',
        frog: 'Frog',
        penguin: 'Penguin',
        dragon: 'Dragon',
        unicorn: 'Unicorn',
        astronaut: 'Astronaut',
        robot: 'Robot',
    },

    /**
     * The parent home — the screen a parent lands on, listing what is waiting for them.
     *
     * ⚠ **Every string here names a thing the reader has not done. None of them says anything about
     * another person.** "Not handed over" is a debt of mine; "Emily" appears only as who it is owed
     * to. There is no sentence in this block about how anybody is doing, and adding one turns the
     * screen into the private performance record `NEURODIVERGENCE.md` §6.13 refuses by name.
     *
     * The register is the parent surfaces' — denser than a child's board, and declarative rather than
     * imperative throughout (§3.1): the home states what is open, and never tells anyone to go and do
     * it. "Not handed over", not "Pay Emily now".
     *
     * Words naming Planning's own objects — the day a task is wanted by, an unowned task — are read
     * from `planning.tasks` rather than copied here, the same way the household shell's pills take
     * their labels from the module whose screen they open.
     */
    home: {
        /** The `/parent/home` pill. */
        nav: 'Home',
        /**
         * Accessible name for the unread count drawn on the Home pill.
         *
         * A number in a circle says nothing out loud. Deliberately the same sentence as the household
         * shell's badge, because it is the same fact reaching the same person on a second surface —
         * see decision D15.
         */
        unreadBadge: '{count} waiting',

        title: 'What needs me',
        /** One line naming the three things, so the screen explains itself on first open. */
        subtitle: 'Money, notices and tasks that are still open.',

        /**
         * ⚠ Celebrate-tone, not a grey "no items". Nothing owed, nothing unread and nothing come due
         * is the single best state this screen can be in, and rendering it as an absence throws that
         * away. Stated as a fact rather than as praise — the app records, and the warmth comes from
         * the room.
         */
        clear: {
            title: 'Nothing is waiting',
            description: 'No money to hand over, no notices, nothing dated today or earlier.',
        },

        money: {
            /** The corpus's own wording for this state — `NEURODIVERGENCE.md` §3.1. */
            title: 'Not handed over',
            /**
             * The day of the oldest unpaid chore, beside the amount.
             *
             * ⚠ A date, never an age. §4.7 asks for exactly this line — "«Emily · 18 kr · eldste fra
             * 12. juli». Never a badge that escalates, never red, never a count of days" — because a
             * date is a fact about a chore that was done, while "waiting 23 days" is a score against
             * the person reading it.
             */
            oldest: 'oldest from {day}',
            action: 'Open the payout queue',
        },

        unread: {
            title: 'Waiting in the inbox',
            /** Singular, so the commonest case does not read like a machine. */
            one: 'One notice is waiting.',
            many: '{count} notices are waiting.',
            /** The inbox lives on the household shell — `/house/inbox`, decision D13. */
            action: 'Open the inbox',
        },

        tasks: {
            /**
             * Flat and factual. Not "overdue", not a count, and not in red — §3.11.9 rules out saying
             * "3 overdue" at a person who is already aware, and the heading has nowhere to put one.
             */
            title: 'Dated today or earlier',
            /** Said when the board holds more than the home draws. */
            more: '{count} more on the board',
            action: 'Open the task board',
        },
    },

    /**
     * The member's own switches for the levelling game, on their own progress screen.
     *
     * ⚠ Every label names **what the setting does**, never who is assumed to need it. There is no
     * "autism mode" and there must never be one: a single switch that changes everything labels the
     * person on a shared kitchen kiosk where they do not get to choose who sees it, bundles
     * unrelated preferences, and implies the other mode is the one for normal people. A parent with
     * a headache should reach for the same switch and not feel they are borrowing something.
     *
     * The descriptions state the consequence in one line and never explain the mechanism. A child
     * turning levels off should not have to read a paragraph about unlock ladders to know what the
     * tap did.
     */
    preferences: {
        heading: 'What I want to see',
        /**
         * The honest frame for the whole panel. None of these change what anybody owes anybody,
         * which is exactly why a member is allowed to set their own.
         */
        hint: 'Nothing here changes what anyone has earned or is owed.',

        levels: {
            label: 'Levels and experience',
            /** The stated consequence, in the household's language. Never the ladder mechanics. */
            description: 'When this is off, every chore is open to me.',
        },
        streak: {
            label: 'Streak',
            /**
             * Flat and factual. Not "keep your run going" — a streak is a thing you may choose to
             * take on, never a thing the app talks you into.
             */
            description: 'Counts the days in a row with something done.',
        },
        comingSoon: {
            /** Matches the board's own heading over the teasers, so the two name one thing. */
            label: 'Coming soon',
            description: 'A peek at chores that open up later.',
            /** Shown instead while levels are off, when the switch would change nothing. */
            nothingLocked: 'Nothing is locked while levels are off.',
        },

        /** The panel before the member's settings have arrived. */
        loading: 'Getting your settings…',
        /** A switch the server refused, when it said nothing useful about why. */
        failed: 'That did not save',
    },
} as const;

export default household;
