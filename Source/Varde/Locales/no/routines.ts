/*
 * Rutiner — de samme få stegene, i samme rekkefølge, hver morgen og hver kveld.
 *
 * Siden på `/house/routines` er den viktigste: en rutine er en rekkefølge noen går gjennom akkurat
 * nå, så ordene må være korte nok til å leses stående med en tannbørste i hånda. Katalogen på
 * `/parent/routineplans` er der stegene skrives, og den får være ordrikere.
 *
 * De fire språkreglene fra `Planning/design/NEURODIVERGENCE.md` §3.1, i rekkefølge:
 *
 *   1. Beskriv verden, ikke personen. Ingen andreperson — ikke «du», ikke «din plan».
 *   2. Fortellende, ikke bydende. Ingen verb i bydeform som overskrift, knappetekst eller tom
 *      tilstand. Derfor heter angreknappen «Ikke gjort likevel» og ikke «Sett den tilbake».
 *   3. Referat, ikke dom. Si hva som skjedde, aldri hvor bra. Ingen «flink jente» noe sted.
 *   4. Still aldri et spørsmål der det eneste akseptable svaret er ja.
 *
 * Ingenting her teller det som ikke ble gjort, og ingenting her gjentar en regel som serveren eier:
 * et tomt *når* eller et åttende steg blir avvist av serveren, på husets språk.
 */
const routines = {
    nav: {
        routines: 'Rutiner',
        today: 'Rutinen i dag',
        catalog: 'Rutineplaner',
    },

    today: {
        title: 'Det som skjer nå',
        empty: 'Ingen rutiner i dag.',
        emptyDescription: 'Ingenting står på planen i dag.',
        dayFinished: 'Alt for i dag er gjort.',
        finished: 'Hele planen er gjort.',
        next: 'Neste',
        remaining: '{count} igjen',
        oneRemaining: 'Én igjen',
        undo: 'Ikke gjort likevel',
        finishForNow: 'Ferdig for nå',
        showWholePlan: 'Hele planen',
        showOneStep: 'Ett om gangen',
        wholePlanLabel: 'Alle stegene i denne planen',
        noSteps: 'Ingenting er skrevet i denne planen ennå.',
        progressLabel: 'Hvor langt planen har kommet',
        stepDone: 'Gjort',
        stepNotDone: 'Ikke gjort ennå',
        stepNext: 'Neste',
        failed: 'Det gikk ikke gjennom.',
    },

    /*
     * ⚠ Navnene står på norsk i BEGGE trærne, som `Plikt` og `Oppdrag`. Det er disse ordene familien
     * sier til hverandre; glosen er det som krysser språket.
     */
    anchor: {
        nårJegVåkner: {
            name: 'Når jeg våkner',
            gloss: 'det første, før noe annet har skjedd',
        },
        etterFrokost: { name: 'Etter frokost', gloss: 'tallerkenen som går fra bordet' },
        etterSkolen: { name: 'Etter skolen', gloss: 'inn døra — sekk, sko, jakke' },
        førMiddag: { name: 'Før middag', gloss: 'dekke bordet, vaske hender' },
        etterMiddag: { name: 'Etter middag', gloss: 'rydde av, oppvaskmaskinen' },
        førLeggetid: {
            name: 'Før leggetid',
            gloss: 'tenner, pysj, sekken klar til i morgen',
        },
    },

    plan: {
        title: 'Rutineplaner',
        subtitle: 'Rutinene huset følger, i den rekkefølgen dagen skjer.',
        empty: 'Ingen rutiner ennå.',
        emptyDescription:
            'En rutine er noen få steg som skjer i samme rekkefølge hver gang.',
        newRoutine: 'En ny rutine',
        edit: 'Åpne denne rutinen',
        editorNewTitle: 'En ny rutine',
        editorTitle: 'Denne rutinen',
        editorTwoStages: 'Rutinen får navn først. Stegene kommer etter at den finnes.',
        titleField: 'Hva den heter',
        titlePlaceholder: 'Morgenen',
        whose: 'Hvem sin rutine det er',
        whenInTheDay: 'Når på dagen',
        days: 'Hvilke dager',
        retire: 'Ta den ut av dagen',
        retired: 'Ikke i dagen lenger',
        showRetired: 'Ta med dem som er tatt ut',
        inToday: 'Med i dag',
        steps: 'Stegene',
        stepCount: '{count} steg',
        oneStep: 'Ett steg',
        noSteps: 'Ingen steg ennå.',
        unknownMember: 'Noen som har flyttet ut',
        failed: 'Det gikk ikke gjennom.',
    },

    step: {
        when: 'Når',
        whenHint: 'Det som nettopp har skjedd',
        whenPlaceholder: 'jeg er ferdig med frokost',
        then: 'Så',
        thenHint: 'Den ene tingen som blir gjort',
        thenPlaceholder: 'setter jeg tallerkenen i oppvaskmaskinen',
        useThePreviousStep: 'Bruk steget før',
        completesChore: 'Dette krysser av en oppgave også',
        noChore: 'Ingenting på tavla',
        add: 'Enda et steg',
        remove: 'Ta ut steget',
        moveEarlier: 'Tidligere i planen',
        moveLater: 'Senere i planen',
        full: 'Sju steg er så langt en rutine går.',
    },

    rehearsal: {
        notYet: 'Ikke gått gjennom ennå',
        action: 'Gå gjennom den høyt',
        done: 'Gått gjennom',
        why: 'En plan virker når den er sagt høyt.',
    },
} as const;

export default routines;
