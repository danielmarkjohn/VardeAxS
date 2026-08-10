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
