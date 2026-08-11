const app = {
    /** The product name. A brand, so it is identical in both languages. */
    name: 'Home',
    /**
     * The skip link, the first thing a keyboard or switch user reaches on any screen.
     *
     * It said *"Skip to the board"* while it pointed at `<main>`, and both halves of that were
     * wrong at once. The link now lands in the content region below whatever chrome the surface
     * draws, and that region is the board on exactly one of the sixteen screens it appears on — it
     * is the payout queue, the shopping list, tonight's dinner or the morning routine on the rest.
     * A skip link that names a destination it does not reach is worse than a vague one: the reader
     * cannot tell a link that went nowhere from a link that went somewhere else.
     */
    skipToContent: 'Skip to the content',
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
             * The way in, drawn on the child's own three screens.
             *
             * The same three words as the landmark above, and deliberately so: the door and the
             * room behind it have to be recognisably the same place, or the second is not
             * obviously what the first opened. It is the plainest description of what is through
             * there — the calendar, this week's dinners, the lists, the morning routine and her
             * inbox are not "planning" or "the household", they are the house.
             *
             * First person is wrong here, unlike the three destinations above. Those are hers;
             * this one is everybody's, which is the whole reason it exists.
             */
            enter: 'The whole house',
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

    /**
     * The device's own settings, and the one control that reaches them.
     *
     * Language, colours and size are set once when a device joins the household and then left
     * alone for months, so they sit behind a single affordance rather than in a row above the page
     * title on every screen. What is inside is ordered by who needs it: language first, because it
     * is the only one a seven-year-old ever reaches for and the situation she reaches for it in is
     * that the app is showing her a language she cannot read.
     */
    settings: {
        /**
         * Accessible name of the control that opens them.
         *
         * The control itself is a wordless gear. This word exists for assistive technology only —
         * putting it on the button would print it in whichever language the person opening it is
         * trying to change.
         */
        open: 'Settings',
        title: 'This device',
        subtitle: 'Chosen once, and remembered on this device only.',
        /** Heading over the light/dark choice. */
        theme: 'Colours',
        /**
         * Heading over the device's look — which accent and paper the app is drawn in.
         *
         * ⚠ **Deliberately not "Colours", which is two controls above it**, and not "Colour set"
         * either: two adjacent headings a word apart are worse than two that are plainly different
         * things. The member's own picker calls the same choice «My colours», because the reader
         * there is a seven-year-old and *colours* is her word; here the reader is whoever is setting
         * up a tablet. Two registers for two audiences, on purpose.
         */
        look: 'Look',
        /** Heading over the phone/kiosk/desktop choice. */
        surface: 'Size',
    },

    theme: {
        light: 'Light',
        dark: 'Dark',
    },
    /**
     * The three surface modes, named by the device rather than by the mode.
     *
     * `desktop` was unreachable from anywhere in the app until the settings sheet: the sign-in
     * screen's toggle only ever flipped between phone and kiosk, so the parent shell's desktop
     * layout existed and nobody could ask for it.
     */
    surface: {
        phone: 'Phone size',
        kiosk: 'Kiosk size',
        desktop: 'Desktop size',
    },
    placeholder: {
        subtitle: 'The board is not wired up yet — the chore slices mount here.',
        title: 'Design system is wired',
        description:
            'Tokens, the unstyled PrimeReact preset and the theme bridge are all live. Mount a feature slice to replace this screen.',
    },
} as const;

export default app;
