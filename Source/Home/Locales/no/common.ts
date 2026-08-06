const common = {
    back: 'Tilbake',
    close: 'Lukk',
    checking: 'Sjekker …',
    tryAgain: 'Prøv igjen',

    /** Valutasuffikset på alle beløp. Likt på begge språk. */
    kroner: 'kr',

    language: {
        label: 'Språk',
        /** Språknavnene står på sitt eget språk i begge trærne — se den engelske kommentaren. */
        en: 'English',
        no: 'Norsk',
    },

    /**
     * Måleren 1–10 på et oppgavekort.
     *
     * ⚠ Ordene sier **når en oppgave åpner**, aldri hvor vanskelig den er — se den engelske
     * kommentaren. «Lett» er en dom over oppgaven som blir en dom over personen i det øyeblikket
     * hun synes den er vanskelig. Nøklene beholder de gamle navnene bare fordi det å døpe dem om
     * ville måtte røre komponentene.
     */
    difficulty: {
        label: 'Åpner på',
        meter: 'Åpner på nivå {value} av {max}, {word}',
        easyPeasy: 'Åpen fra start',
        easy: 'Åpner tidlig',
        medium: 'Åpner midtveis',
        hard: 'Åpner seinere',
        bossLevel: 'Åpner nær toppen',
        help: '{word} — en oppgave med dette tallet dukker opp på tavla når medlemmet når det nivået.',
    },

    weekdays: {
        groupLabel: 'Dagene oppgaven står på tavla',
        never: 'Aldri',
        monday: { initial: 'M', abbreviation: 'man', full: 'Mandag' },
        tuesday: { initial: 'T', abbreviation: 'tir', full: 'Tirsdag' },
        wednesday: { initial: 'O', abbreviation: 'ons', full: 'Onsdag' },
        thursday: { initial: 'T', abbreviation: 'tor', full: 'Torsdag' },
        friday: { initial: 'F', abbreviation: 'fre', full: 'Fredag' },
        saturday: { initial: 'L', abbreviation: 'lør', full: 'Lørdag' },
        sunday: { initial: 'S', abbreviation: 'søn', full: 'Søndag' },
        shortcuts: {
            everyDay: 'Hver dag',
            schoolDays: 'Skoledager',
            weekend: 'Helg',
        },
    },
} as const;

export default common;
