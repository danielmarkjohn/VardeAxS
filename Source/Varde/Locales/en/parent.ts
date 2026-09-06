/*
 * The parent and administrator surfaces.
 *
 * A module of its own rather than keys scattered through `chores`, `rewards`, `household` and
 * `progression`, because these strings are written in a different register from everything else in
 * the app. The child surfaces are capped at a six-year-old's vocabulary and eight-word sentences
 * (UX.md §5.3); the parent surfaces are allowed to be denser and wordier precisely so hers do not
 * have to be. Keeping the two registers in separate files is what stops a phrase written for a
 * parent drifting onto a child's board.
 *
 * The chore kinds (`Plikt`/`Oppdrag`) and reward kinds (`Penger`/`Opplevelse`/`Sparemål`) are NOT
 * repeated here — they live in `chores.kind` / `rewards.kind` and stay untranslated in both trees.
 */
const parent = {
    nav: {
        /** Accessible name for the parent navigation landmark. */
        label: 'Parent screens',
        payouts: 'Pay out',
        chores: 'Chores',
        rewards: 'Rewards',
        household: 'Household',
        family: 'Family',

        /*
         * The four authoring screens, drawn after the five above.
         *
         * Each one has a member-facing counterpart under `/house/*`, and the pair is deliberately
         * split: `tasks` hands work out while `/house/lists` is kept together, `kitchen` plans the
         * week while `/house/meals` answers what is for dinner, `routineplans` writes the steps
         * while `/house/routines` walks them. Calendar has no entry here on purpose — scheduling is
         * open to everybody, so it lives only on `/house/calendar`. See decision D13.
         */
        tasks: 'Tasks',
        kitchen: 'Meal plan',
        routineplans: 'Routine plans',
        settings: 'Notifications',
    },

    gate: {
        signedOut: {
            title: 'Sign in first',
            description: 'These screens are for parents. Sign in to open them.',
        },
        notAllowed: {
            title: 'Not your screen',
            description: 'Ask a parent — this part of the app is theirs.',
        },
        administratorOnly: {
            title: 'Administrator only',
            description: 'Only the household administrator can change who lives here.',
        },
    },

    /** Chrome shared by every parent screen. */
    shared: {
        loading: 'Loading…',
        failed: 'That did not load',
        retry: 'Try again',
        cancel: 'Cancel',
        anyone: 'Anyone',
        /** A level, shown in a table cell. `progression.level` is the spoken form. */
        levelShort: 'L{level}',
        unlocksAt: 'Unlocks at level {level}',
        experienceSuffix: 'xp',
        /** Fallback for a member id that no longer resolves to anybody. */
        unknownMember: 'Someone who has left',
    },

    roles: {
        none: 'Not set',
        child: 'Child',
        parent: 'Parent',
        administrator: 'Administrator',
    },

    payouts: {
        title: 'Pay out',
        subtitle: 'What the household owes right now, longest wait first.',
        /** Neutral by construction. A queue is a list of what is owed, never a telling-off. */
        empty: {
            title: 'Nothing owed',
            /* "Settled" rather than "handed over": a debt can now be discharged as money put away. */
            description: 'Everything that has been earned has been settled.',
        },
        totalOwed: 'Owed in total',
        owedTo: 'Owed to {name}',
        waitingSince: 'Waiting since {date}',
        choresOne: '1 chore',
        choresMany: '{count} chores',
        showBreakdown: 'Show what this is made of',
        hideBreakdown: 'Hide what this is made of',
        breakdownHeading: 'What it is made of',
        breakdownMissing:
            'The itemisation has not caught up yet — the total is still right.',
        /**
         * Bare on purpose. It used to read "Handing over", which presumed coins; the control beside
         * it — `rewards.payday.settledAs` — now carries how the money moved, so this field says only
         * how much.
         */
        amountLabel: 'Amount',
        amountHelp:
            'Starts at the whole balance. Hand over less and the rest stays in the queue.',
        /** Records a physical act that already happened, so the wording says so. */
        handOver: 'Handed over',
        settling: 'Recording…',
    },

    chores: {
        title: 'Chores',
        subtitle: 'Everything the household expects, retired ones included.',
        define: 'Define chore',
        empty: {
            title: 'No chores yet',
            description: 'Define the first one and it appears on the board the same day.',
        },
        columns: {
            chore: 'Chore',
            kind: 'Kind',
            unlocksAt: 'Unlocks at',
            pays: 'Pays',
            gives: 'Gives',
            days: 'Days',
            who: 'Who',
            actions: 'Actions',
        },
        retire: 'Retire',
        retireLabel: 'Retire {title}',
        retired: 'Retired',
        /**
         * Opens the description form. Two words, because the button changes what it says once there
         * is something to change — a parent has to be able to tell at a glance which chores they have
         * already been through, without the screen counting them.
         */
        describe: 'Describe',
        describeAgain: 'Edit description',
        describeLabel: 'Describe how {title} goes',
        describeAgainLabel: 'Edit how {title} goes',
        /** Why a retired chore is still on this table at all. */
        retiredNote:
            'Retired chores stay listed so it is clear why they stopped appearing.',
        activeCount: '{count} on the board',
        retiredCount: '{count} retired',
        showRetired: 'Show retired',
        hideRetired: 'Hide retired',

        form: {
            title: 'New chore',
            titleField: {
                /**
                 * ⚠ "What is it about?", not "What is it called?", and the hint is the point.
                 *
                 * Chore titles are free text a parent types, and parents type imperatives — *Empty
                 * the dishwasher*, *Make your bed*. The app cannot rewrite them, so it changes what
                 * it invites. A board of nouns reads as an inventory of the day's things; a board of
                 * imperatives reads as a list of orders from somebody who is not in the room.
                 */
                label: 'What is it about?',
                placeholder: 'The dishwasher',
                help: 'A thing, not an instruction. "The dishwasher", not "Empty the dishwasher". Keep it short — it has to fit on a card.',
            },
            kindField: {
                label: 'What kind is it?',
                /** The distinction the whole money model rests on, stated where it is chosen. */
                help: 'A Plikt earns experience and never money. An Oppdrag earns both.',
            },
            unlocksAtField: {
                label: 'Which level does it unlock at?',
                help: 'It appears on a member’s board once they reach this level. Level 1 means everyone sees it from the start.',
            },
            rewardField: {
                label: 'What does it pay?',
                help: 'Up to {max} kr.',
                /** Shown in place of the help text the moment Plikt is chosen. */
                pliktHelp: 'A Plikt pays nothing. That is what makes it a Plikt.',
            },
            experienceField: {
                label: 'What does it give?',
                help: 'Experience. Every chore gives some, whichever kind it is.',
            },
            scheduleField: {
                label: 'Which days?',
            },
            assignedToField: {
                label: 'Whose is it?',
                placeholder: 'Anyone',
            },
            sharedWorkField: {
                /**
                 * Asked as the household's own question — *how many of these are there?* — rather
                 * than in the model's words. It sits beside the assignee because that is where a
                 * parent is already deciding whose work this is, and it is a separate question:
                 * open to anyone says nothing about whether there is one car or one bed each.
                 */
                label: 'How many of these are there?',
                each: 'One each',
                once: 'One job for the house',
                help: 'One each: everybody does their own, and everybody earns it. One job for the house: whoever gets to it does it, and it leaves the board for today.',
            },
        },

        /**
         * The description form — where a job starts, the order, what finished looks like, and why.
         *
         * ⚠ Every string here has one job beyond naming a field: keeping a parent from turning help
         * into a requirement. The intro says all of it is optional, the steps help says a chore can
         * be ticked done with every step untouched, and the reason help gives the shape to avoid
         * rather than only the shape to aim for. Those three sentences are the feature as much as the
         * fields are — the same fields with encouraging copy would produce a five-step checklist on
         * every chore inside a fortnight.
         */
        describeForm: {
            title: 'How this chore goes',
            /** Names the chore being described, since the form is opened from a row in a table. */
            subtitle: '{title}',
            intro: 'All of it is optional. A chore with none of it works exactly as it does now.',
            firstMoveField: {
                label: 'Where does it start?',
                placeholder: 'open the door',
                /**
                 * ⚠ The example is deliberately something that is not part of the job. That is the
                 * distinction the whole field rests on, and it is the one a parent gets wrong by
                 * writing step one here instead.
                 */
                help: 'One physical action, smaller than you think. The card puts “First:” in front of it. Not step one — “take the vacuum out” is not vacuuming.',
            },
            stepsField: {
                label: 'What order does it go in?',
                help: 'Up to {max}, and most chores need none. The steps are there for the days somebody wants them: a chore can always be ticked done with every step untouched.',
                placeholder: 'One step',
                removeLabel: 'Remove step {number}',
                /** Shown once the fifth step is written, in place of the empty row. */
                full: 'That is the fifth. A chore that needs more than {max} is really two chores.',
            },
            doneLooksLikeField: {
                label: 'What does finished look like?',
                placeholder: 'no plates left on the counter',
                /**
                 * ⚠ Says why it is safe to be precise. Without that sentence the natural reading of
                 * the field is "the standard I will be checking against", which is the one thing it
                 * must never become.
                 */
                help: 'The finished state, described. Nobody is ever marked against it — there is no rating anywhere in this app — and that is what makes it safe to be exact.',
            },
            whyItMattersField: {
                label: 'Why does it exist?',
                placeholder: 'So we can eat together at the table',
                help: 'A reason about the household, not about the person doing it. “So we can eat together at the table”, never “because you need to learn responsibility”.',
            },
            /** The card, drawn as the member will see it, under the fields that change it. */
            preview: {
                label: 'On the board it looks like this',
            },
        },
    },

    /*
     * What the published board can pay in a week, shown on the chore catalogue.
     *
     * ⚠ Every word here is about the BOARD and none of it about a person, and that is the constraint
     * the whole section is written under. No name, no count of what anybody did, no comparison, no
     * completion rate, no "spent against". The number moves when a parent publishes, retires or
     * re-prices a chore — never when a child does one.
     *
     * ⚠ And it is a ceiling, not a budget. There is no limit to set here, so there is no overspend,
     * so there is no culprit — and the culprit would have been a child who did too many chores.
     * Every figure is phrased "up to", because that is what an upper bound is. If a word ever
     * appears in this section that could be read as a target missed, it is the wrong word.
     */
    ceiling: {
        title: 'What this board can pay',
        /**
         * The caption beside the figure. "At most" is doing the work of the whole feature: it is an
         * upper bound and never an expectation, so it may not read as a target the household is
         * heading for.
         */
        aWeek: 'a week, at most',
        /**
         * How the figure is arrived at, so a surprising number can be checked rather than doubted.
         * The last clause is the one that surprises: a chore everybody owes separately is earned
         * separately by each of them, which is the default for a new chore.
         */
        howItIsCounted:
            'Every Oppdrag, on each day it is expected, for everyone who can take it.',
        /** The second figure, drawn only when the ladder is actually holding something back. */
        whenUnlocked: 'Up to {amount} kr a week once everything here has been unlocked.',
        /** What sits between the two figures, so the difference is legible rather than mysterious. */
        lockedOne: 'One more Oppdrag waits further up the ladder.',
        lockedMany: '{count} more Oppdrag wait further up the ladder.',
        /** A board of nothing but Plikt, which is a perfectly good board. */
        nothing: 'Nothing on this board pays anything yet.',
    },

    rewards: {
        title: 'Rewards',
        subtitle: 'What earnings can be spent on, withdrawn ones included.',
        offer: 'Offer reward',
        empty: {
            title: 'Nothing on the catalogue',
            description:
                'Offer something and it shows up for everyone who has the level for it.',
        },
        columns: {
            reward: 'Reward',
            kind: 'Kind',
            price: 'Price',
            unlocksAt: 'Unlocks at',
            who: 'Who',
            actions: 'Actions',
        },
        withdraw: 'Withdraw',
        withdrawLabel: 'Withdraw {title}',
        withdrawn: 'Withdrawn',
        withdrawnNote:
            'Withdrawn rewards stay listed because a claim in someone’s history points at one.',
        availableCount: '{count} on the catalogue',
        withdrawnCount: '{count} withdrawn',
        showWithdrawn: 'Show withdrawn',
        hideWithdrawn: 'Hide withdrawn',
        /** A cash-out is worth whatever is owed, so the price column is empty for it. */
        unpriced: 'No price',

        form: {
            title: 'New reward',
            titleField: {
                label: 'What is it called?',
                placeholder: 'Film night',
                help: 'Keep it short — it has to fit on a card.',
            },
            kindField: {
                label: 'What kind is it?',
                help: 'Penger is worth whatever is owed. The other two cost a fixed amount.',
            },
            priceField: {
                label: 'What does it cost?',
                help: 'What a member spends to claim it.',
                /** Replaces the help text, and the field is disabled, when Penger is chosen. */
                cashHelp: 'Penger has no price — it is worth whatever is owed that week.',
            },
            unlocksAtField: {
                label: 'Which level does it unlock at?',
                help: 'It appears in the showcase once a member reaches this level.',
            },
            availableToField: {
                label: 'Who is it for?',
                placeholder: 'Anyone',
            },
        },
    },

    household: {
        title: 'Household',
        subtitle: 'Who lives here and what they are allowed to do.',
        addMember: 'Add member',
        empty: {
            title: 'Nobody here yet',
            description: 'Add the first member and the sign-in picker fills itself in.',
        },
        columns: {
            member: 'Member',
            role: 'Role',
            colour: 'Colour',
            signInCode: 'Sign-in code',
            status: 'Status',
            actions: 'Actions',
        },
        presence: {
            here: 'Here',
            steppedBack: 'Stepped back',
        },
        role: {
            change: 'Change role',
            changeFor: 'Change the role for {name}',
            title: 'Role',
            field: 'What are they allowed to do?',
            save: 'Save role',
            failed: 'That role did not change',
        },
        stepBack: {
            action: 'Step back',
            actionFor: 'Take {name} off the active household surfaces',
            title: 'Step back',
            confirm: 'Take them off the active surfaces',
            explanation:
                'They will leave the sign-in picker, family overview, and choices meant for people who are here.',
            kept: 'Their history and everything they are owed stay exactly as they are. They can be welcomed back.',
            failed: 'They did not step back',
        },
        rejoin: {
            action: 'Welcome back',
            actionFor: 'Welcome {name} back to the active household surfaces',
            failed: 'They did not rejoin the household',
        },

        /**
         * Whether a member has a code, and the way to change it.
         *
         * ⚠ The column reports `RequiresPin` and nothing else. `MemberCredential` has no query
         * method — that absence is the whole mechanism keeping the verifier off the wire — so
         * there is nothing here derived from the hash, not its length and not a masked form of it.
         * The only question this column answers is "will this member be asked for a code".
         */
        code: {
            has: 'Four digits',
            /** Not "none" and not "no code" — this is a way of signing in, not a gap. */
            none: 'Taps their picture',
            change: 'Change',
            /** Accessible name on the per-row button, which shows only the word above. */
            changeFor: 'Change the sign-in code for {name}',

            sheet: {
                title: 'Sign-in code',
                field: {
                    label: 'Four-digit code',
                    placeholder: '••••',
                    help: 'Four digits, typed on the big keypad at sign-in.',
                },
                save: 'Save code',
                /**
                 * A first-class action rather than "clear the box and save". D12 rules that a
                 * member may have no credential at all, and a removal that is only reachable by
                 * guessing that an empty field means something is not reachable.
                 */
                remove: 'Remove the code',
                /** Under the remove button. States the trade plainly rather than warning. */
                removeHelp:
                    'They will sign in by tapping their own picture, with no code at all.',
                /** A parent or administrator may not be left without one; the server says so too. */
                failed: 'That did not save',
            },
        },
        /** The kernel enforces this; saying it here stops an administrator trying. */
        administratorNote:
            'At least one present administrator is required, and names have to be unique — two Emilys make the sign-in picker ambiguous at exactly the moment it must not be.',
        memberCount: '{count} members',

        form: {
            title: 'New member',
            nameField: {
                label: 'What are they called?',
                placeholder: 'Emily',
                help: 'What everybody in the house calls them.',
            },
            avatarField: {
                label: 'Pick a picture',
                help: 'This is what they tap to sign in, so pick something they can name.',
            },
            roleField: {
                label: 'What are they allowed to do?',
            },
            pinField: {
                label: 'Four-digit PIN',
                placeholder: '••••',
                help: 'Four digits, typed on the big keypad at sign-in. Leave it empty for a child who signs in by tapping her own picture. A parent or an administrator needs one.',
            },
        },
    },

    family: {
        title: 'Family',
        subtitle: 'Where everyone stands, in role and name order.',
        /*
         * Load-bearing, not a disclaimer. D-3 in the product decisions: no leaderboards, nothing
         * that can decrease. The order is the server's (role, then name) and there is deliberately
         * no sort control — automated sibling comparison is the specific harm this screen must not
         * cause.
         */
        notARanking:
            'Not a scoreboard. Nobody is ahead of anybody, and this list never re-sorts itself.',
        empty: {
            title: 'Nobody here yet',
            description: 'Add somebody to the household and they show up here.',
        },
        retainedHistory: {
            title: 'Money history for people away',
            description:
                'Stepping back removes somebody from the family overview, never from the history the household still owes them.',
        },
        experience: 'Experience',
        streak: 'Streak',
        /*
         * ⚠ There is deliberately no string here for a member who has switched levels or the streak
         * off, and one must not be added back. This screen used to show her "Turned off" where the
         * figure would be — reasoning, correctly, that the alternative was drawing "Level 1, 0 xp"
         * beside a sibling at level 5. Both are wrong: this is an always-on tablet in a kitchen the
         * whole household walks through, so a caption naming her opt-out broadcasts a private choice
         * to everybody in the house, and declining is supposed to cost nothing. Her card shows her
         * name and her face, and nothing stands in for what is gone — the absence is structural, and
         * `FamilyView.tsx` carries how the alignment survives it.
         */
        waiting: 'Waiting to be paid',
        doneToday: 'Done today',
        choresOne: '1 chore',
        choresMany: '{count} chores',
    },
} as const;

export default parent;
