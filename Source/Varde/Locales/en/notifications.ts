/*
 * What the household has been told, and what it wants to hear about.
 *
 * The inbox is on `/house/inbox` because being told what happened is not administration — a child
 * hearing that her chore was paid out is the notification working.
 *
 * ⚠ **The sentence that used to follow was wrong, and it cost a child her own settings.** It read
 * *"Choosing what gets sent is, so the preferences screen sits on `/parent/settings`."* The first
 * half is true of quiet hours only. `Notifications/Preferences/Set` is
 * `[Roles(Child, Parent, Administrator)]` and so is the `ForMember` query beside it — choosing what
 * lands in **your own** inbox is the same act as reading it, and the module was built that way on
 * purpose. Behind the parent gate, she could neither change it nor see what it was.
 *
 * The screen is on `/house/inbox/settings` now, reached from the inbox it is about, and it keeps
 * its parent route as well. The one genuinely parent-only control on it — quiet hours — is hidden
 * by `mayChooseQuietHours` rather than by the door, which is how Kitchen has always done it.
 *
 * The unread badge on the Inbox pill is NOT here: it is shell chrome, drawn by `HouseShell`, and
 * its accessible name lives with the rest of that shell's strings in `app.house.nav`.
 *
 * ── The voice ────────────────────────────────────────────────────────────────────────────────────
 *
 * Every sentence in this file reports something that HAPPENED. Nothing counts what somebody failed
 * to do, nothing is overdue, nothing is late, and nothing asks anybody to hurry. `NotificationKind`
 * has no value for a thing that did not happen and this tree must not invent one in words — see
 * `Planning/design/NOTIFICATIONS.md` §2 and `.ai/rules/domain.md`.
 *
 * An empty inbox is written as a good outcome, not as an absence. It is the same reasoning as the
 * empty chore board: the state worth celebrating must not render as a grey "no items".
 *
 * ── Why the sentences are here and not in the read model ─────────────────────────────────────────
 *
 * `DigestGroup` carries `count`, `kind`, `settledAs` and `aboutName` as facts. Turning those into a
 * sentence needs plural agreement, which is a property of a language rather than of the household,
 * so the grouping lives on the server and the wording lives here. Each kind therefore gets a `one`
 * and a `many` even where the two are identical — `memberJoined` can only ever happen once per
 * member, and writing the pair out anyway keeps every kind the same shape for the code that reads
 * them.
 *
 * `rewardSettled` is the one kind that branches before it reaches that pair, because one sentence
 * cannot be true of both ways of settling. See the comment on it.
 */
