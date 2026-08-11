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

    /*
     * ── Å lage en oppgave ────────────────────────────────────────────────────────────────────────
     *
     * ⚠ Feltnavnene på skjemaet ligger ikke her, men under `parent.chores.form`. Se den engelske
     * kommentaren for hvorfor delelinja går mellom «hva ord om oppgaver er» og «hva ord om skjemaer
     * er», ikke mellom skjermbilder.
     */

    define: {
        /**
         * Regnestykket som gjør «hva er det verdt å tømme oppvaskmaskinen?» til et spørsmål et
         * menneske faktisk kan svare på.
         *
         * ⚠ Minuttene lagres aldri, og ingen av ordene her skal noen gang havne på et barns kort.
         * Se den engelske kommentaren og `defineChoreState.ts` for hele begrunnelsen.
         */
        estimate: {
            label: 'Omtrent hvor lang tid tar den?',
            minutesSuffix: 'min',
            /**
             * ⚠ Sagt til den voksne om prisen, aldri til noen om arbeidet. «Omtrent» og «forslag»
             * bærer setninga — se den engelske kommentaren.
             */
            help: 'Brukes bare til å foreslå en pris, og bare nå. Det lagres ingen steder, og ingen andre ser det.',
            suggestion: 'Omtrent {reward} kr',
            useSuggestion: 'Bruk denne',
        },
    },

    /*
     * ── Å endre en oppgave som allerede finnes ───────────────────────────────────────────────────
     *
     * Før kunne en oppgave bare lages, ikke endres: å sette ny pris betød å ta den av tavla og lage
     * en ny, som kutter båndet til alt som allerede var gjort. `Chores/Amend` lukket det. Ordene her
     * bærer det ene en voksen må forstå — en endring gjelder framover og rører ikke noe noen
     * allerede har tjent.
     */
    amend: {
        open: 'Endre',
        openLabel: 'Endre {title}',
        title: 'Endre en oppgave',
        /**
         * ⚠ Setninga hele skjemaet hviler på, og den er formulert som en betryggelse, ikke som en
         * advarsel. Se den engelske kommentaren.
         */
        subtitle: 'Endringene gjelder framover. Ingenting noen allerede har tjent blir endret.',
        /**
         * ⚠ Sier hva den voksne skal gjøre i stedet, ikke bare at det ikke går. Se den engelske
         * kommentaren.
         */
        /*
         * ⚠ Kolon i stedet for artikkel. «En plikt» og «et oppdrag» har ulikt kjønn, så «forblir en
         * {kind}» blir «en oppdrag» annenhver gang. Det skjedde i en ekte nettleser. Se den engelske
         * kommentaren.
         */
        kindIsSettled: 'En oppgave beholder typen sin: {kind}. Skal den bytte, ta denne av tavla og lag en ny.',
        missing: 'Den oppgaven er ikke her lenger.',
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

        /* ── Slik går oppgaven — det som ligger under kortet ──────────────────────────────────
         *
         * Hele begrunnelsen står i `en/chores.ts`. Kort: det første grepet står på selve kortet,
         * for den som står fast i starten åpner ingenting for å finne ut hvor hun skal begynne.
         * De tre andre ligger bak ett trykk, på samme sted på hvert kort, i samme rekkefølge hver
         * gang.
         */
        guidance: {
            /**
             * Knappen som åpner det, under kortet og til venstre for «Ikke i dag».
             *
             * ⚠ Førsteperson, som `openProfile`: det er barnet som spør, ikke appen som tilbyr.
             * «Hjelp» sier noe om den som leser, og det er nettopp det denne ikke skal si.
             */
            open: 'Vis meg mer',
            /** Det skjermleseren sier. Må ha med oppgaven, ellers høres alle kortene like ut. */
            openAction: '{title}. Vis meg mer.',
            /**
             * Over begrunnelsen, og formulert om huset — ikke om den som leser.
             *
             * ⚠ «Derfor gjør vi det», aldri «derfor må du». Det første er et faktum man kan være
             * enig eller uenig i; det andre er et krav med en begrunnelse festet på.
             */
            whyHeading: 'Derfor gjør vi det',
            /**
             * Over stegene, og ordlyden er hele grunnen til at de forblir frivillige.
             *
             * ⚠ «Én måte», ikke «Steg» og ikke «Slik gjør du det». En nummerert liste under en
             * oppgave leses som en framgangsmåte av en sjuåring, og modellen har ingen
             * framgangsmåte: det finnes verken kommando eller hendelse for å hake av et steg, så
             * oppgaven er ett trykk fra ferdig med alle linjene urørt. «Kan» og ikke «skal» —
             * modalverbet er der dette avgjøres på norsk.
             */
            stepsHeading: 'Én måte å gjøre det på',
            /**
             * Over beskrivelsen av hvordan det ser ut når det er ferdig.
             *
             * To ord, ikke noe verb, ingen andreperson — samme bygg som `notToday`. Det beskriver
             * en tilstand på kjøkkenet, aldri en standard noen måles mot, og det er bare trygt å
             * være presis fordi ingenting i denne appen gir karakter.
             */
            doneHeading: 'Ferdig når',
        },
    },
} as const;

export default chores;
