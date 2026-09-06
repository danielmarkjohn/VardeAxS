const rewards = {
    /** Navnene står uoversatt i begge trærne — se kommentaren i `en/rewards.ts`. */
    kind: {
        cash: {
            name: 'Penger',
            gloss: 'mynter i handa — verdt det du har tjent så langt, så den har ingen pris',
        },
        experience: {
            name: 'Opplevelse',
            gloss: 'noe dere gjør sammen, som filmkveld eller å velge middag',
        },
        savingsGoal: {
            name: 'Sparemål',
            gloss: 'noe du sparer til, som regel over flere uker',
        },
    },

    /**
     * Det hun kan bruke pengene på — skjermen som gir pengene mening.
     *
     * Tre grupper, i denne rekkefølgen: det hun kan få nå, det hun sparer til, og det et nivå
     * eller to til ville åpnet. Den siste gruppa er hele poenget med nivåstigen, så den tegnes som
     * en invitasjon og aldri som en vegg.
     */
    showcase: {
        title: 'Premier',
        /** Står foran et `CoinAmount`, så tallet gjentas ikke med ord. */
        youHave: 'Du har',
        affordable: 'Dette kan du få nå',
        savingUpFor: 'Du sparer til',
        locked: 'Kommer snart',
        stillNeeded: '{amount} kr igjen',
        /**
         * Navnet skjermleseren leser opp for stolpen. «På vei» og ikke «spart», fordi stolpen
         * måler alt medlemmet noen gang har tjent opp mot prisen, ikke det som ligger igjen i
         * lomma — se merknadene på `ShowcaseEntry`.
         */
        earnedSoFar: '{percent} % på vei',
        /** Entall skrevet ut for hånd, så det aldri står «1 nivåer igjen». */
        oneLevelToGo: 'Ett nivå igjen',
        levelsToGo: '{levels} nivåer igjen',
        empty: 'Ingen premier ennå',
        emptyHint: 'En voksen legger dem inn.',
    },

    ledger: {
        title: 'Pengehistorikk',
        open: 'Se pengehistorikken',
        openFor: 'Se pengehistorikken til {name}',
        balanceAfter: '{amount} kr igjen etter dette',
        kind: {
            earned: 'Tjent',
            claimed: 'Valgt',
            settled: 'Gjort opp',
            other: 'Endring',
        },
        empty: {
            title: 'Ingenting har beveget seg ennå',
            description: 'Oppgaver, valg og oppgjør dukker opp her etter hvert.',
        },
    },

    /**
     * Utbetalingsdag — hele husstanden gjort opp i én handling.
     *
     * ⚠ **Ikke ett ord her skal antyde at appen har flyttet noe.** Varde skriver ned det en forelder
     * sier de har gitt fra seg på kjøkkenet; ingen penger går over nettet, og det kommer de aldri til
     * å gjøre. Derfor: «registrert», aldri «betalt»; «gitt fra seg», aldri «sendt» eller «overført».
     * Knappen betaler ingen — den skriver ned at noen allerede har gjort det. Hendelsen bak heter
     * `RewardSettled` og ikke `RewardPaid` av samme grunn.
     */
    payday: {
        /** Erstatter køens gamle undertittel, som lovet en rekkefølge lista ikke bruker lenger. */
        subtitle: 'Alle som husstanden skylder penger, i samme rekkefølge hver uke.',
        /**
         * Bærende, på samme måte som `parent.family.notARanking`. Dette er den eneste skjermen som
         * viser alle barnas beløp samtidig, og rekkefølgen på radene er det som hindrer at den blir
         * en poengtavle.
         */
        notARanking:
            'Ikke en poengtavle. Rekkefølgen er rolle og så navn, aldri hvor mye som skyldes.',

        amountHelp:
            'Starter på hele beløpet. Gjør opp for mindre, så blir resten stående i køen. Tøm feltet for å la noen stå over i dag.',

        promises: {
            heading: 'Løfter å holde',
            claimedOn: 'Valgt {date}',
            fulfill: 'Gjort',
            fulfillFor: 'Skriv ned at {title} ble gjort for {name}',
            failed: 'Løftet ble ikke merket som gjort',
        },

        /**
         * Hvordan oppgjøret ble gjort — valget som gjør at køen kan tømmes på en lørdag uten kontanter
         * i huset. ⚠ Ingen av alternativene skal høres ut som at appen har gjort noe: den skriver ned
         * det en forelder sier de gjorde. ⚠ Dette er ikke en oversikt over hva hun har kjøpt, og skal
         * aldri bli det — de to valgene svarer på hvor pengene er nå, aldri på hva hun brukte dem til.
         */
        settledAs: {
            label: 'Hvordan det ble gjort opp',
            /** Standardvalget. Hver rad starter her, så en vanlig lørdag koster ingen ekstra trykk. */
            cash: 'Penger i hånda',
            savings: 'Satt til side',
            help: 'Satt til side vil si sparegrisen, kontoen eller konvolutten — fortsatt hennes, bare ikke i hånda.',
        },

        /**
         * «Oppgjør» og ikke «overlevering»: en rad kan nå være penger satt til side i stedet for
         * mynter som skifter hender, og knappen dekker begge. Den registrerer fortsatt, den betaler
         * ikke — den delen av formuleringen er ufravikelig.
         *
         * Entall skrevet ut for hånd, så det aldri står «1 personer».
         */
        confirmOne: 'Registrer oppgjøret for 1 person',
        confirmMany: 'Registrer oppgjøret for {count} personer',
        /** Bekreftelsen er borte, i stedet for å melde at en utbetalingsdag skjedde uten at den gjorde det. */
        confirmNone: 'Ingenting å registrere',
        recording: 'Registrerer …',
        /** Underveis, så en forelder ser hvor langt ned i lista skjermen har kommet. */
        progress: 'Registrerer {done} av {total} …',

        /** Tilstanden til hver rad, fra bekreftelsen trykkes. */
        row: {
            waiting: 'Venter på tur',
            recording: 'Registrerer …',
            recorded: 'Registrert',
            refused: 'Ikke registrert',
            unrecorded: 'Uten svar',
        },

        outcome: {
            heading: 'Dette ble skrevet ned',
            /** Aldri «utbetalingsdagen er ferdig» — appen har ikke gjort noe ferdig, det har en forelder. */
            allRecorded: 'Alle {count} oppgjør er skrevet ned. {total} kr til sammen.',
            someRecorded:
                '{count} av {total} oppgjør er skrevet ned. {amount} kr til sammen.',
            noneRecorded: 'Ingenting ble skrevet ned.',
            /**
             * Skrives bare når begge måtene er brukt, så en helt vanlig lørdag med bare mynter leser
             * akkurat som før. Et sammendrag av denne ene runden — appen fører ingen løpende sum over
             * hva som er satt til side, for den får aldri vite når noe tas ut igjen.
             */
            splitByKind: '{cash} kr i hånda, {savings} kr satt til side.',
            refusedHeading: 'Disse ble avvist, så ingenting ble skrevet ned for dem',
            /** Trygt å sende på nytt: serveren avviste før den skrev noe. */
            retry: 'Prøv disse på nytt',
            unrecordedHeading: 'Disse fikk ikke noe svar',
            /**
             * Den ærlige setningen. Appen vet ikke om oppgjøret gikk gjennom, og å si det rett ut er
             * bedre enn en knapp som kan gi fra seg de samme myntene to ganger.
             */
            unrecordedNote:
                'Appen vet ikke om disse ble skrevet ned. Beløpene over er lest på nytt — sjekk et av dem før du registrerer det en gang til.',
        },
    },
} as const;

export default rewards;