const notifications = {
    nav: {
        /** The `/house/inbox` pill. */
        inbox: 'Inbox',
        /** The `/parent/settings` pill — who hears about what, and when the house is quiet. */
        settings: 'Notifications',
    },

    inbox: {
        title: 'What happened',
        /**
         * States the pull-only rule to the household in one line — decision D15.
         *
         * It is worth saying out loud rather than leaving as an absence: a person who has met other
         * apps assumes a phone will buzz, and an assumption nobody corrects is how "I never heard
         * about it" becomes "the app is broken".
         */
        subtitle: 'Nothing here arrives on its own. It waits until you come and look.',
        looking: 'Looking…',
        /** The count above the list. Singular and plural, because one is the common case. */
        waitingOne: 'One thing waiting',
        waitingMany: '{count} things waiting',
        clearAll: 'Put all of it behind me',
        clearing: 'Putting it away…',
        /** On each group. Never "dismiss" and never "delete" — nothing here is destroyed. */
        markGroupRead: 'Put this behind me',
        expand: 'Show each one',
        collapse: 'Show fewer',
        /** Screen-reader heading over the individual lines inside an expanded group. */
        linesHeading: 'Each one on its own',
        /**
         * Shown when a group is standing in for more lines than it is carrying.
         *
         * The group's `count` and its `entries` come from the same composition, so they normally
         * agree. When they do not, clearing the group can only cover the lines actually in hand, and
         * saying so is better than a count that quietly refuses to go down.
         */
        partial: 'Only the lines shown here can be put away.',
        empty: {
            title: 'Nothing waiting',
            description: 'A quiet inbox is a good day.',
        },
        /** Fallback when a command is refused and the server said nothing usable. */
        failed: 'That did not go through. Try again in a moment.',
    },

    /**
     * One line per group of things that happened.
     *
     * `other` exists for the enum's `none` member, which no reducer in the module can produce. It is
     * here so the code that maps a kind to a sentence is total rather than throwing on a value the
     * wire could still carry after a future kind is added and an old browser tab is left open.
     */
    group: {
        choreCompleted: {
            one: '{name} finished a chore',
            many: '{name} finished {count} chores',
        },
        rewardClaimed: {
            one: '{name} chose something',
            many: '{name} chose {count} things',
        },
        /**
         * The one kind that cannot be said in a single sentence.
         *
         * `SettlementKind` answers where the money is now, and the two answers — in her hand, or put
         * somewhere it stays hers — are two different facts about a child's own money. "Was paid"
         * covered both and was false for half of them, told to the person least able to check it.
         * The server groups settlements by kind as well as by day, so a group is never half of each.
         *
         * ⚠ Neither sentence may name a container. The sparegris, an account and an envelope on the
         * shelf are all `savings`, deliberately, so "in the sparegris" would be the screen inventing
         * the one detail nobody recorded — the same mistake in a smaller size.
         *
         * ⚠ And no total accumulates anywhere. This says what happened once; the app never learns
         * when money comes back out, so any running "saved so far" figure would drift into telling a
         * child she has money she has already spent.
         */
        rewardSettled: {
            cash: {
                one: '{name} got money in hand',
                many: '{name} got money in hand {count} times',
            },
            savings: {
                one: '{name} had money put away',
                many: '{name} had money put away {count} times',
            },
            /**
             * `SettlementKind.none`, which is a real state and always will be: every settlement
             * written down before the household could say how has no kind in its payload. It says
             * the part that is known and stops. Not an error, and never a guess at coins.
             */
            unrecorded: {
                one: 'A settlement was written down for {name}',
                many: '{count} settlements were written down for {name}',
            },
        },
        memberJoined: {
            one: '{name} joined the house',
            many: '{name} joined the house',
        },
        memberSteppedBack: {
            one: '{name} stepped back from the house',
            many: '{name} stepped back from the house',
        },
        memberRejoined: {
            one: '{name} came back to the house',
            many: '{name} came back to the house',
        },
        taskAssigned: {
            one: 'A task was put on your list',
            many: '{count} tasks were put on your list',
        },
        memberRoleChanged: {
            child: {
                one: '{name} is now a child member',
                many: '{name} is now a child member',
            },
            parent: {
                one: '{name} is now a parent',
                many: '{name} is now a parent',
            },
            administrator: {
                one: '{name} is now an administrator',
                many: '{name} is now an administrator',
            },
            unknown: {
                one: "{name}'s role changed",
                many: "{name}'s role changed",
            },
        },
        other: {
            one: 'Something happened with {name}',
            many: '{count} things happened with {name}',
        },
    },

    settings: {
        title: 'What the house tells you',
        subtitle:
            'Nothing is sent anywhere. This is what is waiting when you open the inbox.',
        /**
         * The control on the inbox that opens this screen.
         *
         * Shorter than {@link title} because it sits beside *What happened* in the same header, and
         * two full sentences competing at the same size is how a person reads neither. It is a
         * question rather than a noun — "Notifications" would be the module's name for itself, and
         * a seven-year-old standing at a screen full of notices does not need to be told she is
         * looking at notifications.
         */
        open: 'What you hear about',

        preferences: {
            heading: 'What you hear about',
            /**
             * ⚠ Worded against `Inbox/Inbox.cs`, not against the design brief.
             *
             * `MemberInbox.ForMember` filters its unread lines through `WantsToHearAbout`, so a kind
             * turned off leaves that member's inbox and that member's badge. `NOTIFICATIONS.md` §4
             * says "the notice stays in the inbox", which was written when there was a delivery
             * channel for a preference to silence; with D15 there is none, and the observable effect
             * of a toggle is exactly this. Promising a person the line is still in their inbox when
             * it is not is the one failure worth avoiding here.
             */
            hint: 'Turning one off keeps that kind out of your inbox. Nothing is deleted — the house keeps the record either way.',
            looking: 'Looking…',
            /**
             * Shown when the query came back with no kinds at all.
             *
             * `ForMember` enumerates every kind server-side, so this is the shape of a read that
             * failed rather than of a member who has chosen nothing. Saying "looking" forever would
             * describe a screen that is still working when it has stopped.
             */
            unanswered: 'Nothing came back to choose from.',
            failed: 'That did not go through. Try again in a moment.',
            kind: {
                choreCompleted: {
                    label: 'A chore was finished',
                    description: 'When somebody in the house finishes a chore.',
                },
                rewardClaimed: {
                    label: 'Something was chosen',
                    description: 'When somebody spends what they have earned.',
                },
                /**
                 * ⚠ Reworded when settlements gained a kind. "When money actually changed hands in
                 * the kitchen" described only half of them: a debt settled into the sparegris is a
                 * settlement in which nothing changed hands, and this line is what a person reads
                 * when deciding whether to hear about them at all.
                 *
                 * One toggle covers both ways, on purpose. Splitting it would leave a household that
                 * had already turned settlements off hearing about half of them again.
                 */
                rewardSettled: {
                    label: 'A settlement was written down',
                    description:
                        'When a grown-up writes down settling up — coins in a hand, or money put away in the sparegris or the bank.',
                },
                memberJoined: {
                    label: 'Somebody joined the house',
                    description: 'When a new person appears on the picker.',
                },
                memberSteppedBack: {
                    label: 'Somebody stepped back',
                    description: 'When a person leaves the active household surfaces.',
                },
                memberRejoined: {
                    label: 'Somebody came back',
                    description:
                        'When a person returns to the active household surfaces.',
                },
                memberRoleChanged: {
                    label: 'Your role changed',
                    description: 'When the household changes what you are allowed to do.',
                },
                taskAssigned: {
                    label: 'A task was put on your list',
                    description:
                        'When a household task is assigned or reassigned to you.',
                },
                other: {
                    label: 'Everything else',
                    description:
                        'Anything the house learns to say that this screen has not met yet.',
                },
            },
        },

        quietHours: {
            heading: 'When the house is left alone',
            /**
             * Says what the setting does now, which is very little.
             *
             * Under D15 nothing is delivered, so the window governs a log line and nothing a person
             * can feel. The honest sentence is the one that does not promise a quiet phone, because
             * the phone was never going to make a sound.
             */
            hint: 'One window for the whole house, the same for everyone.',
            from: 'Quiet from',
            until: 'Quiet until',
            /** The read-back under the two pickers. */
            window: 'Quiet from {from} until {until}.',
            /** Added when the window runs past midnight, which is the ordinary case. */
            overnight: 'That window runs past midnight.',
            save: 'Save',
            saving: 'Saving…',
            saved: 'Saved.',
            /** Shown instead of the pickers to anybody the command would refuse. */
            readOnly: 'A parent chooses this one.',
            looking: 'Looking…',
            /**
             * Shown when the query came back with no window.
             *
             * `Current` answers with the household default when nobody has chosen, so an absent
             * window means the read did not land — never that the house has no quiet hours.
             */
            unanswered: 'The house has not said when it wants to be left alone.',
            failed: 'That did not go through. Try again in a moment.',
        },
    },
} as const;

export default notifications;
