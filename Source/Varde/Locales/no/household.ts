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

        loading: 'Henter innstillingene dine …',
        failed: 'Det ble ikke lagret',
    },
} as const;

export default household;
