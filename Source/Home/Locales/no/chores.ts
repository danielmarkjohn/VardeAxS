const chores = {
    /** `Plikt` og `Oppdrag` står uoversatt i begge trærne — se kommentaren i `en/chores.ts`. */
    kind: {
        plikt: {
            name: 'Plikt',
            gloss: 'noe alle i huset skal gjøre — den gir erfaring, aldri penger',
        },
        oppdrag: {
            name: 'Oppdrag',
            gloss: 'ekstra arbeid du kan velge å ta — det gir både erfaring og lommepenger',
        },
    },

    card: {
        completeAction: 'Kryss av {title} som gjort. {experience} erfaring og {reward} kroner.',
        /** Samme, for en plikt. En plikt gir ingen penger, så teksten nevner ingen heller. */
        completeActionWithoutReward: 'Kryss av {title} som gjort. {experience} erfaring.',
        experienceSuffix: 'xp',
        /** Liten bisetning, med liten forbokstav — ikke en dom over at hun har blitt større. */
        outgrown: 'du har vokst fra denne',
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
        /** En tom tavle klokka fem er det beste som kan skje, og feires deretter. */
        allDone: 'Alt er gjort!',
        earnedToday: 'I dag: {experience} xp og {reward} kr',
        /** For en dag som bare besto av plikter. Ingen penger nevnes, for ingen ble tjent. */
        earnedTodayExperienceOnly: 'I dag: {experience} xp',
        nothingToday: 'Ingenting å gjøre i dag',
        nothingTodayHint: 'Kom tilbake i morgen.',
        /** Sier hva hun skal gjøre, aldri hva som gikk galt. Feilen er ikke hennes. */
        completionFailed: 'Det gikk ikke. Prøv en gang til.',
        /** Den ene gullinja under toppen etter et nytt nivå. Borte igjen etter 1,4 sekunder. */
        levelUp: 'Nivå {level}!',
        /** Merkelapp på penger en voksen fortsatt skylder. Aldri «saldo» — de har ikke flyttet seg. */
        waiting: 'Venter på deg',
        openProfile: 'Åpne framgangen min',
    },
} as const;

export default chores;
