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
        experienceSuffix: 'xp',
        /** Liten bisetning, med liten forbokstav — ikke en dom over at hun har blitt større. */
        outgrown: 'du har vokst fra denne',
    },
} as const;

export default chores;
