/*
 * Vedlikehold — arbeidet som kommer rundt med noen måneders mellomrom, og som er usynlig imellom.
 *
 * Se den engelske kommentaren for hele resonnementet. Kort: alt her sies om *tingen*, aldri om
 * husholdningen. Røykvarsleren vil ha nytt batteri; ingen har forsømt seg. Derfor står det ingen
 * steder «for sent», «forfalt», «ikke gjort ennå», ingen tall på hvor mange som venter, og ingen
 * farge som betyr alarm.
 *
 * «Vil gjerne gjøres» er valgt framfor «Trenger tilsyn»: tilsyn er noe et menneske har unnlatt å gi,
 * mens «vil gjerne gjøres» er noe tingen er klar for. Den forskjellen er hele poenget.
 *
 * Merk «Ikke gjort siden det ble skrevet opp» — den sier hva som er tilfellet uten å antyde at noen
 * skulle ha gjort det. «Aldri gjort» ble vurdert og forkastet: «aldri» leser som en dom.
 */
const upkeep = {
    nav: {
        /** Fanen for `/parent/upkeep`. */
        upkeep: 'Vedlikehold',
    },

    /** Overskriften på skjermen. */
    title: 'Vedlikehold',
    /**
     * Vises når en kommando ble avvist uten å si noe brukbart.
     *
     * Se den engelske kommentaren: bare en reserve, slik at et avslag aldri blir stille.
     */
    failed: 'Det gikk ikke gjennom.',
    /** Står under overskriften og sier hva skjermen er til for. */
    subtitle: 'Tingene i huset som kommer rundt med noen måneders mellomrom.',

    groups: {
        /** Overskriften over tingene som har kommet rundt. Sagt om tingene, ikke om noen. */
        wantsDoing: 'Vil gjerne gjøres',
        /** Overskriften over resten. */
        resting: 'Trenger ingenting nå',
    },

    card: {
        /** Står foran datoen det sist ble gjort. */
        lastDone: 'Sist gjort',
        /** Vises i stedet når ingen har registrert at det er gjort. Et faktum, ikke en bebreidelse. */
        neverDone: 'Ikke gjort siden det ble skrevet opp',
        /** Beskriver hvor ofte. `{months}` er antall måneder. */
        aboutEvery: 'Omtrent hver {months}. måned',
        /** Knappen som registrerer at det er gjort. */
        seeToIt: 'Gjort i dag',
        /** Kontrollen som avslutter at husholdningen holder øye med noe. */
        letGo: 'Slutt å holde øye med denne',
    },

    empty: {
        /** Ingenting er skrevet opp ennå. En invitasjon, ikke en dom. */
        title: 'Ingenting skrevet opp ennå',
        /** Står under {@link title}. */
        description:
            'Ting som å bytte batteri i røykvarsleren, service på sykkelen eller avkalke vannkokeren.',
    },

    add: {
        /** Åpner skjemaet. */
        open: 'Skriv opp noe',
        /** Overskriften i skjemaet. */
        title: 'Noe å holde øye med',
        /** Navnefeltet. */
        name: 'Hva er det',
        /** Et konkret eksempel, vist som plassholder. */
        namePlaceholder: 'Bytte batteri i røykvarsleren',
        /** Feltet for hvor ofte. */
        howOften: 'Omtrent hvor ofte',
        /** Valget «ikke valgt ennå» i nedtrekkslisten. */
        howOftenUnchosen: 'Velg hvor ofte',
        /** Feltet for sist gjort. */
        lastDone: 'Når ble det sist gjort',
        /** Valget som betyr at ingen husker det, som er det vanlige tilfellet. */
        lastDoneUnknown: 'Ingen husker',
        /** Lagrer den nye tingen. */
        save: 'Skriv det opp',
        /** Forlater skjemaet. */
        cancel: 'Avbryt',
    },

    /**
     * Intervallene som tilbys i nedtrekkslisten.
     *
     * Se den engelske kommentaren: en kort liste med runde spenn framfor et fritt tall, fordi
     * verdien er et anslag.
     */
    cadences: {
        /** Annenhver måned. */
        everyTwoMonths: 'Annenhver måned',
        /** Hver tredje måned. */
        quarterly: 'Hver tredje måned',
        /** To ganger i året. */
        twiceAYear: 'To ganger i året',
        /** En gang i året. */
        onceAYear: 'En gang i året',
        /** Annethvert år. */
        everyTwoYears: 'Annethvert år',
        /** Hvert femte år. */
        everyFiveYears: 'Hvert femte år',
    },
} as const;

export default upkeep;
