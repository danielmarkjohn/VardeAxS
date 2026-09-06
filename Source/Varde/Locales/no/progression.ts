const progression = {
    level: 'Nivå {level}',

    levelCaption: 'Nivå',

    xpBar: {
        atMaxLevel: 'Nivå {level}, det høyeste nivået',
        towardsNextLevel: '{percent} % av veien til nivå {level}',
        topLevel: 'Toppnivå!',
        xpToNextLevel: '{xp} xp til nivå {level}',
    },

    streak: {
        /** «{days} på rad» leses riktig både på én og på sju — ingen flertallsregler trengs. */
        days: '{days} på rad',
        none: 'Ingen rekke ennå',
    },

    /**
     * Framgangsskjermen — det ene stedet i appen hvor tallene får være store.
     *
     * Legg merke til hva som ikke står her: ingenting som sammenligner søsken. Et hjem er ikke en
     * konkurranse, og den som alltid kom sist ville sluttet å spille.
     */
    profile: {
        title: 'Framgangen min',
        streak: 'Rekke',
        /** «Venter på deg», aldri «saldo». Pengene er tjent i appen, men gitt av en voksen. */
        waiting: 'Venter',
        earned: 'Tjent til nå',
        handedOver: 'Utbetalt',
        /**
         * Overskriften over lista med det hun har gjort — se den engelske kommentaren.
         *
         * ⚠ Ett ord, og ordet som ikke står der er «i dag». Ingen tall, ingen tidsrom, ingen datoer.
         */
        done: 'Gjort',
        /** Det et helt nytt medlem ser — se den engelske kommentaren. */
        nothingYet: 'Ingenting her ennå',
        nothingYetHint: 'Det første som blir gjort, dukker opp her.',

        identity: {
            title: 'Navnet og bildet mitt',
            description: 'De to tingene du kjenner igjen som deg selv rundt i huset.',
            change: 'Endre navnet eller bildet mitt',
            sheet: {
                title: 'Navnet og bildet mitt',
                name: 'Navnet mitt',
                avatar: 'Bildet mitt',
                save: 'Lagre profilen min',
                failed: 'Det ble ikke lagret',
            },
        },

        /**
         * Hennes egen innloggingskode, på hennes egen skjerm — se den engelske kommentaren.
         *
         * ⚠ Andre person hele veien. `parent.household.code` snakker *om* noen; her snakker vi *til*
         * den koden hører til, og hun er sju.
         */
        code: {
            title: 'Koden min',
            description: 'Sifrene du taster etter at du har trykket på ditt eget bilde.',
            change: 'Endre koden min',

            sheet: {
                title: 'Koden min',
                field: {
                    label: 'Firesifret kode',
                    placeholder: '••••',
                    help: 'Fire sifre, tastet inn på det store tastaturet ved innlogging.',
                },
                save: 'Lagre koden min',
                /** En egen handling, ikke «tøm feltet og lagre» — se den engelske kommentaren. */
                remove: 'Fjern koden min',
                removeHelp:
                    'Du logger inn ved å trykke på ditt eget bilde, helt uten kode.',
                failed: 'Det ble ikke lagret',
            },
        },
    },
} as const;

export default progression;
