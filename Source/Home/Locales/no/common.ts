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

    difficulty: {
        label: 'Vanskelighet',
        meter: 'Vanskelighet {value} av {max}, {word}',
        /** Ord for skalaen 1–10. Korte og konkrete, slik en sjuåring sier det selv. */
        easyPeasy: 'Lett som bare det',
        easy: 'Lett',
        medium: 'Middels',
        hard: 'Vanskelig',
        bossLevel: 'Bossnivå',
    },

    weekdays: {
        groupLabel: 'Dagene oppgaven skal gjøres',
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
