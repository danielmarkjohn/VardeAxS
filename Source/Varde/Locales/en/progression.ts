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

        identity: {
            title: 'My name and picture',
            description: 'The two things you recognize as yourself around the house.',
            change: 'Change my name or picture',
            sheet: {
                title: 'My name and picture',
                name: 'My name',
                avatar: 'My picture',
                save: 'Save my profile',
                failed: 'That did not save',
            },
        },

        /**
         * Her own sign-in code, on her own screen.
         *
         * ⚠ **Second person throughout, and that is why this is not the parent tree's copy reused.**
         * `parent.household.code` is written about somebody — "Change the sign-in code for {name}",
         * "They will sign in by tapping their own picture" — because an administrator reading it is
         * looking at a table of other people. The reader here is the member whose code it is, and on
         * this screen she is seven. The sheet is the same sheet and the command is the same command;
         * only the voice differs, which is what the `copy` prop on `SetPinSheet` exists for.
         *
         * ⚠ Nothing here reports whether she currently has one. `MemberCredential` has no query
         * method at all — that absence is the whole mechanism keeping the verifier off the wire —
         * and the state is not worth a second query to say, because both answers lead to the same
         * button.
         */
        code: {
            title: 'My sign-in code',
            description: 'The digits you type after tapping your own picture.',
            change: 'Change my code',

            sheet: {
                title: 'My sign-in code',
                field: {
                    label: 'Four-digit code',
                    placeholder: '••••',
                    help: 'Four digits, typed on the big keypad at sign-in.',
                },
                save: 'Save my code',
                /**
                 * A first-class action rather than "clear the box and save", for the reason the
                 * parent tree gives: D12 rules that a member may have no credential at all, and a
                 * removal only reachable by guessing that an empty field means something is not
                 * reachable.
                 */
                remove: 'Remove my code',
                removeHelp:
                    'You will sign in by tapping your own picture, with no code at all.',
                /**
                 * The fallback when the server refuses without saying why. It usually does say —
                 * a parent removing her own code is told a parent needs one, in Norwegian — and
                 * that sentence is rendered untouched.
                 */
                failed: 'That did not save',
            },
        },
    },
} as const;

export default progression;
