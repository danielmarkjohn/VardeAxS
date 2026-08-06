const app = {
    /** The product name. A brand, so it is identical in both languages. */
    name: 'Home',
    skipToBoard: 'Skip to the board',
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
