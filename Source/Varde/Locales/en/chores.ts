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
            /**
             * ⚠ "does", not "is expected to do", and the change is not to be reverted.
             *
             * "Expected to do" states an obligation, and this is the very first sentence a child
             * reads about the concept. "Something everyone in the house does" states the same
             * social fact — this is how this house works — as a description rather than as a rule
             * aimed at the reader. A description leaves the reader holding a fact and their own
             * agency; an obligation leaves them only the choice between complying and refusing.
             * The Norwegian is where this bites hardest: «skal gjøre» is the obligation modal.
             */
            name: 'Plikt',
            gloss: 'something everyone in the house does — it earns experience, never money',
        },
        oppdrag: {
            name: 'Oppdrag',
            gloss: 'extra work you can choose to take on — it earns experience and pocket money',
        },
    },

    card: {
        /**
         * The whole card is the tap target, so this is the accessible name for completing it.
         *
         * ⚠ A description, not an instruction. "Mark … as done" is an imperative, and an imperative
         * creates a slot in the conversation that only compliance or refusal fits into. Naming the
         * thing and its state leaves the reader holding a fact and their own agency, which is the
         * combination that actually produces action. The screen reader is also the only channel a
         * blind child has, so it must not be the one surface still issuing orders.
         */
        completeAction: '{title}. Not done yet. {experience} experience, {reward} kroner.',
        /**
         * The same, for a Plikt. A duty carries no money AT ALL — not "0 kroner" — so the spoken
         * name must not mention money either, or the one channel a blind child has would announce
         * a reward the screen deliberately does not show.
         */
        completeActionWithoutReward: '{title}. Not done yet. {experience} experience.',
        /** Suffix on the experience pill. Shorthand, and the same shorthand in both languages. */
        experienceSuffix: 'xp',
        /**
         * Shown on a chore the member has climbed past. Lower case and unpunctuated on purpose — it
         * is an aside, not a verdict, and it must not read as being told off for growing up.
         *
         * ⚠ No second person. "You have outgrown this one" is a claim about the reader; "from an
         * earlier level" is a fact about the chore. Same information, and only one of them has a
         * person in it.
         */
        outgrown: 'from an earlier level',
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
         * ⚠ A record of the day's state, not a verdict on it. "All done! Well done, Emily!" is
         * praise issued by a machine that has been watching, which is the exact dynamic that turns
         * a record of what happened into a judgement of the person who did it.
         *
         * This reads colder, and that is the trade: the warmth is supposed to come from a parent,
         * in the room, out loud, where it means something. Same division of labour the app already
         * applies to money — it records what is owed and a person hands it over.
         */
        allDone: 'The board is empty for today.',
        earnedToday: 'Today: {experience} xp and {reward} kr',
        /** For a day made only of plikter. No money is mentioned, because none was earned. */
        earnedTodayExperienceOnly: 'Today: {experience} xp',
        nothingToday: 'Nothing is on the board today.',
        nothingTodayHint: 'The board fills up again tomorrow.',
        /**
         * A failed completion. It says what to do next and never what went wrong: the cause is a
         * server, and the child is not the person who can fix it.
         */
        completionFailed: 'That did not work. Try again.',
        /** The single gold line under the header after a level-up. Gone again in 1.4 seconds. */
        levelUp: 'Level {level}!',
        /** Label on the money a parent still owes. Never "balance" — it has not moved yet. */
        waiting: 'Waiting',
        openProfile: 'Open my progress',
    },
} as const;

export default chores;
