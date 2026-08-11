const common = {
    back: 'Tilbake',
    close: 'Lukk',
    checking: 'Sjekker …',
    tryAgain: 'Prøv igjen',

    save: 'Lagre',

    /** Valutasuffikset på alle beløp. Likt på begge språk. */
    kroner: 'kr',

    /**
     * Det et skjema sier når det har åpnet på noe noen allerede hadde begynt på.
     *
     * Konstaterende, ikke spørrende — se den engelske kommentaren. «Ingenting er sendt» er den
     * viktigste halvdelen: frykten et halvutfylt skjema på et delt nettbrett skaper, er ikke at
     * ordene er borte, men at de har gått et sted.
     */
    draft: {
        restored: 'Dette er så langt du kom. Ingenting er sendt.',
        startOver: 'Begynn på nytt',
    },

    /**
     * Det en skjerm sier når et spørsmål aldri fikk svar.
     *
     * ⚠ Handler om ledningen, aldri om en regel — se den engelske kommentaren. En server som avviste
     * noe sier det selv, allerede oversatt, og den setningen vises ordrett gjennom `commandProblems`.
     * Dette er for tilfellet der serveren ikke sa noe i det hele tatt.
     *
     * `line` er med vilje nøyaktig samme setning som `identity.signIn.unavailable`. Har husstanden
     * lest den én gang på innloggingsskjermen, skal de møte de samme ordene overalt ellers.
     */
    noAnswer: {
        line: 'Får ikke kontakt med hjemmeserveren.',
        /** Legges under `line` når skjermen alt viser tall — se den engelske kommentaren. */
        stale: 'Det som står på skjermen kan være gammelt.',

        /**
         * Samme faktum, i det språket en sjuåring leser.
         *
         * ⚠ «Hjemmeserveren» er ikke et ord hun har, og hun kan ikke få det forklart akkurat i det
         * øyeblikket hun trenger setningen. Ordene er hentet fra `chores.board.noAnswer` og gjort
         * generelle, slik at alle barneskjermene sier det samme — hele begrunnelsen står i
         * `en/common.ts`.
         *
         * ⚠ Aldri «laster», aldri «et øyeblikk». Poenget er at appen har sluttet å påstå at det
         * kommer et svar.
         */
        child: {
            line: 'Får ikke kontakt med huset.',
            hint: 'Prøv igjen, eller spør en voksen.',
        },
    },

    language: {
        label: 'Språk',
        /** Språknavnene står på sitt eget språk i begge trærne — se den engelske kommentaren. */
        en: 'English',
        no: 'Norsk',
    },

    /**
     * Opplåsingsmåleren på et oppgavekort — når oppgaven åpner.
     *
     * ⚠ Ordene sier **når en oppgave åpner**, aldri hvor vanskelig den er — se den engelske
     * kommentaren. «Lett» er en dom over oppgaven som blir en dom over personen i det øyeblikket
     * hun synes den er vanskelig. Nøklene het `difficulty`, `easyPeasy` og så videre til navnene
     * tok igjen verdiene; det var det siste som fortalte neste leser at det finnes en
     * vanskelighetsskala her. Det gjør det ikke.
     */
    unlock: {
        /** ⚠ Ingen «av {max}» — se den engelske kommentaren. */
        meter: 'Åpner på nivå {level}, {word}',
        fromTheStart: 'Åpen fra start',
        early: 'Åpner tidlig',
        midway: 'Åpner midtveis',
        later: 'Åpner seinere',
        nearTheTop: 'Åpner nær toppen',
    },

    weekdays: {
        groupLabel: 'Dagene oppgaven står på tavla',
        never: 'Aldri',
        /**
         * ⚠ **Ukedagsnavn skrives med liten forbokstav på norsk.** `full` sto med stor — «Mandag»,
         * «Tirsdag» — mens `abbreviation` rett ved siden av alt sto med liten. Fila motsa seg selv,
         * og det var den motsigelsen som til slutt avslørte den.
         *
         * Alle tre skjermene som leser `full` bruker den som `aria-label`, aldri som synlig tekst:
         * bryteren i `WeekdayToggle`, «Sett opp noe — {weekday}» og «{weekday} — ingenting på» i
         * ukestripa. Stor eller liten forbokstav er uhørlig for en skjermleser, så ingen av dem
         * taper noe på dette. Den synlige ukedagen er alltid `abbreviation`, og den var riktig hele
         * tiden.
         *
         * `initial` er en enkelt bokstav tegnet som et symbol i en knapp, ikke et ord, og står
         * derfor med stor.
         */
        monday: { initial: 'M', abbreviation: 'man', full: 'mandag' },
        tuesday: { initial: 'T', abbreviation: 'tir', full: 'tirsdag' },
        wednesday: { initial: 'O', abbreviation: 'ons', full: 'onsdag' },
        thursday: { initial: 'T', abbreviation: 'tor', full: 'torsdag' },
        friday: { initial: 'F', abbreviation: 'fre', full: 'fredag' },
        saturday: { initial: 'L', abbreviation: 'lør', full: 'lørdag' },
        sunday: { initial: 'S', abbreviation: 'søn', full: 'søndag' },
        shortcuts: {
            everyDay: 'Hver dag',
            schoolDays: 'Skoledager',
            weekend: 'Helg',
        },
    },

    /**
     * De to dagsnavnene kalenderen, agendaen og rutinene trenger — se den engelske kommentaren.
     * «I går» finnes med vilje ikke: ingenting i appen ser tilbake på en dag som er over.
     */
    today: 'I dag',
    tomorrow: 'I morgen',

    /** Det en oppføring uten klokkeslett kalles. */
    allDay: 'Hele dagen',

    /**
     * Månedene, slått opp på navn. **Liten forbokstav**, som på norsk ellers.
     *
     * ⚠ Her sto det «Store forbokstaver som i `weekdays` over», og den setningen var både gal og
     * grunnen til at feilen kom hit: den ble skrevet av fra en engelsk merknad som slo fast at
     * månedene «bare er overskrifter». Det er de ikke. Den eneste kalleren er `monthText`, og den
     * går rett inn i `calendar.day.heading` — `'{weekday}. {day}. {month}'` — der måneden alltid
     * står *inni* strengen og aldri først. Skjermen viste «ons. 12. August».
     *
     * To ting i huset sa allerede fra. Ukedagsforkortelsen foran står med liten forbokstav, så
     * overskriften blandet to regler i én linje. Og `Locales/dates.ts` skriver den samme dagen med
     * `Intl.DateTimeFormat('nb-NO', …)` — som gir «ons. 12. aug.» — så Kjøkkenet, Belønninger,
     * Planlegging og Varsler har hele tiden skrevet måneden riktig mens Kalenderen ikke gjorde det.
     *
     * ⚠ Navngitte nøkler og ikke en liste — se den engelske kommentaren: `strings` er en Proxy, og
     * en liste kommer fram til den som leser den uten `length` og uten `map`.
     */
    months: {
        january: 'januar',
        february: 'februar',
        march: 'mars',
        april: 'april',
        may: 'mai',
        june: 'juni',
        july: 'juli',
        august: 'august',
        september: 'september',
        october: 'oktober',
        november: 'november',
        december: 'desember',
    },

    /** En hel time, slik den står nedover kanten av et dags- eller ukerutenett. `{hour}` er padda. */
    hourLabel: '{hour}:00',

    /** Et klokkeslett. Begge delene er padda på forhånd. Skilletegnet er språkets, ikke kallerens. */
    timeLabel: '{hour}:{minute}',
} as const;

export default common;
