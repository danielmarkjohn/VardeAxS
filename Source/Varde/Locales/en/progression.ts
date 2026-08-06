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
         * "Waiting for you", never "balance". HomeApp does not pretend money has moved: it is
         * earned in the app and handed over by a parent, and those are different facts.
         */
        waiting: 'Waiting',
        earned: 'Earned so far',
        handedOver: 'Handed over',
        doneToday: 'Done today',
        nothingToday: 'Nothing done yet today',
    },
} as const;

export default progression;
