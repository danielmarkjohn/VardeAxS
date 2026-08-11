const chores = {
    /** `Plikt` og `Oppdrag` står uoversatt i begge trærne — se kommentaren i `en/chores.ts`. */
    kind: {
        plikt: {
            /**
             * ⚠ «gjør», ikke «skal gjøre», og det ene ordet er ikke til å bytte tilbake.
             *
             * «Skal» er pliktmodalen. Den gjør selve forklaringen til et krav, og dette er den
             * aller første setninga et barn leser om begrepet. «noe alle i huset gjør» sier
             * nøyaktig det samme sosiale faktumet — sånn fungerer dette huset — som en
             * beskrivelse i stedet for en regel rettet mot leseren. En beskrivelse lar leseren
             * sitte igjen med et faktum og sin egen vilje; et krav lar henne bare velge mellom
             * å adlyde og å nekte.
             */
            name: 'Plikt',
            gloss: 'noe alle i huset gjør — den gir erfaring, aldri penger',
        },
        oppdrag: {
            name: 'Oppdrag',
            gloss: 'ekstra arbeid du kan velge å ta — det gir både erfaring og lommepenger',
        },
    },

    card: {
        /**
         * ⚠ En beskrivelse, ikke en beskjed — se den engelske kommentaren. «Kryss av … som
         * gjort» er bydeform, og skjermleseren er den eneste kanalen et blindt barn har.
         */
        completeAction: '{title}. Ikke gjort ennå. {experience} erfaring, {reward} kroner.',
        /** Samme, for en plikt. En plikt gir ingen penger, så teksten nevner ingen heller. */
        completeActionWithoutReward: '{title}. Ikke gjort ennå. {experience} erfaring.',
        experienceSuffix: 'xp',
        /**
         * Det første grepet, tegnet på kortet uten at noe må åpnes.
         *
         * ⚠ Ordet «Først:» settes på her og skrives ikke av en voksen — se den engelske kommentaren.
         * Det er en brøkdel av en setning med vilje: den som står fast i starten leser ikke en
         * setning.
         */
        firstMove: 'Først: {move}',
        /*
         * `outgrown: 'fra et tidligere nivå'` sto her — se den engelske kommentaren for hele
         * begrunnelsen. Kort: teksten hørte til en `outgrown`-prop som betydde «hun har passert
         * nivået, så belønningen som vises er lavere enn grunnprisen». Det er avtakende
         * uttelling, og D1 avskaffet det: en oppgave betaler alltid nøyaktig det definisjonen
         * sier, på alle nivåer.
         *
         * Fjernet, ikke omskrevet. Selve setningen var allerede ufarlig, men det finnes ikke
         * lenger noe faktum den kan uttrykke.
         */
    },

    /**
     * Barnets egen tavle — skjermen hele appen finnes for.
     *
     * Alt her leses av noen som fortsatt lyder seg gjennom ord: ordforråd som en seksåring har, og
     * høyst åtte ord i setningen. Tall slår ord der begge kan gjøre jobben.
     */
    board: {
        greeting: 'Hei, {name}!',
        /** Skillelinja de ferdige oppgavene synker ned under. De skjules aldri. */
        doneToday: 'Gjort i dag',
        /** Overskrift over det som er låst. Aldri «Låst» — dette er et løfte, ikke et nei. */
        comingSoon: 'Kommer snart',
        /** Entall er skrevet ut for hånd, så det aldri står «1 nivåer igjen». */
        oneLevelToGo: 'Ett nivå igjen',
        levelsToGo: '{levels} nivåer igjen',
        /**
         * ⚠ En opplysning om dagen, ikke en dom over den — se den engelske kommentaren. «Alt er
         * gjort! Flink jente!» er ros utstedt av en maskin som har fulgt med. Dette leses kaldere,
         * og det er byttet: varmen skal komme fra en voksen, i rommet, høyt, der den betyr noe.
         */
        allDone: 'Tavla er tom for i dag.',
        earnedToday: 'I dag: {experience} xp og {reward} kr',
        /** For en dag som bare besto av plikter. Ingen penger nevnes, for ingen ble tjent. */
        earnedTodayExperienceOnly: 'I dag: {experience} xp',
        nothingToday: 'Ingenting står på tavla i dag.',
        nothingTodayHint: 'Tavla fylles på igjen i morgen.',
        /** Sier hva hun skal gjøre, aldri hva som gikk galt. Feilen er ikke hennes. */
        completionFailed: 'Det gikk ikke. Prøv en gang til.',
        /** Den ene gullinja under toppen etter et nytt nivå. Borte igjen etter 1,4 sekunder. */
        levelUp: 'Nivå {level}!',
        /** Merkelapp på penger en voksen fortsatt skylder. Aldri «saldo» — de har ikke flyttet seg. */
        waiting: 'Venter',
        openProfile: 'Åpne framgangen min',

        /* ── «Ikke i dag» ─────────────────────────────────────────────────────────────────────
         *
         * Begrunnelsen for alle tre står i `en/chores.ts`. Kort: et kort som bare sier «gjort»
         * er et krav; et kort som sier «gjort» og «ikke i dag» er et tilbud.
         */

        /**
         * Knappen ved siden av hver oppgave som fortsatt står igjen.
         *
         * ⚠ Ikke «Hopp over», ikke «Utsett», ikke «Får det ikke til», og aldri et kryss. Alle de
         * navnene beskriver et hull der noe skulle ha vært, og peker på hvem som lot det stå.
         * «Ikke i dag» nevner en dag og ikke noe mer. Ingen verb, altså ingen bydeform og ingen
         * andreperson — se § 3.1.
         */
        notToday: 'Ikke i dag',
        /** Det skjermleseren sier. Må ha med oppgaven, ellers høres alle kortene like ut. */
        notTodayAction: '{title}. Ikke i dag.',
        /**
         * Når serveren ikke svarte. Ingen regel kan avvise et «ikke i dag», så dette er nettet.
         *
         * ⚠ Sier hvor verden endte, og ber ikke om noe. Med vilje ikke «Prøv en gang til» som
         * `completionFailed`: å mase på et barn om å prøve igjen for å slippe unna en oppgave
         * gjør selve utveien til enda en oppgave.
         */
        declineFailed: 'Det gikk ikke. Kortet står der fortsatt.',
    },
} as const;

export default chores;
