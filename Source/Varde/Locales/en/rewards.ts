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

    ledger: {
        title: 'Money history',
        open: 'See money history',
        openFor: 'See the money history for {name}',
        balanceAfter: '{amount} kr left after this',
        kind: {
            earned: 'Earned',
            claimed: 'Chosen',
            settled: 'Settled',
            other: 'Movement',
        },
        empty: {
            title: 'Nothing has moved yet',
            description:
                'Chores, choices and settlements will appear here as they happen.',
        },
    },

    /**
     * Payday — settling the whole household in one act.
     *
     * ⚠ **Not one word here may suggest the app moved anything.** Varde records what a parent says
     * they handed over in the kitchen; no money crosses the wire and none ever will. So: "recorded",
     * never "paid"; "handed over", never "sent" or "transferred". The button is not "Pay everyone" —
     * it does not pay anybody, it writes down that somebody already did. The event behind it is
     * `RewardSettled` and not `RewardPaid` for the same reason.
     *
     * ⚠ These strings live here rather than beside the rest of the payout queue in `parent.payouts`.
     * They belong with the Rewards module the slice is in; the split is a wart, and a later pass
     * should move `parent.payouts` here rather than move these back.
     */
    payday: {
        /** Replaces the queue's old subtitle, which promised an order the list no longer uses. */
        subtitle: 'Everyone the household owes, in the same order every week.',
        /**
         * Load-bearing, the same way `parent.family.notARanking` is. This is the only screen showing
         * every child's balance at once, so it is the closest the app comes to a leaderboard, and the
         * order of the rows is what stops it being one. See the product decision on comparisons.
         */
        notARanking:
            'Not a scoreboard. The order is role and then name, and never how much is owed.',

        amountHelp:
            'Starts at the whole balance. Settle less and the rest stays in the queue. Clear it to nothing to leave somebody out today.',

        promises: {
            heading: 'Promises to keep',
            claimedOn: 'Chosen {date}',
            fulfill: 'Done',
            fulfillFor: 'Record that {title} was fulfilled for {name}',
            failed: 'That promise was not marked done',
        },

        /**
         * How the debt was discharged — the choice that lets the queue be cleared on a Saturday when
         * there is no cash in the house.
         *
         * ⚠ **Neither option may sound like the app did anything.** It records what a parent says
         * they did: coins out of a wallet, or money put somewhere it stays hers. Nothing here is a
         * payment method the app then carries out, and no word suggesting one — "transfer", "send",
         * "deposit" — belongs in this block.
         *
         * ⚠ **This is not a record of what she spent it on, and must never grow into one.** The two
         * options answer "where is the money now", never "what did she buy". A third option naming a
         * purchase would turn the payout screen into a child's spending history.
         *
         * Translated normally, unlike `kind` above: those are catalogue nouns the family argues
         * about by name, while these two are parent-only chrome with no household noun behind them.
         */
        settledAs: {
            label: 'How it was settled',
            /** The default. Every row starts here, so the ordinary Saturday costs no extra taps. */
            cash: 'Coins',
            savings: 'Put away',
            /** Names the concrete places, so "put away" is not left as an abstraction. */
            help: 'Put away means the sparegris, an account or an envelope — still hers, just not in her hand.',
        },

        /**
         * "Settlement" rather than "handover": a row can now be money put away rather than coins
         * changing hands, and the button covers both. It still records rather than pays — that part
         * is the one this wording may never lose.
         *
         * Singular spelled out, so it never reads "1 people".
         */
        confirmOne: 'Record the settlement for 1 person',
        confirmMany: 'Record the settlements for {count} people',
        /** The confirm is absent rather than a no-op that reports a payday happened. */
        confirmNone: 'Nothing to record',
        recording: 'Recording…',
        /** Mid-flight, so a parent can see how far through the list the screen is. */
        progress: 'Recording {done} of {total}…',

        /** Per-row states, from the moment the confirm is tapped. */
        row: {
            waiting: 'Waiting its turn',
            recording: 'Recording…',
            recorded: 'Recorded',
            refused: 'Not recorded',
            unrecorded: 'No answer',
        },

        outcome: {
            heading: 'What was written down',
            /** Never "payday complete" — the app did not complete anything, a parent did. */
            allRecorded: 'All {count} settlements are written down. {total} kr in total.',
            someRecorded:
                '{count} of {total} settlements are written down. {amount} kr in total.',
            noneRecorded: 'Nothing was written down.',
            /**
             * Printed only when both kinds were used, so an ordinary all-coins payday reads exactly
             * as it did before. A batch summary and nothing more — the app keeps no running total of
             * what has been put away, because it never learns when any of it comes back out.
             */
            splitByKind: '{cash} kr as coins, {savings} kr put away.',
            refusedHeading:
                'These were turned down, so nothing was written down for them',
            /** Safe to send again: the server declined before it wrote anything. */
            retry: 'Try these again',
            unrecordedHeading: 'These got no answer',
            /**
             * The honest sentence. The app cannot tell whether the settlement landed, and saying so
             * plainly is better than a retry button that might hand over the same coins twice.
             */
            unrecordedNote:
                'The app does not know whether these were written down. The balances above have been read again — check one before recording it a second time.',
        },
    },
} as const;

export default rewards;
