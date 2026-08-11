const common = {
    back: 'Back',
    close: 'Close',
    checking: 'Checking…',
    tryAgain: 'Try again',

    /**
     * The confirm word on a form that writes something down.
     *
     * Here rather than under `parent.shared`, where it started. The routine editor is a Routines
     * screen and was reaching into the parent tree for it, which is how a word ends up being
     * retranslated in the module that needed it second. Nothing about "Save" belongs to the parent
     * surfaces; `cancel` and `close` are already common for the same reason.
     */
    save: 'Save',

    /**
     * The currency suffix on every amount of pocket money.
     *
     * Identical in both languages, and here anyway: the alternative is a literal `kr` inlined in a
     * component, which is exactly the habit the next person copies when they reach for "kroner".
     */
    kroner: 'kr',

    /**
     * What a form says when it has opened on something somebody had already started.
     *
     * Declarative, per `NEURODIVERGENCE.md` §3.1: it states a fact and stops. Not "You have an
     * unsaved draft", which turns a convenience into the reader's outstanding obligation, and not a
     * question, which puts a decision in front of somebody who came here to do something else.
     *
     * ⚠ "Nothing has been sent" is the load-bearing half and must survive translation. The fear a
     * half-filled form provokes on a shared tablet is not that the words were lost — it is that they
     * went somewhere.
     */
    draft: {
        restored: 'This is where you got to. Nothing has been sent.',
        startOver: 'Start over',
    },

    /**
     * What a screen says when a query has stopped answering.
     *
     * ⚠ **This is about the wire and never about a rule.** A server that refused something says so
     * itself, already localized, and that sentence is shown verbatim through `commandProblems`. This
     * group is for the case where the server said *nothing* — see `queryReachState.ts` for why the
     * app cannot tell that apart from success without a clock.
     *
     * `line` is deliberately the same sentence as `identity.signIn.unavailable`, word for word. That
     * screen has been the only place in the app that could name this condition, and a household that
     * has read it once on the sign-in screen should meet the same words everywhere else rather than
     * a second phrasing of the same fact. The two want to become one key the next time somebody owns
     * both files.
     *
     * Declarative, like `draft` above: it states where the world is and stops. Not "Something went
     * wrong", which is both vaguer and an accusation of the app, and not a question.
     */
    noAnswer: {
        line: 'Cannot reach the house server.',
        /**
         * Added under `line` where a screen is already showing data.
         *
         * The important half: the numbers on screen are real, they were true, and they are no longer
         * being kept up to date. A screen that looks current and is not is the failure this whole
         * notice exists to make visible.
         */
        stale: 'What is on this screen may be out of date.',

        /**
         * The same fact, in the register a seven-year-old reads.
         *
         * ⚠ **`line` above is unusable on a child's screen and the reason is one word.** It says
         * "server", which she does not know and cannot be told at the moment she needs the sentence.
         * `chores.board.noAnswer` worked that out first and wrote the argument down; these are its
         * words, generalized off the board so every child surface can say them — `/`, `/progress`,
         * `/rewards` and all of `/house/*` are hers, and a household that met this sentence on the
         * board must meet the same one on the routines.
         *
         * `hint` is `chores.board.noAnswer.hint` word for word, deliberately. The two want to become
         * one key the next time somebody owns both files — the same note `line` carries about
         * `identity.signIn.unavailable`, and for the same reason.
         *
         * Both halves are load-bearing. The first names what is wrong somewhere that is not her; the
         * second is the only part she can act on, and it offers two exits rather than one, because
         * "try again" alone on a tablet whose network is gone is an instruction that does nothing.
         *
         * ⚠ Never "loading", never "one moment". The whole point is that the app has stopped
         * claiming an answer is coming.
         */
        child: {
            line: 'Cannot reach the house.',
            hint: 'Try again, or ask a grown-up.',
        },
    },

    language: {
        label: 'Language',
        /**
         * The language names are endonyms — each written in its own language, in BOTH trees. A
         * toggle offering "Norwegian" to somebody who only reads Norwegian helps nobody.
         */
        en: 'English',
        no: 'Norsk',
    },

    /**
     * The unlock meter on a chore card — when the chore opens.
     *
     * ⚠ These words say **when a chore opens**, never how hard it is. The group and its keys were
     * called `difficulty`, `easyPeasy`, `easy`, `medium`, `hard` and `bossLevel` until the names
     * caught up with the values: the words had already been rewritten to unlock language, and the
     * stale keys were the last thing telling the next reader that a difficulty scale exists here.
     * It does not — see
     * `Planning/Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md`.
     *
     * "Easy" is an evaluation of the task that becomes an evaluation of the person the moment they
     * find it hard — and on a low-capacity day the easy-peasy chore is exactly the one that did not
     * happen, sitting there with a label describing how easy it was supposed to be. For a spiky
     * profile — fluent reader, cannot start the dishwasher — a household-wide difficulty scale is
     * systematically wrong about somebody in a way they will notice and cannot argue with.
     */
    unlock: {
        /**
         * Accessible name for the meter: the real level, then the word for it.
         *
         * ⚠ No "of {max}". The meter's bars saturate at a drawing ceiling, but the level does not —
         * a parent may author a chore anywhere up to `Levelling.MaxLevel`, and "level 25 of 10" is
         * both nonsense and false. "Level 3 of 10" is also difficulty phrasing: it reads as
         * three-tenths hard, which is the sentence this whole group exists to stop saying.
         */
        meter: 'Opens at level {level}, {word}',
        fromTheStart: 'Open from the start',
        early: 'Opens early',
        midway: 'Opens midway',
        later: 'Opens later',
        nearTheTop: 'Opens near the top',
    },

    weekdays: {
        groupLabel: 'Days this chore is on the board',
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

    /**
     * The two day names every calendar, agenda and routine screen needs, and nothing else.
     *
     * They sit beside `weekdays` rather than inside it because they are not days of the week: they
     * are what a heading says *instead of* a day name when the date happens to be near. "Yesterday"
     * is deliberately absent — nothing in this app looks backwards at a day that is over.
     */
    today: 'Today',
    tomorrow: 'Tomorrow',

    /** What an entry with no clock time on it is called. */
    allDay: 'All day',

    /**
     * The months, keyed by name.
     *
     * ⚠ Named keys and not a twelve-element array, and the reason is not style. `strings` is a
     * Proxy that wraps every non-string node in another Proxy over `{}` (see `Strings.ts`), so an
     * array would arrive at the caller with no `length` and no `map` — it would type-check, render
     * nothing, and look like a data problem. A caller with a month *number* in hand indexes this
     * through its own key list, the way `WeekdayToggle` already does for the days.
     *
     * ⚠ **Capitalised here and lower-case in `no/`, and this paragraph used to insist on both trees
     * matching.** The argument it made was: "Bokmål writes month names lower-case in running prose,
     * but these are only ever a heading". The second clause is false. The only caller is `monthText`,
     * which feeds `calendar.day.heading` — `'{weekday}. {day}. {month}'` — so the month is always
     * *inside* a string and never starts one. A Norwegian household read "ons. 12. August" for
     * months.
     *
     * The consistency it worried about was real and pointed the other way: the abbreviated weekday
     * immediately before it is lower-case, so the heading was already mixing two rules in one line.
     * And `Locales/dates.ts` writes the same day through `Intl.DateTimeFormat('nb-NO', …)`, which
     * yields "ons. 12. aug." — so Kitchen, Rewards, Planning and Notifications have been getting it
     * right all along while Calendar alone got it wrong. Two mechanisms, one app, two answers.
     *
     * The durable lesson is not about capitals. **A claim about where a string appears is a claim
     * about its call sites, and it decays the moment one is added** — this one was written when the
     * months may well have been headings, and the heading template arrived later. Check the callers
     * before writing a sentence like that one, and before believing it.
     */
    months: {
        january: 'January',
        february: 'February',
        march: 'March',
        april: 'April',
        may: 'May',
        june: 'June',
        july: 'July',
        august: 'August',
        september: 'September',
        october: 'October',
        november: 'November',
        december: 'December',
    },

    /**
     * One whole hour, as it is written down the gutter of a day or week grid.
     *
     * `{hour}` arrives already zero-padded — the padding is arithmetic, not language. A template
     * rather than twenty-four entries because twenty-four identical strings in both trees carry no
     * translation, while this one key can become `'{hour} pm'` in a tree that wants it without
     * every caller learning a second rule.
     */
    hourLabel: '{hour}:00',

    /**
     * A clock time. Both parts arrive already zero-padded.
     *
     * Separate from {@link hourLabel} because the separator is the language's, not the caller's:
     * a tree that writes half past seven as `7.30` changes it here and nowhere else.
     */
    timeLabel: '{hour}:{minute}',
} as const;

export default common;
