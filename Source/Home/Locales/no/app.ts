const app = {
    /** Produktnavnet. Et merkenavn, så det er likt på begge språk. */
    name: 'Home',
    skipToBoard: 'Hopp til tavla',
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
