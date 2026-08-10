const rewards = {
    /**
     * ⚠ Like `chores.kind`, the reward kinds keep their Norwegian names in BOTH trees — the
     * household says *penger*, *opplevelse* and *sparemål*, and the backend's own validator message
     * ("Say whether this is penger, en opplevelse or et sparemål") already speaks that way. The
     * `gloss` is what carries the meaning to an English reader.
     */
    kind: {
        cash: {
            name: 'Penger',
            gloss: 'coins in your hand — worth whatever you have earned so far, so it has no price',
        },
        experience: {
            name: 'Opplevelse',
            gloss: 'something to do together, like film night or choosing what is for dinner',
        },
        savingsGoal: {
            name: 'Sparemål',
            gloss: 'a named thing you are saving up for, usually over several weeks',
        },
    },

    /**
     * What a member can spend on — the screen that makes the money mean something.
     *
     * Three groups, in this order: what she can have now, what she is saving towards, and what
     * another level or two would put within reach. The last group is the point of the unlock
     * ladder, so it is drawn as an invitation and never as a wall.
     */
    showcase: {
        title: 'Prizes',
        /** Precedes a `CoinAmount`, so the number is not repeated in words. */
        youHave: 'You have',
        affordable: 'You can get this now',
        savingUpFor: 'You are saving for',
        locked: 'Coming soon',
        stillNeeded: '{amount} kr to go',
        /**
         * The bar's accessible name. It says "of the way there" rather than "saved" because the
         * bar measures everything the member has ever earned towards the price, not what is left
         * in her wallet — see the remarks on `ShowcaseEntry`. A member who earned the whole price
         * and was then handed the coins reads a full bar above "40 kr to go", and calling that
         * "100% saved" would be the one wording that makes the pair a contradiction.
         */
        earnedSoFar: '{percent}% of the way there',
        /** Singular spelled out, so it never reads "1 levels to go". */
        oneLevelToGo: 'One level to go',
        levelsToGo: '{levels} levels to go',
        empty: 'No prizes yet',
        emptyHint: 'A grown-up adds them.',
    },
} as const;

export default rewards;
