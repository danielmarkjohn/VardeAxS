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
