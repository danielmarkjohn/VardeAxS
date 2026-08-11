const chores = {
    /**
     * ⚠ `Plikt` and `Oppdrag` are NOT translated, in either tree.
     *
     * They are the household's own words for the single most consequential distinction in the model
     * — whether money may attach to a chore at all — and the family argues about them by name. There
     * is no English word that carries *plikt* without either softening it ("task") or hardening it
     * ("duty"), and a UI that says "duty" in English and "plikt" in Norwegian would be describing two
     * different rules. So the name stays put in both languages and the `gloss` carries the meaning
     * across; show the gloss wherever the term is introduced.
     */
    kind: {
        plikt: {
            /**
             * ⚠ "does", not "is expected to do", and the change is not to be reverted.
             *
             * "Expected to do" states an obligation, and this is the very first sentence a child
             * reads about the concept. "Something everyone in the house does" states the same
             * social fact — this is how this house works — as a description rather than as a rule
             * aimed at the reader. A description leaves the reader holding a fact and their own
             * agency; an obligation leaves them only the choice between complying and refusing.
             * The Norwegian is where this bites hardest: «skal gjøre» is the obligation modal.
             */
            name: 'Plikt',
            gloss: 'something everyone in the house does — it earns experience, never money',
        },
        oppdrag: {
            name: 'Oppdrag',
            gloss: 'extra work you can choose to take on — it earns experience and pocket money',
        },
    },

    /*
     * ── Authoring a chore ────────────────────────────────────────────────────────────────────────
     *
     * ⚠ The definition form's field labels are NOT here — they live under `parent.chores.form`,
     * with the rest of the parent screens' chrome. These two groups are deliberately separate from
     * that, and the split is by what the words are rather than by which screen shows them: what a
     * minute of work is worth, and what may and may not be changed after the fact, are statements
     * about chores. A label reading "Whose is it?" is a statement about a form.
     */

    define: {
        /**
         * The calculator that turns *"what is emptying the dishwasher worth?"* into a question a
         * person can answer.
         *
         * ⚠ **The minutes are never stored** — not on the command, not on the event, not on the read
         * model. They exist for the length of one form and are then gone, and no word here may ever
         * appear on a child's card. See `defineChoreState.ts` for the whole of why.
         */
        estimate: {
            label: 'Roughly how long does it take?',
            /** Suffix on the stepper. Shorthand, and the same shorthand in both languages. */
            minutesSuffix: 'min',
            /**
             * ⚠ Addressed to the parent about the price, never to anybody about the work.
             *
             * "Roughly" and "a starting point" are both load-bearing. The number is a suggestion
             * sitting in an editable field, and a household's sense of what a job is worth is
             * allowed to disagree with a stopwatch — the dishwasher is five minutes and this house
             * pays ten for it.
             */
            help: 'Only used to suggest a price, and only right now. It is not saved anywhere and nobody else ever sees it.',
            /** The suggestion itself, drawn beside the reward field once there is one. */
            suggestion: 'About {reward} kr',
            /** The control that puts the suggestion into the reward field. */
            useSuggestion: 'Use this',
        },
    },

    /*
     * ── Changing a chore that already exists ─────────────────────────────────────────────────────
     *
     * Authoring used to be one-way: re-pricing a chore meant retiring it and defining a new one,
     * which severs it from every completion recorded against it. `Chores/Amend` is what closed that,
     * and the wording here carries the one thing a parent has to understand about it — an amendment
     * changes what tomorrow's board offers and changes nothing anybody has already earned.
     */
    amend: {
        /** The control on each row of the catalogue. */
        open: 'Change',
        /** Its spoken name, which has to carry the chore or a screen reader hears "change" nine times. */
        openLabel: 'Change {title}',
        title: 'Change a chore',
        /**
         * ⚠ The sentence the whole form rests on, and it is stated as reassurance rather than as a
         * warning. A parent hesitating to fix a price they got wrong is the failure mode; the thing
         * they are afraid of — that Emily's ten kroner from last Tuesday will quietly become
         * something else — is exactly what cannot happen.
         */
        subtitle: 'Changes apply from now on. Nothing anybody has already earned changes.',
        /**
         * Shown where the kind field would be, because the kind is the one term that cannot move.
         *
         * It says what to do instead rather than only refusing. A chore that crosses the
         * plikt/oppdrag boundary is a different chore, so retire-and-redefine is the honest
         * operation — and a parent who is told only "you cannot" will assume it is a missing feature.
         */
        /*
         * ⚠ A colon rather than an article, and it is not a stylistic choice. `{kind}` is one of two
         * untranslated Norwegian nouns, and English wants "a Plikt" but "an Oppdrag" — a sentence
         * built as "stays a {kind}" reads "a Oppdrag" half the time. It did, in a real browser, on
         * the first chore anybody opened. The colon form is correct whichever noun lands in it and
         * in both languages, which is the only shape that survives a placeholder holding a word the
         * sentence cannot inflect for.
         */
        kindIsSettled: 'A chore keeps its kind: {kind}. To change that, retire this one and make a new one.',
        /** The empty-handed case: the row disappeared under the parent while the form was open. */
        missing: 'That chore is no longer here.',
    },

    card: {
        /**
         * The whole card is the tap target, so this is the accessible name for completing it.
         *
         * ⚠ A description, not an instruction. "Mark … as done" is an imperative, and an imperative
         * creates a slot in the conversation that only compliance or refusal fits into. Naming the
         * thing and its state leaves the reader holding a fact and their own agency, which is the
         * combination that actually produces action. The screen reader is also the only channel a
         * blind child has, so it must not be the one surface still issuing orders.
         */
        completeAction: '{title}. Not done yet. {experience} experience, {reward} kroner.',
        /**
         * The same, for a Plikt. A duty carries no money AT ALL — not "0 kroner" — so the spoken
         * name must not mention money either, or the one channel a blind child has would announce
         * a reward the screen deliberately does not show.
         */
        completeActionWithoutReward: '{title}. Not done yet. {experience} experience.',
        /** Suffix on the experience pill. Shorthand, and the same shorthand in both languages. */
        experienceSuffix: 'xp',
        /**
         * The first move, drawn on the card without it being opened.
         *
         * ⚠ The framing word is supplied here rather than typed by a parent, and that is deliberate
         * twice over. It guarantees the cue reads as a cue in both languages, and it stops the field
         * turning into a second title: a parent who types only «åpne luka» still gets «Først: åpne
         * luka», which is a suggestion about where to start rather than another line of the job.
         *
         * It is a fragment and not a sentence on purpose. A person stuck at the start of something
         * is not going to read a sentence.
         */
        firstMove: 'First: {move}',
        /*
         * `outgrown: 'from an earlier level'` stood here, drawn beside the reward on a card whose
         * `outgrown` prop meant "this member has levelled past the chore, so the reward shown is
         * lower than its base price". That is diminishing returns, which
         * `Planning/Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md` abolished:
         * a chore always pays exactly what its definition says, at every level.
         *
         * The string itself had already been rewritten into something D1-compatible and no caller
         * ever passed the prop, so nothing rendered — but the prop's own documentation was still
         * specifying the abolished mechanic in the present tense, one import away from the chore
         * form. Removed rather than re-worded: there is no fact left for it to state.
         */
    },

    /**
     * The child's daily board — the screen the whole product exists for.
     *
     * Every string here is read by somebody who is still sounding words out, so the ceiling is a
     * six-year-old's vocabulary and eight words a sentence. Numbers beat words wherever both would
     * do: `+18 xp` is understood a year before "you earned eighteen experience points" is.
     */
    board: {
        greeting: 'Hi, {name}!',
        /** The divider done chores sink under. Done work is shown, never hidden. */
        doneToday: 'Done today',
        /** Heading over the locked teasers. Never "Locked" — this is a promise, not a refusal. */
        comingSoon: 'Coming soon',
        /** Singular is spelled out rather than templated, so it never reads "1 levels to go". */
        oneLevelToGo: 'One level to go',
        levelsToGo: '{levels} levels to go',
        /**
         * ⚠ A record of the day's state, not a verdict on it. "All done! Well done, Emily!" is
         * praise issued by a machine that has been watching, which is the exact dynamic that turns
         * a record of what happened into a judgement of the person who did it.
         *
         * This reads colder, and that is the trade: the warmth is supposed to come from a parent,
         * in the room, out loud, where it means something. Same division of labour the app already
         * applies to money — it records what is owed and a person hands it over.
         */
        allDone: 'The board is empty for today.',
        earnedToday: 'Today: {experience} xp and {reward} kr',
        /** For a day made only of plikter. No money is mentioned, because none was earned. */
        earnedTodayExperienceOnly: 'Today: {experience} xp',
        nothingToday: 'Nothing is on the board today.',
        nothingTodayHint: 'The board fills up again tomorrow.',
        /**
         * A failed completion. It says what to do next and never what went wrong: the cause is a
         * server, and the child is not the person who can fix it.
         */
        completionFailed: 'That did not work. Try again.',

        /* ── When the board never arrives ─────────────────────────────────────────────────────
         *
         * A separate voice from `common.noAnswer`, which says "Cannot reach the house server." —
         * true, and three words of it are not a seven-year-old's. She does not know what a server
         * is and cannot be told at the moment she needs the sentence.
         *
         * Both halves are load-bearing. The first names what is wrong somewhere that is not her:
         * the board cannot reach the house. The second is the only part she can act on, and it
         * offers two exits rather than one, because "try again" alone on a tablet whose network is
         * gone is a button that will keep not working.
         *
         * ⚠ Never "loading", never "just a moment", never a spinner with a longer wait behind it.
         * The whole point of these two lines is that the app has stopped claiming an answer is
         * coming. See `Chores/Board/BoardPage.tsx` and `queryReachState.ts`.
         */
        noAnswer: {
            title: 'The board cannot reach the house.',
            hint: 'Try again, or ask a grown-up.',
        },

        /** The single gold line under the header after a level-up. Gone again in 1.4 seconds. */
        levelUp: 'Level {level}!',
        /** Label on the money a parent still owes. Never "balance" — it has not moved yet. */
        waiting: 'Waiting',
        openProfile: 'Open my progress',

        /* ── «Ikke i dag» — the decline ───────────────────────────────────────────────────────
         *
         * Three strings, and the wording of all three is the feature. A card that says only
         * "done" is a demand; a card that says "done" and "not today" is an offer, and under a
         * demand-avoidant profile the existence of a refusal that costs nothing is frequently
         * what makes acting possible at all. See `Planning/design/NEURODIVERGENCE.md` §3.8 and
         * `Planning/Decisions/DECIDED-D10-a-decline-is-free.md`.
         */

        /**
         * The control beside every chore still to do.
         *
         * ⚠ Not "Skip", not "Postpone", not "Can't", not "Maybe later", and never a ✗. Every one
         * of those names a shortfall — a gap where something should have been — and names the
         * person who left it. "Not today" names a day and nothing else. It is also the phrasing
         * §3.1 settles on, and the event behind it is `ChoreSetAsideForToday` for the same reason.
         *
         * Two words, no verb, so there is no imperative and no second person: it is a fact about
         * today offered back to the reader, not an instruction and not a confession.
         */
        notToday: 'Not today',
        /**
         * The spoken name of that control, which has to carry the chore with it.
         *
         * A screen reader moving down the board would otherwise announce "not today" four times
         * with nothing to tell them apart. Same shape as `card.completeAction`, and it contains
         * the visible label verbatim so voice control can still reach it by name.
         */
        notTodayAction: '{title}. Not today.',

        /* ── Hearing the card ────────────────────────────────────────────────────────────────
         *
         * `DECIDED-D19` ruled the app may never speak first — no chime, no fanfare, no tick — and
         * that a member may ask to hear one card. The whole of that distinction is who pressed
         * something, so the control's name is a request in the first person, not an offer.
         */

        /**
         * The spoken and hovered name of the speaker control under a card.
         *
         * ⚠ Icon-only on purpose, and this string is the only name it has. Every other control on
         * the board carries its word under the icon; this one cannot, because it is addressed to
         * somebody who is not reading the words — a written label on the button that exists because
         * she cannot read is the joke this feature must not be.
         *
         * First person for the same reason `guidance.open` is: it is the child asking, and a label
         * reading "Read aloud" would be the app offering to help somebody it has decided needs
         * helping. It carries the chore because a board of nine speakers otherwise announces the
         * same three words nine times with nothing to tell them apart — same rule as
         * `notTodayAction`.
         *
         * ⚠ It is NOT what gets spoken. What gets spoken is the card's own accessible name, composed
         * once in `Components/choreUtterance.ts`; a second sentence written for the voice is exactly
         * what D19 refuses.
         */
        readAloud: 'Read {title} to me',
        /**
         * A decline the server refused — a flat network, in practice, since no rule can refuse it.
         *
         * ⚠ It states where the world ended up and asks for nothing. Deliberately NOT
         * `completionFailed`'s "Try again": pressing a child to retry her way out of a
         * chore turns the exit into one more task, which is the whole thing this is here to
         * remove. If it did not work, the card is still there, and that is all there is to say.
         */
        declineFailed: 'That did not work. The card is still there.',

        /* ── How a chore goes — the disclosure under the card ─────────────────────────────────
         *
         * `Chores/Describe` lets a parent write four things down. The first move is drawn on the
         * card itself, because somebody stuck at the start will not open anything to find out
         * where to start; the other three live behind one tap, in the same place on every card,
         * in the same order every time. §3.2: hidden by default, one tap to open, and a card that
         * always showed five lines would have quintupled the density of the board for the sake of
         * the days somebody needed them.
         */
        guidance: {
            /**
             * The control that opens it, drawn under the card and to the left of «Not today».
             *
             * ⚠ First person, like `openProfile`, because it is the child asking rather than the
             * app offering: a label reading "Help" or "Instructions" says something about the
             * reader, and the one thing this must not do is imply she needed helping.
             *
             * Deliberately vague about what is inside, and that is not laziness. A chore may carry
             * any one of the three, so a label naming the steps would be wrong on the chore that
             * only has a reason — and a label that is right on some cards and wrong on others is
             * worse than a plain one, because the whole value of a fixed control is that it means
             * the same thing every time (§3.3).
             */
            open: 'Show me more',
            /**
             * The spoken name of that control. Carries the chore, for the same reason
             * `notTodayAction` does: a screen reader moving down the board would otherwise
             * announce "show me more" four times with nothing to tell them apart.
             */
            openAction: '{title}. Show me more.',
            /**
             * Over the reason, and phrased about the household rather than about the reader.
             *
             * ⚠ "Why we do it", never "why you have to". The first states a fact somebody can
             * agree or disagree with; the second is a demand with a justification stapled to it,
             * and it is the shape `WhyItMatters` must never acquire.
             */
            whyHeading: 'Why we do it',
            /**
             * Over the steps, and the wording is the whole of how they stay optional.
             *
             * ⚠ "One way", not "Steps" and not "How to do it". A numbered list under a chore reads
             * as a procedure to a seven-year-old, and the model has no procedure: there is no tick
             * command, no tick event and nothing that can refuse a completion, so the chore is one
             * tap from done with every line untouched. Saying so in the heading costs three words
             * and no extra line of reading; saying it in a sentence underneath would be the app
             * explaining its own rules to a child.
             */
            stepsHeading: 'One way to do it',
            /**
             * Over the description of the finished state.
             *
             * Two words, no verb, no second person — the same construction as `notToday`. It
             * describes a state of the kitchen, never a standard the person is measured against,
             * and it is only safe to be exact about it because nothing in this app scores quality.
             */
            doneHeading: 'Finished when',
        },
    },

    /*
     * ── Helping with somebody else's board ───────────────────────────────────────────────────────
     *
     * `Chores/Decline` and `Chores/Complete` both admit a parent acting for a child, and the decline
     * validator calls that second caller the point of the feature: it removes the demand without the
     * child having to pick up a tablet to do it. These are the words on that screen.
     *
     * ⚠ **Every string here is about today and about a chore. None of them is about her.** No
     * "how she is doing", no "still to do" with a number in it, no praise and no concern. The screen
     * offers two answers and both take a card off her board, so the copy has nothing to summarise —
     * and a sentence that summarised would be the first thing on it a person could read as a verdict.
     *
     * ⚠ The two visible labels are deliberately the SAME WORDS the child reads on her own card.
     * A household should have one name for one act; a parent saying «Ikke i dag» on her behalf is
     * saying what she would have said, which is what makes it help rather than an override.
     */
    helping: {
        /**
         * The control on every card of `/parent/family`, and the only way in.
         *
         * ⚠ "Help", never "Manage", "Review", "Check" or "Board". The first three name a thing done
         * *to* a person and the fourth names a place to look at one; this is a door to two controls
         * that remove work, and the label has to promise that and not more.
         *
         * ⚠ **The name is in the visible label rather than only in an `aria-label`**, which is a
         * correction made by looking at the screen: the name printed above it truncates to two
         * pixels at a 1280 px viewport, so on the most ordinary display in the house the cards were
         * three identical buttons under three avatars. It also makes the visible and the spoken name
         * the same string, which is what voice control wants.
         */
        open: 'Help {name} today',

        /**
         * The heading of the helping screen.
         *
         * Her board, named as hers. Not "Emily" alone, which would make the page about the person
         * rather than about the day, and not "Emily's chores", which is a list of things she owes.
         */
        title: '{name}’s board today',
        /**
         * The one line under it, and it is the whole instruction.
         *
         * Two verbs, both of them subtractive, in the order the controls are drawn. It says nothing
         * about why a person might be doing this — a low-capacity day needs no account given of it,
         * which is the same reason `Chores/Decline` asks for no reason.
         */
        subtitle: 'Take away what is not happening today, or tick off what is done.',
        /** The back control, which goes to the household screen this was opened from. */
        back: 'Back to the family',

        /** The second answer. «Ikke i dag» is the first, and it is `board.notToday` verbatim. */
        done: 'Done',
        /**
         * The spoken names of the two answers.
         *
         * They carry the chore AND the person, which no other control in the app has to: this is the
         * one screen where the answer is about somebody who is not holding the device, and a screen
         * reader announcing "not today" four times over would give a helper no way to tell whose day
         * she was changing. Each contains its visible label verbatim so voice control still works.
         */
        notTodayAction: '{title}. Not today, for {name}.',
        doneAction: '{title}. Done, for {name}.',

        /** Nothing is left standing. Says what is true and offers no reading of why. */
        nothingStanding: 'Nothing is standing on {name}’s board.',
        /**
         * ⚠ The same sentence the child's own empty board uses, and deliberately so. It is about the
         * board rather than about her, so it is true whether the day was cleared, finished or never
         * had anything on it — and telling those apart is a count of refusals in a friendly voice.
         */
        nothingStandingHint: 'The board fills up again tomorrow.',

        /**
         * A decline the server refused — a flat network, in practice, since no rule can refuse one.
         *
         * States where things ended up and asks for nothing, exactly as `board.declineFailed` does.
         */
        declineFailed: 'That did not work. The card is still there.',
        /** A completion the server refused. Unlike a decline, real rules can and do refuse this. */
        completionFailed: 'That did not work. The chore is still on the board.',

        /** A member id in the URL that nobody in the household has. */
        unknownMember: {
            title: 'Nobody here by that name',
            description: 'Go back to the family screen and pick somebody.',
        },

        /**
         * The footnote, and it is load-bearing in the same way `parent.family.notARanking` is.
         *
         * It states the two properties this screen must keep — today only, and nothing recorded
         * about it — so that the next person to open the file knows a summary line was refused
         * rather than forgotten.
         */
        notAReport: 'Today only. Nothing here is counted, and nothing is kept about how the day went.',
    },

    /*
     * ── The member's own board shape ─────────────────────────────────────────────────────────────
     *
     * The two settings that decide how much of the day is on screen and how much a card says, and
     * the one control on the board that follows from them. They live under `chores` rather than
     * under `household.preferences` because every word here is about the chore board — what it draws
     * and how much of it — and a string is looked for where its feature lives.
     *
     * ⚠ Nothing in this group states a quantity of work. There is no "4 more", no "you have", no
     * count of anything: the board has no backlog to count, because tomorrow's is computed fresh
     * from a weekday mask and nothing carries over. A number here would invent the debt relationship
     * `BoardEntry`'s remarks refuse.
     */
    boardSettings: {
        /**
         * Over the panel, and first person for the same reason `openProfile` is.
         *
         * It is her board and these are her answers about it; a heading reading "Board settings"
         * would make it a configuration screen belonging to the app.
         */
        heading: 'My board',
        /**
         * Under the heading, and the second sentence is the load-bearing one.
         *
         * Everything in this panel is presentation. Saying so plainly is what makes it safe to turn
         * down on a bad day — a member who suspects that showing fewer cards might cost her
         * something will leave it alone on precisely the day she needed it.
         */
        hint: 'These change how the board looks. Nothing here changes what a chore gives you.',

        steps: {
            /**
             * The control's caption, which is also its accessible name.
             *
             * Named for what the member sees — the same words as the disclosure it governs — rather
             * than for the field. "Step visibility" describes the model; "when a card shows me more"
             * describes the tap she is choosing about.
             */
            label: 'When a card shows me more',
            /** Every card opens with the panel already down. */
            always: 'Always open',
            /** The default: hidden until she taps, and shut again by the next visit. */
            onTap: 'When I ask',
            /**
             * The steps stop being sent at all — `Board.cs` drops them server-side.
             *
             * ⚠ "Not at all", not "Off" and not "Hidden". This is the answer for somebody to whom
             * five lines are five demands where there was one, and it should read as a plain
             * "no thank you" rather than as switching a feature off.
             */
            never: 'Not at all',
            /**
             * The sentence under the control, and the last clause is the one that must not be cut.
             *
             * Steps never gate completion — there is no tick command and no tick event — so a member
             * choosing "always open" is not choosing more to get through. Saying it here is the only
             * place the promise is made to the person the steps are shown to.
             */
            description:
                'The steps can be open already, wait until you ask, or stay off. A chore is one tap from done whichever you pick.',
        },

        cap: {
            /** The control's caption, and its accessible name. */
            label: 'How many cards at a time',
            /** One card. The answer for a day when the board itself is the demand. */
            one: '1',
            /** Three. */
            three: '3',
            /** Six — what everybody starts on, and what `BoardCap.Default` stores. */
            six: '6',
            /** However many are due, which is `BoardCap.All`. */
            all: 'All',
            /**
             * The sentence under the control, and it exists to say what the cap does *not* do.
             *
             * ⚠ A cap holds cards back; it never takes work off the day. Somebody choosing "1" has
             * to be able to tell that she has not just thrown five chores away — the app would
             * otherwise be asking her to gamble her afternoon's earnings on what a number means.
             */
            description: 'The rest of the day is still there. One tap shows it.',
        },

        /**
         * The control at the bottom of a capped board.
         *
         * ⚠ **No count, ever.** Not "Show 4 more", not a badge, not a number in the accessible name.
         * The whole of the message is that there is more of today's board; how much more is
         * arithmetic about the person reading it, and this app does not do that. See
         * `.ai/rules/domain.md`, the deliberate absences.
         *
         * "The rest", not "the rest of your chores" — it is the board that continues, not a list of
         * things owed by her.
         */
        showEverything: 'Show the rest',
    },
} as const;

export default chores;
