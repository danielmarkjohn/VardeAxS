const household = {
    avatarPicker: {
        label: 'Choose a picture',
        /** Announced for an avatar another member already signs in with. */
        taken: '{avatar}, already taken',
    },

    /**
     * The avatar catalogue.
     *
     * These are load-bearing for authentication, not decoration: a seven-year-old signs in by
     * finding her picture, and the name beside it is what she is read by a screen reader and what a
     * parent says out loud ("tap the fox"). The keys are the stable `Home.Common.Avatar` values and
     * never change; only these labels do.
     */
    avatars: {
        fox: 'Fox',
        cat: 'Cat',
        dog: 'Dog',
        owl: 'Owl',
        bear: 'Bear',
        rabbit: 'Rabbit',
        frog: 'Frog',
        penguin: 'Penguin',
        dragon: 'Dragon',
        unicorn: 'Unicorn',
        crown: 'Crown',
        fairy: 'Fairy',
        horse: 'Horse',
        astronaut: 'Astronaut',
        robot: 'Robot',
    },

    /**
     * The parent home — the screen a parent lands on, listing what is waiting for them.
     *
     * ⚠ **Every string here names a thing the reader has not done. None of them says anything about
     * another person.** "Not handed over" is a debt of mine; "Emily" appears only as who it is owed
     * to. There is no sentence in this block about how anybody is doing, and adding one turns the
     * screen into the private performance record `NEURODIVERGENCE.md` §6.13 refuses by name.
     *
     * The register is the parent surfaces' — denser than a child's board, and declarative rather than
     * imperative throughout (§3.1): the home states what is open, and never tells anyone to go and do
     * it. "Not handed over", not "Pay Emily now".
     *
     * Words naming Planning's own objects — the day a task is wanted by, an unowned task — are read
     * from `planning.tasks` rather than copied here, the same way the household shell's pills take
     * their labels from the module whose screen they open.
     */
    home: {
        /** The `/parent/home` pill. */
        nav: 'Home',
        /**
         * Accessible name for the unread count drawn on the Home pill.
         *
         * A number in a circle says nothing out loud. Deliberately the same sentence as the household
         * shell's badge, because it is the same fact reaching the same person on a second surface —
         * see decision D15.
         */
        unreadBadge: '{count} waiting',

        title: 'What needs me',
        /** One line naming the three things, so the screen explains itself on first open. */
        subtitle: 'Money, notices and tasks that are still open.',

        /**
         * ⚠ Celebrate-tone, not a grey "no items". Nothing owed, nothing unread and nothing come due
         * is the single best state this screen can be in, and rendering it as an absence throws that
         * away. Stated as a fact rather than as praise — the app records, and the warmth comes from
         * the room.
         */
        clear: {
            title: 'Nothing is waiting',
            description: 'No money to hand over, no notices, nothing dated today or earlier.',
        },

        money: {
            /** The corpus's own wording for this state — `NEURODIVERGENCE.md` §3.1. */
            title: 'Not handed over',
            /**
             * The day of the oldest unpaid chore, beside the amount.
             *
             * ⚠ A date, never an age. §4.7 asks for exactly this line — "«Emily · 18 kr · eldste fra
             * 12. juli». Never a badge that escalates, never red, never a count of days" — because a
             * date is a fact about a chore that was done, while "waiting 23 days" is a score against
             * the person reading it.
             */
            oldest: 'oldest from {day}',
            action: 'Open the payout queue',
        },

        unread: {
            title: 'Waiting in the inbox',
            /** Singular, so the commonest case does not read like a machine. */
            one: 'One notice is waiting.',
            many: '{count} notices are waiting.',
            /** The inbox lives on the household shell — `/house/inbox`, decision D13. */
            action: 'Open the inbox',
        },

        tasks: {
            /**
             * Flat and factual. Not "overdue", not a count, and not in red — §3.11.9 rules out saying
             * "3 overdue" at a person who is already aware, and the heading has nowhere to put one.
             */
            title: 'Dated today or earlier',
            /** Said when the board holds more than the home draws. */
            more: '{count} more on the board',
            action: 'Open the task board',
        },
    },

    /**
     * Holidays and time away — the household announcing that it is living a different life for a
     * stretch of days.
     *
     * ⚠ **`name` is the household's own word and this tree never replaces it.** «Påske», «Hytta»,
     * «Besteforeldrene» are what is written on the actual board, and the banner says them back
     * verbatim in both languages — the same reason `Plikt` and `Oppdrag` are not translated. What
     * *is* translated is everything around the word: what the period does, and to which screen.
     *
     * The kind labels below say what changes, never which holiday it is. An enum of the five
     * Norwegian school holidays was the tempting design and it is refused in `PeriodKind` — every
     * value in it would have changed exactly the same behaviour, which makes it a label wearing an
     * enum's clothes.
     */
    periods: {
        title: 'Holidays and time away',
        /** States the consequence, because that is the whole reason a parent types one in. */
        subtitle: 'The chore board and the routines follow these.',
        declare: 'Declare a period',
        loading: 'Getting the periods…',

        empty: {
            title: 'Nothing declared',
            description:
                'Declare a holiday or a trip, and every screen will say so on those days.',
        },

        /** Chip on a period covering today. */
        now: 'On now',
        /** Chip on a period that has not started. */
        upcoming: 'Coming up',
        /** Both days are included, which is why this is a range and not a duration. */
        dates: '{from} – {until}',

        /**
         * ⚠ Withdrawal is a correction, not a deletion, and the word has to carry that. The trip was
         * cancelled; the dates were typed wrong. Nothing counts how many a household took back, and
         * "Delete" would invite a screen that did.
         */
        withdraw: 'Take it back',
        withdrawFor: 'Take back {name}',
        withdrawFailed: 'That did not save',

        /** What a period *does*. Never which holiday it is. */
        kinds: {
            ferie: 'At home, no school',
            away: 'Away from home',
            /** Never valid on a declared period; here so a row can never render blank. */
            none: 'Not set',
        },
        /**
         * Each line names its own kind, so the two read as a choice rather than as two sentences
         * whose order you have to trust. The form shows both at once: the difference between them
         * *is* the decision, and a parent picking between two labels cannot make it from the labels.
         */
        kindHelp: {
            ferie: 'At home, no school — the chore board is unchanged, and steps set for after school stand down.',
            away: 'Away from home — the board and the routines are both empty, with the reason on them.',
        },

        form: {
            title: 'Declare a period',
            nameField: {
                label: 'What do you call it?',
                placeholder: 'Påske',
                help: 'The household’s own word. This is what everyone reads on the banner.',
            },
            kindField: {
                label: 'What changes?',
            },
            fromField: { label: 'First day' },
            untilField: { label: 'Last day' },
            /** Says the inclusive rule out loud, because a form cannot show it. */
            help: 'Both days count. One day off school is that day twice.',
        },

        /**
         * The banner, and the half of this feature that matters most.
         *
         * A board that is empty because the household is away **must say so**. An empty board with
         * no explanation reads as a broken board, and the child standing in front of it has no way
         * to tell the difference.
         *
         * ⚠ There is no board sentence for a holiday at home, and that is not an omission. A Ferie
         * leaves the chore board completely alone — the house is still here and so is the
         * washing-up — so a banner over a full board would be explaining away work that is still
         * perfectly doable and still on it.
         */
        banner: {
            away: {
                board: 'Nothing is on the board while we are away.',
                routines: 'The routines are resting while we are away.',
            },
            holiday: {
                routines: 'Steps set for after school are resting.',
            },
        },
    },

    /**
     * The member's own switches for the levelling game, on their own progress screen.
     *
     * ⚠ Every label names **what the setting does**, never who is assumed to need it. There is no
     * "autism mode" and there must never be one: a single switch that changes everything labels the
     * person on a shared kitchen kiosk where they do not get to choose who sees it, bundles
     * unrelated preferences, and implies the other mode is the one for normal people. A parent with
     * a headache should reach for the same switch and not feel they are borrowing something.
     *
     * The descriptions state the consequence in one line and never explain the mechanism. A child
     * turning levels off should not have to read a paragraph about unlock ladders to know what the
     * tap did.
     */
    preferences: {
        heading: 'What I want to see',
        /**
         * The honest frame for the whole panel. None of these change what anybody owes anybody,
         * which is exactly why a member is allowed to set their own.
         */
        hint: 'Nothing here changes what anyone has earned or is owed.',

        levels: {
            label: 'Levels and experience',
            /** The stated consequence, in the household's language. Never the ladder mechanics. */
            description: 'When this is off, every chore is open to me.',
        },
        streak: {
            label: 'Streak',
            /**
             * Flat and factual. Not "keep your run going" — a streak is a thing you may choose to
             * take on, never a thing the app talks you into.
             */
            description: 'Counts the days in a row with something done.',
        },
        comingSoon: {
            /** Matches the board's own heading over the teasers, so the two name one thing. */
            label: 'Coming soon',
            description: 'A peek at chores that open up later.',
            /** Shown instead while levels are off, when the switch would change nothing. */
            nothingLocked: 'Nothing is locked while levels are off.',
        },
        money: {
            /**
             * The same word the progress screen puts under the dashed coin, so the switch and the
             * figure it governs name one thing — the rule `comingSoon` follows for the board.
             */
            label: 'Money waiting',
            /**
             * Two sentences where every other row has one, and the second is load-bearing. A member
             * turning this off must not walk away believing she has hidden the figure from the parent
             * who owes it: she has not, and the honest place to say so is the row she is tapping,
             * not a paragraph she will find out about from somebody else.
             */
            description:
                'What I have earned and not been handed yet. Off hides it on my screens only.',
        },

        /**
         * The sensory half of the panel — how much the app moves and how saturated it is.
         *
         * A second group under its own heading rather than three more rows in the first, because the
         * two ask different questions. The switches above are about what a member wants to be part
         * of; these are about what a member can take today, and they are the ones somebody reaches
         * for mid-afternoon with a headache. Every word here is about the app rather than about the
         * person: there is no "sensitive", no "calm mode", nothing that labels the member on a
         * screen in a shared kitchen where they do not choose who reads it.
         */
        /**
         * The look picker — its own card, above the sensory group.
         *
         * ⚠ **Every name is a thing in the world that is that colour, and never a person, an age or
         * a taste.** That is the same rule `memberColors.ts` already follows with `sky`, `grass`,
         * `berry` and `plum`, and it is load-bearing here rather than decorative: the request this
         * feature answers was "pink, princesses and all things girly", and the temptation is to call
         * the pink one «Prinsesse».
         *
         * A colour name ages with the member who picks it. A stereotype is something she would
         * outgrow publicly, on a screen in the kitchen, in front of her family — and the day she
         * stopped choosing it, the app would have recorded a small statement about growing out of
         * something. «Rose» is a rose at seven and at fourteen. The same reasoning is why there are
         * four rather than two: with two, the second one is *marked*, and a household of four ends
         * up with "the normal look and the girl look".
         *
         * The princesses are served by the avatars — `crown`, `fairy`, `horse`, beside the `unicorn`
         * and `dragon` that were always there — which is the literal answer to what was asked for.
         */
        look: {
            heading: 'My colours',
            /** First person, and an invitation rather than a setting. It is the cheerful one. */
            hint: 'I can choose which colours my app is drawn in.',
            /** The accessible name for the group of swatches. */
            label: 'Choose your colours',
            blueberry: 'Blueberry',
            rose: 'Rose',
            fjord: 'Fjord',
            sand: 'Sand',
        },

        sensory: {
            heading: 'How this looks and moves',
            /** First person, like the rest of the panel. An offer, not a prompt. */
            hint: 'I can turn the app down on a day when it is too much.',

            celebration: {
                label: 'Finishing something',
                /**
                 * States what changes, never what is lost. `Still` keeps the tick and the bar — it
                 * removes the movement and nothing else — so the description must not read as
                 * "turn off the reward".
                 */
                description: 'How much moves when I finish something.',
                full: 'Everything',
                quiet: 'Quieter',
                still: 'Still',
            },
            motion: {
                label: 'Movement',
                /**
                 * "Even less" is doing real work: this setting can only ever reduce further than the
                 * device already does, and phrasing it as a plain on/off would imply it could put
                 * movement back — which it cannot, and must not appear to.
                 */
                description: 'Even less movement than this device already asks for.',
                fromSystem: 'Follow the device',
                reduced: 'Less',
            },
            palette: {
                label: 'Colours',
                /** "The same screen" is the promise: nothing moves, nothing disappears. */
                description: 'The same screen with the colour turned down.',
                standard: 'Usual',
                lowStimulus: 'Softer',
            },
        },

        /** The panel before the member's settings have arrived. */
        loading: 'Getting your settings…',
        /** A switch the server refused, when it said nothing useful about why. */
        failed: 'That did not save',
    },
} as const;

export default household;
