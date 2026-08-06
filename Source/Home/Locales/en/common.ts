const common = {
    back: 'Back',
    close: 'Close',
    checking: 'Checking…',
    tryAgain: 'Try again',

    /**
     * The currency suffix on every amount of pocket money.
     *
     * Identical in both languages, and here anyway: the alternative is a literal `kr` inlined in a
     * component, which is exactly the habit the next person copies when they reach for "kroner".
     */
    kroner: 'kr',

    language: {
        label: 'Language',
        /**
         * The language names are endonyms — each written in its own language, in BOTH trees. A
         * toggle offering "Norwegian" to somebody who only reads Norwegian helps nobody.
         */
        en: 'English',
        no: 'Norsk',
    },

    difficulty: {
        label: 'Difficulty',
        /** Accessible name for the meter. `{value}` of `{max}`, then the word for it. */
        meter: 'Difficulty {value} of {max}, {word}',
        /**
         * Words for the 1–10 scale. Short, concrete, and inside a seven-year-old's vocabulary —
         * nothing on a child surface should ask her to interpret "difficulty: 7".
         */
        easyPeasy: 'Easy peasy',
        easy: 'Easy',
        medium: 'Medium',
        hard: 'Hard',
        bossLevel: 'Boss level',
    },

    weekdays: {
        groupLabel: 'Days this chore is expected on',
        /** Summary shown when a chore's day mask is empty. */
        never: 'Never',
        /**
         * Three forms per day, because all three differ between languages and none can be derived
         * from another. The initials are the clearest case: Monday–Sunday reads M T W T F S S in
         * English and M T O T F L S in Bokmål, so slicing a translated full name would silently
         * print the wrong letter on Wednesday and Saturday.
         */
        monday: { initial: 'M', abbreviation: 'Mon', full: 'Monday' },
        tuesday: { initial: 'T', abbreviation: 'Tue', full: 'Tuesday' },
        wednesday: { initial: 'W', abbreviation: 'Wed', full: 'Wednesday' },
        thursday: { initial: 'T', abbreviation: 'Thu', full: 'Thursday' },
        friday: { initial: 'F', abbreviation: 'Fri', full: 'Friday' },
        saturday: { initial: 'S', abbreviation: 'Sat', full: 'Saturday' },
        sunday: { initial: 'S', abbreviation: 'Sun', full: 'Sunday' },
        shortcuts: {
            everyDay: 'Every day',
            schoolDays: 'School days',
            weekend: 'Weekend',
        },
    },
} as const;

export default common;
