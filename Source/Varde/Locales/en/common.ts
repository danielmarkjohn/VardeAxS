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
     * The 1–10 meter on a chore card.
     *
     * ⚠ These words describe **when a chore opens**, never how hard it is, and the keys keep their
     * old names only because renaming them would touch components. "Easy" is an evaluation of the
     * task that becomes an evaluation of the person the moment they find it hard — and on a
     * low-capacity day the easy-peasy chore is exactly the one that did not happen, sitting there
     * with a label describing how easy it was supposed to be. For a spiky profile — fluent reader,
     * cannot start the dishwasher — a household-wide difficulty scale is systematically wrong about
     * somebody in a way they will notice and cannot argue with.
     *
     * The board feeds `unlocksAt` into this meter, so availability is what the number has always
     * actually meant. Difficulty keeps its real job in the model: it decides `unlocksAt`, and the
     * chore form explains that consequence to the parent where the decision is made.
     */
    difficulty: {
        label: 'Opens at',
        /** Accessible name for the meter. `{value}` of `{max}`, then the word for it. */
        meter: 'Opens at level {value} of {max}, {word}',
        easyPeasy: 'Open from the start',
        easy: 'Opens early',
        medium: 'Opens midway',
        hard: 'Opens later',
        bossLevel: 'Opens near the top',
        /**
         * What the number actually does, said to the parent choosing it. `{word}` is the label above.
         *
         * ⚠ Never phrase this as the chore paying less as a member levels up. Nothing in the model
         * does that — `UnlockLadder.RewardFor` takes the kind and the reward, never the level — and
         * the diminishing-returns reading is the one the domain rules explicitly rejected: a child
         * with no harder chores to graduate onto experiences it as months of pay cuts for getting
         * better. A level gates availability and never changes a price.
         */
        help: '{word} — a chore with this number appears on the board once the member reaches that level.',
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
     * Capitalised in both trees, matching `weekdays` above. Bokmål writes month names lower-case in
     * running prose, but these are only ever a heading, and a calendar drawing "Mandag" over
     * "august" is inconsistent in a way a reader notices.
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
