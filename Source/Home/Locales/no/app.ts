const app = {
    /** Produktnavnet. Et merkenavn, så det er likt på begge språk. */
    name: 'Home',
    skipToBoard: 'Hopp til tavla',
    /** Vises mens appen spør serveren om hvem som er logget inn. */
    loading: 'Et øyeblikk …',
    /** De tre stedene et barn kan gå. Skrevet i jeg-form — alt tre er hennes. */
    nav: {
        board: 'Oppgavene mine',
        progress: 'Framgangen min',
        rewards: 'Premier',
    },
    theme: {
        light: 'Lys',
        dark: 'Mørk',
    },
    surface: {
        phone: 'Mobilstørrelse',
        kiosk: 'Tavlestørrelse',
    },
    placeholder: {
        subtitle: 'Tavla er ikke koblet på ennå — oppgavene dukker opp her.',
        title: 'Designsystemet er på plass',
        description:
            'Tokens, det ustilte PrimeReact-oppsettet og temabroen er alle i drift. Koble på en funksjon for å bytte ut denne skjermen.',
    },
} as const;

export default app;
