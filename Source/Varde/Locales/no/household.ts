const household = {
    avatarPicker: {
        label: 'Velg et bilde',
        taken: '{avatar} er allerede tatt',
    },

    /** Bildene medlemmene logger inn med. Nøklene er faste; bare navnene her endres. */
    avatars: {
        fox: 'Rev',
        cat: 'Katt',
        dog: 'Hund',
        owl: 'Ugle',
        bear: 'Bjørn',
        rabbit: 'Kanin',
        frog: 'Frosk',
        penguin: 'Pingvin',
        dragon: 'Drage',
        unicorn: 'Enhjørning',
        crown: 'Krone',
        fairy: 'Fe',
        horse: 'Hest',
        astronaut: 'Astronaut',
        robot: 'Robot',
    },

    /**
     * Foreldrehjemmet — skjermen en forelder lander på, med det som venter.
     *
     * ⚠ Hver streng her navngir noe leseren ikke har gjort. Ingen av dem sier noe om hvordan et annet
     * menneske ligger an — se den engelske kommentaren for hvorfor. Tonen er konstaterende, aldri
     * befalende: «Ikke utbetalt», ikke «Betal Emily nå».
     */
    home: {
        nav: 'Hjem',
        /** Samme setning som varselmerket i hus-skallet — samme faktum, andre flate. Se D15. */
        unreadBadge: '{count} venter',

        title: 'Det som venter på meg',
        subtitle: 'Penger, varsler og oppgaver som fortsatt står åpne.',

        /** ⚠ Feiretone, ikke et grått «ingenting her». Den beste tilstanden skjermen kan være i. */
        clear: {
            title: 'Ingenting venter',
            description: 'Ingen penger å gi fra seg, ingen varsler, ingenting datert i dag eller før.',
        },

        money: {
            title: 'Ikke utbetalt',
            /** ⚠ En dato, aldri en alder. Aldri «har ventet i 23 dager». Se §4.7. */
            oldest: 'eldste fra {day}',
            action: 'Åpne utbetalingskøen',
        },

        unread: {
            title: 'Venter i innboksen',
            one: 'Ett varsel venter.',
            many: '{count} varsler venter.',
            action: 'Åpne innboksen',
        },

        tasks: {
            /** Nøkternt. Ikke «forfalt», ikke et tall, ikke rødt. */
            title: 'Datert i dag eller før',
            more: '{count} til på tavla',
            action: 'Åpne oppgavetavla',
        },
    },

    /**
     * Ferier og dager borte — husholdningen som kunngjør at den lever et annet liv en periode.
     *
     * ⚠ `name` er husholdningens eget ord, og dette treet bytter det aldri ut. «Påske», «Hytta»,
     * «Besteforeldrene» er det som faktisk står på tavla, og banneret sier ordet tilbake ordrett på
     * begge språk — samme grunn som at `Plikt` og `Oppdrag` ikke oversettes. Det som *blir* oversatt,
     * er alt rundt ordet: hva perioden gjør, og med hvilken skjerm.
     *
     * Etikettene under sier hva som endrer seg, aldri hvilken ferie det er. Se den engelske
     * kommentaren for hvorfor en enum av de fem skoleferiene er avvist.
     */
    periods: {
        title: 'Ferier og dager borte',
        subtitle: 'Tavla og rutinene retter seg etter disse.',
        declare: 'Meld fra om en periode',
        loading: 'Henter periodene …',

        empty: {
            title: 'Ingenting meldt inn',
            description: 'Meld fra om en ferie eller en tur, så sier skjermene fra de dagene.',
        },

        now: 'Nå',
        upcoming: 'Kommer',
        dates: '{from}–{until}',

        /** ⚠ Å trekke tilbake er en retting, ikke en sletting. Turen ble avlyst; datoene ble feil. */
        withdraw: 'Trekk tilbake',
        withdrawFor: 'Trekk tilbake {name}',
        withdrawFailed: 'Det ble ikke lagret',

        kinds: {
            ferie: 'Hjemme, fri fra skolen',
            away: 'Borte hjemmefra',
            none: 'Ikke satt',
        },
        /** Hver linje navngir sin egen type, så de to leses som et valg. Skjemaet viser begge. */
        kindHelp: {
            ferie: 'Hjemme, fri fra skolen — tavla er uendret, og steg som hører til etter skolen, hviler.',
            away: 'Borte hjemmefra — både tavla og rutinene er tomme, med grunnen på.',
        },

        form: {
            title: 'Meld fra om en periode',
            nameField: {
                label: 'Hva kaller dere det?',
                placeholder: 'Påske',
                help: 'Husholdningens eget ord. Det er dette alle leser på banneret.',
            },
            kindField: {
                label: 'Hva endrer seg?',
            },
            fromField: { label: 'Første dag' },
            untilField: { label: 'Siste dag' },
            help: 'Begge dagene teller. Én planleggingsdag er den dagen to ganger.',
        },

        /**
         * Banneret. En tavle som er tom fordi husholdningen er borte, **må si det** — en tom tavle
         * uten forklaring leses som en ødelagt tavle av barnet som står foran den.
         *
         * ⚠ Det finnes ingen tavlesetning for en ferie hjemme, og det er ikke en forglemmelse: en
         * ferie hjemme lar tavla være helt i fred.
         */
        banner: {
            away: {
                board: 'Ingenting står på tavla mens vi er borte.',
                routines: 'Rutinene hviler mens vi er borte.',
            },
            holiday: {
                routines: 'Steg som hører til etter skolen, hviler.',
            },
        },
    },

    /**
     * Medlemmets egne brytere for nivåspillet, på hens egen framgangsskjerm.
     *
     * ⚠ Hver etikett sier **hva innstillinga gjør**, aldri hvem som antas å trenge den. Det finnes
     * ingen «autismemodus», og det skal aldri lages en — se den engelske kommentaren for hvorfor.
     * Beskrivelsene sier følgen i én linje og forklarer aldri mekanikken.
     */
    preferences: {
        heading: 'Hva jeg vil se',
        hint: 'Ingenting her endrer hva noen har tjent eller har til gode.',

        levels: {
            label: 'Nivåer og erfaring',
            description: 'Når dette er av, er alle oppgaver åpne for meg.',
        },
        streak: {
            label: 'Rekke',
            description: 'Teller dagene på rad med noe gjort.',
        },
        comingSoon: {
            /** Samme ord som overskrifta på tavla, så de to navngir én ting. */
            label: 'Kommer snart',
            description: 'Et glimt av oppgaver som åpner seg senere.',
            nothingLocked: 'Ingenting er låst når nivåer er av.',
        },
        money: {
            /** Samme ord som står under den stipla mynten på framgangsskjermen, så de to navngir én ting. */
            label: 'Penger som venter',
            /**
             * To setninger der de andre radene har én, og den andre bærer vekt: den som skrur dette
             * av, skal ikke tro at beløpet er skjult for den som skylder det — se den engelske
             * kommentaren.
             */
            description: 'Det jeg har tjent og ikke fått ennå. Av skjuler det bare på mine skjermer.',
        },

        /**
         * Sansedelen av panelet. Ordene handler om appen, aldri om personen — se den engelske
         * kommentaren for hele begrunnelsen.
         */
        /**
         * ⚠ Hvert navn er en ting i verden som har den fargen — aldri en person, en alder eller en
         * smak. «Rose» og ikke «Prinsesse»: et fargenavn vokser med den som velger det, mens en
         * merkelapp er noe man vokser av seg — offentlig, på en skjerm på kjøkkenet, foran familien.
         * Se den engelske kommentaren for hele begrunnelsen, og for hvorfor det er fire og ikke to.
         *
         * «Blåbær» er appen slik den alltid har sett ut. «Fjord» og «Sand» er norske ord i begge
         * trærne med vilje — de er konkrete ting, og de trenger ingen oversettelse for å bli forstått.
         */
        look: {
            heading: 'Fargene mine',
            hint: 'Jeg kan velge hvilke farger appen min tegnes i.',
            label: 'Velg fargene dine',
            blueberry: 'Blåbær',
            rose: 'Rose',
            fjord: 'Fjord',
            sand: 'Sand',
        },

        sensory: {
            heading: 'Hvordan dette ser ut og beveger seg',
            hint: 'Jeg kan skru ned appen på en dag der det blir for mye.',

            celebration: {
                label: 'Når jeg blir ferdig',
                /** «Stille» tar bort bevegelsen og ingenting annet — se den engelske kommentaren. */
                description: 'Hvor mye som beveger seg når jeg blir ferdig med noe.',
                full: 'Alt',
                quiet: 'Roligere',
                still: 'Stille',
            },
            motion: {
                label: 'Bevegelse',
                /** «Enda mindre» er med vilje — se den engelske kommentaren. */
                description: 'Enda mindre bevegelse enn denne enheten allerede ber om.',
                fromSystem: 'Følg enheten',
                reduced: 'Mindre',
            },
            palette: {
                label: 'Farger',
                /** «Samme skjerm» er løftet: ingenting flytter seg, ingenting forsvinner. */
                description: 'Samme skjerm med fargen skrudd ned.',
                standard: 'Vanlige',
                lowStimulus: 'Mykere',
            },
        },

        loading: 'Henter innstillingene dine …',
        failed: 'Det ble ikke lagret',
    },
} as const;

export default household;
