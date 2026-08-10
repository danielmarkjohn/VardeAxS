const app = {
    /** The product name. A brand, so it is identical in both languages. */
    name: 'Home',
    skipToBoard: 'Skip to the board',
    /** Shown while the app is asking the server who is signed in. */
    loading: 'Just a moment…',
    /**
     * The three child-facing destinations.
     *
     * Written in the first person because the child owns all three — they are her chores, her
     * progress and her prizes, not "the board" and "the profile".
     */
    nav: {
        board: 'My chores',
        progress: 'My progress',
        rewards: 'Prizes',
    },
    /**
     * The chrome of the household shell at `/house/*` — see decision D13.
     *
     * Its own group rather than a second reading of `parent`, for the same reason the two shells
     * exist at all: `/parent/*` is administration in an adult register and refuses children by
     * definition, while every screen under `/house` is one a seven-year-old is a first-class reader
     * of. Keeping the two sets of chrome apart is what stops a sentence written for a parent
     * drifting onto the family's shared week.
     *
     * The pill LABELS are not here — each belongs to the module whose screen it opens, so they live
     * in `calendar.nav`, `kitchen.nav`, `planning.nav`, `routines.nav` and `notifications.nav`.
     * What is here is what the shell itself draws and no module owns.
     */
    house: {
        nav: {
            /** Accessible name for the household navigation landmark. */
            label: 'The whole house',
            /**
             * Accessible name for the unread count on the Inbox pill.
             *
             * The badge is a number in a circle, which says nothing out loud; this is the sentence
             * a screen reader gets instead. `{count}` is the number of notices waiting.
             */
            unread: '{count} waiting',
        },

        gate: {
            /**
             * The only refusal this shell has.
             *
             * A child is welcome on every screen behind it, so the single thing that can go wrong
             * is that nobody is signed in at all — there is deliberately no "not your screen" here
             * to mirror the parent shell's, because there is no house screen that is not hers.
             */
            signedOut: {
                title: 'Sign in first',
                description: 'Tap your picture to see what the house is up to.',
            },
        },
    },

    theme: {
        light: 'Light',
        dark: 'Dark',
    },
    surface: {
        phone: 'Phone size',
        kiosk: 'Kiosk size',
    },
    placeholder: {
        subtitle: 'The board is not wired up yet — the chore slices mount here.',
        title: 'Design system is wired',
        description:
            'Tokens, the unstyled PrimeReact preset and the theme bridge are all live. Mount a feature slice to replace this screen.',
    },
} as const;

export default app;
