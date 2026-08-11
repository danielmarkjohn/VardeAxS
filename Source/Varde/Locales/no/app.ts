const app = {
    /** Produktnavnet. Et merkenavn, så det er likt på begge språk. */
    name: 'Home',
    /**
     * Hopplenken — det første en som bruker tastatur eller bryter kommer til på enhver skjerm.
     *
     * Den sa *«Hopp til tavla»* mens den pekte på `<main>`, og begge deler var feil. Nå lander den i
     * innholdet under den menyen skjermen tegner, og det innholdet er tavla på én av seksten
     * skjermer — ellers er det utbetalingene, handlelista, middagen i kveld eller morgenrutinen.
     */
    skipToContent: 'Hopp til innholdet',
    /** Vises mens appen spør serveren om hvem som er logget inn. */
    loading: 'Et øyeblikk …',
    /** De tre stedene et barn kan gå. Skrevet i jeg-form — alt tre er hennes. */
    nav: {
        board: 'Oppgavene mine',
        progress: 'Framgangen min',
        rewards: 'Premier',
    },
    /**
     * Rammeverket rundt husskjermene på `/house/*` — se avgjørelse D13. Egen gruppe, ikke en ny
     * lesning av `parent`: se den engelske kommentaren.
     *
     * Selve pilenavnene ligger ikke her — de hører til modulen hver av dem åpner, altså
     * `calendar.nav`, `kitchen.nav`, `planning.nav`, `routines.nav` og `notifications.nav`.
     */
    house: {
        nav: {
            label: 'Hele huset',
            /**
             * Veien inn, tegnet på barnets egne tre skjermer. Med vilje de samme ordene som
             * `label` over — se den engelske kommentaren.
             */
            enter: 'Hele huset',
            unread: '{count} venter',
        },

        gate: {
            /** Den eneste avvisningen denne flaten har: her er alle skjermene hennes. */
            signedOut: {
                title: 'Logg inn først',
                description: 'Trykk på bildet ditt for å se hva som skjer i huset.',
            },
        },
    },

    /**
     * Innstillingene som hører til enheten, og den ene knappen som åpner dem. Språk står først —
     * se den engelske kommentaren.
     */
    settings: {
        /** Skjermlesernavnet på tannhjulet. Selve knappen har ingen ord. */
        open: 'Innstillinger',
        title: 'Denne enheten',
        subtitle: 'Velges én gang, og huskes bare på denne enheten.',
        theme: 'Farger',
        /** Ikke «Farger» — den står to kontroller over. Se den engelske kommentaren. */
        look: 'Utseende',
        surface: 'Størrelse',
    },

    theme: {
        light: 'Lys',
        dark: 'Mørk',
    },
    /** De tre størrelsene, oppkalt etter enheten. `desktop` var uten vei inn før denne skuffen. */
    surface: {
        phone: 'Mobilstørrelse',
        kiosk: 'Tavlestørrelse',
        desktop: 'PC-størrelse',
    },
    placeholder: {
        subtitle: 'Tavla er ikke koblet på ennå — oppgavene dukker opp her.',
        title: 'Designsystemet er på plass',
        description:
            'Tokens, det ustilte PrimeReact-oppsettet og temabroen er alle i drift. Koble på en funksjon for å bytte ut denne skjermen.',
    },
} as const;

export default app;
