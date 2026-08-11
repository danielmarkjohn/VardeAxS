const progression = {
    /** Accessible name on the level badge, and the fallback label under the XP bar. */
    level: 'Level {level}',

    /**
     * The word above the number on a large level badge. Separate from {@link level} because the
     * badge renders the caption and the number as two elements, so it cannot use a sentence with a
     * placeholder in it.
     */
    levelCaption: 'Level',

    xpBar: {
        atMaxLevel: 'Level {level}, the highest level',
        towardsNextLevel: '{percent}% of the way to level {level}',
        topLevel: 'Top level!',
        xpToNextLevel: '{xp} xp to level {level}',
    },

    streak: {
        /**
         * Deliberately not "{days} days in a row" — the Bokmål counterpart is written so it reads
         * correctly at one as well as at seven, without either tree needing plural rules.
         */
        days: '{days} day streak',
        /** Zero is "not started", never "you failed". No number, no red, no past tense. */
        none: 'No streak yet',
    },

    /**
     * The child's progress screen — the one place in the app where numbers are allowed to be big.
     *
     * Note what is NOT here: nothing comparing one member to another. A household is not a
     * competition, and the child who came last every week would simply stop playing.
     */
    profile: {
        title: 'My progress',
        streak: 'Streak',
        /**
         * "Waiting for you", never "balance". Varde does not pretend money has moved: it is
         * earned in the app and handed over by a parent, and those are different facts.
         */
        waiting: 'Waiting',
        earned: 'Earned so far',
        handedOver: 'Handed over',
        /**
         * The heading over the list of what she has done.
         *
         * ⚠ One word, and the word it is not is "today". This section used to be bounded by the day
         * and is now bounded by a count, which is what lets a quiet week reach further back instead
         * of getting shorter — see `Progression/Done/DoneList.tsx`. Do not put a number, a span or a
         * date range in this heading; each of them turns the list back into a week with the cells
         * taken out. No verb in the command form and no second person: this is a record, not a
         * verdict about the person reading it.
         */
        done: 'Done',
        /**
         * What a member who has never finished anything sees.
         *
         * ⚠ Reached only by somebody genuinely new — a member with any history at all sees her rows
         * instead. The line it replaced said "Nothing done yet today", which appeared on the worst
         * day of a member's month and made the main section of her own progress screen a hollow
         * circle. Nothing here counts, compares, or suggests she is behind.
         */
        nothingYet: 'Nothing here yet',
        nothingYetHint: 'The first chore that gets finished shows up here.',
    },
} as const;

export default progression;
