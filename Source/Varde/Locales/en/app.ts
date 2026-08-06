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
