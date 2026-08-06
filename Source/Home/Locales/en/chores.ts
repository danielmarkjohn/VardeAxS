const chores = {
    /**
     * ⚠ `Plikt` and `Oppdrag` are NOT translated, in either tree.
     *
     * They are the household's own words for the single most consequential distinction in the model
     * — whether money may attach to a chore at all — and the family argues about them by name. There
     * is no English word that carries *plikt* without either softening it ("task") or hardening it
     * ("duty"), and a UI that says "duty" in English and "plikt" in Norwegian would be describing two
     * different rules. So the name stays put in both languages and the `gloss` carries the meaning
     * across; show the gloss wherever the term is introduced.
     */
    kind: {
        plikt: {
            name: 'Plikt',
            gloss: 'something everyone in the house is expected to do — it earns experience, never money',
        },
        oppdrag: {
            name: 'Oppdrag',
            gloss: 'extra work you can choose to take on — it earns experience and pocket money',
        },
    },

    card: {
        /** The whole card is the tap target, so this is the accessible name for completing it. */
        completeAction: 'Mark {title} as done. {experience} experience and {reward} kroner.',
        /** Suffix on the experience pill. Shorthand, and the same shorthand in both languages. */
        experienceSuffix: 'xp',
        /**
         * Shown on a chore the member has climbed past. Lower case and unpunctuated on purpose — it
         * is an aside, not a verdict, and it must not read as being told off for growing up.
         */
        outgrown: 'you have outgrown this one',
    },
} as const;

export default chores;
