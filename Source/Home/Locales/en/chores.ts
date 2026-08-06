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
        /**
         * The same, for a Plikt. A duty carries no money AT ALL — not "0 kroner" — so the spoken
         * name must not mention money either, or the one channel a blind child has would announce
         * a reward the screen deliberately does not show.
         */
        completeActionWithoutReward: 'Mark {title} as done. {experience} experience.',
        /** Suffix on the experience pill. Shorthand, and the same shorthand in both languages. */
        experienceSuffix: 'xp',
        /**
         * Shown on a chore the member has climbed past. Lower case and unpunctuated on purpose — it
         * is an aside, not a verdict, and it must not read as being told off for growing up.
         */
        outgrown: 'you have outgrown this one',
    },

    /**
     * The child's daily board — the screen the whole product exists for.
     *
     * Every string here is read by somebody who is still sounding words out, so the ceiling is a
     * six-year-old's vocabulary and eight words a sentence. Numbers beat words wherever both would
     * do: `+18 xp` is understood a year before "you earned eighteen experience points" is.
     */
    board: {
        greeting: 'Hi, {name}!',
        /** The divider done chores sink under. Done work is shown, never hidden. */
        doneToday: 'Done today',
        /** Heading over the locked teasers. Never "Locked" — this is a promise, not a refusal. */
        comingSoon: 'Coming soon',
        /** Singular is spelled out rather than templated, so it never reads "1 levels to go". */
        oneLevelToGo: 'One level to go',
        levelsToGo: '{levels} levels to go',
        /**
         * The empty board at five in the afternoon is the best outcome the app has, so it gets the
         * celebrate tone rather than a grey "no items".
         */
        allDone: 'All done!',
        earnedToday: 'Today: {experience} xp and {reward} kr',
        /** For a day made only of plikter. No money is mentioned, because none was earned. */
        earnedTodayExperienceOnly: 'Today: {experience} xp',
        nothingToday: 'Nothing to do today',
        nothingTodayHint: 'Come back tomorrow.',
        /**
         * A failed completion. It says what to do next and never what went wrong: the cause is a
         * server, and the child is not the person who can fix it.
         */
        completionFailed: 'That did not work. Try again.',
        /** The single gold line under the header after a level-up. Gone again in 1.4 seconds. */
        levelUp: 'Level {level}!',
        /** Label on the money a parent still owes. Never "balance" — it has not moved yet. */
        waiting: 'Waiting for you',
        openProfile: 'Open my progress',
    },
} as const;

export default chores;
