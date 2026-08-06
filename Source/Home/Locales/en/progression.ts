const progression = {
    /** Accessible name on the level badge, and the fallback label under the XP bar. */
    level: 'Level {level}',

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
} as const;

export default progression;
