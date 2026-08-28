/*
 * Lists and household tasks.
 *
 * The two halves sit in different shells and the labels say so. A shopping list is something the
 * family keeps together on `/house/lists`; a household task is work a parent hands out, so its
 * board is on `/parent/tasks`.
 *
 * ⚠ Nothing in this module is a count of who did what. `ItemTicked` carries only the line id and
 * `TaskCompleted` carries nothing at all, so there is no "ticked by", no avatar on a finished line
 * and no per-member total to write a key for. A measurement of housework between cohabiting adults
 * gets used in an argument — see `HOUSEHOLD.md` §4.
 */
const planning = {
    nav: {
        /** The `/house/lists` pill — every list the household is keeping. */
        lists: 'Lists',
        /** One list, opened from the pill above. */
        list: 'List',
        /**
         * The task-board pill, drawn in both shells.
         *
         * It said *"the `/parent/tasks` pill"* and that was the whole defect in one line: `Add`,
         * `Complete` and `Reopen` are open to a child by their own remarks, and the parent shell was
         * the only place any of them could be tapped. There is a `/house/tasks` pill now; the parent
         * one stays, because handing work out is a different act from writing down that the bike is
         * broken.
         */
        tasks: 'Tasks',
    },

    lists: {
        title: 'Lists',
        /** While `ActiveLists` is out. */
        loading: 'Fetching the lists…',
        /** ⚠ Indicative, never imperative. It reports the state; it does not ask for anything. */
        empty: 'No lists right now.',
        emptyHelp: 'Start one when the household needs to remember something together.',
        /** Opens the sheet that starts a list. */
        newList: 'A new list',
        /** The sheet's own heading. */
        newListTitle: 'A new list',
        /** Label on the list-name field. */
        listTitle: 'What is it for',
        /** A concrete example rather than an instruction — the household writes plain nouns. */
        listTitlePlaceholder: 'Groceries',
        /** Label on the kind picker. */
        kindLabel: 'What kind',
        /** Confirms the sheet. */
        start: 'Start the list',
        /** Said only when the server refused with nothing to say. */
        startFailed: 'The list could not be started.',
        /** How much of a list is still outstanding. `{count}` is two or more. */
        outstanding: '{count} left',
        /** The one-item form, because "1 left" reads like a typo in both languages. */
        oneOutstanding: 'One left',
        /** ⚠ A statement about the list, not praise for the person. Nothing here is scored. */
        allTicked: 'Everything is ticked',
        /** A list that has been started and has nothing on it yet. */
        nothingOnIt: 'Nothing on it yet',
        /** Accessible name for the card that opens a list. */
        open: 'Open {title}',

        /**
         * The kinds a list can be.
         *
         * `ListKind` picks an icon and nothing else — nothing in the model branches on it and
         * nothing ever will. It exists so "Rema" and "Byggern" do not read as the same errand at
         * arm's length in a car park.
         */
        kind: {
            none: 'A list',
            groceries: 'Groceries',
            shopping: 'Shopping',
            hardware: 'Hardware',
            packing: 'Packing',
            toFix: 'To fix',
            other: 'Other',
        },
    },

    list: {
        /** While `ListById` is out. */
        loading: 'Fetching the list…',
        notFound: 'That list is not here.',
        notFoundHelp: 'It may have been put away.',
        /** Accessible name for the back control on the detail screen. */
        backToLists: 'All the lists',
        /** Heading over the lines still to get. */
        outstandingHeading: 'Still to get',
        /**
         * The divider ticked lines sink under.
         *
         * ⚠ They sink; they are never removed. An item that disappears when you act on it makes the
         * surface unstable, and a stable surface is worth more here than screen space.
         */
        ticked: 'In the trolley',
        empty: 'Nothing on this list yet.',
        emptyHelp: 'Write the first line below.',
        /** Heading over the composer at the foot of the list. */
        addItem: 'Another line',
        itemTitle: 'What to get',
        itemTitlePlaceholder: 'Melk',
        /** ⚠ Free text, never a stepper. A household writes "2 l", "3 stk", "ei pakke". */
        quantity: 'How much',
        /** Said under the field, because a text box where a stepper is expected looks like a bug. */
        quantityHint: 'However you say it — 2 l, 3 stk, ei pakke.',
        quantityPlaceholder: '2 l',
        note: 'Anything else',
        /** Confirms the composer. */
        add: 'Put it on',
        /** Accessible name on each line's remove control. */
        remove: 'Take {title} off the list',
        /** Parent-only. Only ever sweeps the ticked lines; the rest stay where they are. */
        clearTicked: 'Clear what is ticked',
        /** Parent-only. */
        archive: 'Put the list away',
        archived: 'This list has been put away.',
        /** Said only when the server refused with nothing to say. */
        addFailed: 'The line could not be added.',
        tickFailed: 'That line could not be changed.',
        removeFailed: 'The line could not be taken off.',
        clearFailed: 'The list could not be cleared.',
        archiveFailed: 'The list could not be put away.',
    },

    tasks: {
        title: 'Tasks',
        subtitle: 'What the household still has to deal with',
        /** While a board query is out. */
        loading: 'Fetching the board…',
        /** ⚠ Celebrate-tone, not a grey "no items". An empty board is the household on top of it. */
        empty: 'Nothing is waiting.',
        emptyHelp: 'Write something down when it turns up.',

        /** Which board is being shown. Both queries return the same shape; only the set differs. */
        scope: {
            /** Accessible name for the toggle. */
            label: 'Which tasks to show',
            /** `ForMember` — what this person took on, plus the ones nobody has. */
            mine: 'What concerns me',
            /** `ForHousehold` — everything still open, whoever has it. */
            household: 'The whole house',
        },

        /**
         * The bands the board reads in, top to bottom.
         *
         * ⚠ A band heading is a heading and nothing more. No count in red, no badge, no "3 overdue"
         * said at a person who is already aware — the tone and the icon carry it, and both are
         * redundant channels so neither is doing the work alone.
         */
        band: {
            overdue: 'Was wanted by',
            dueToday: 'Today',
            mine: 'Mine',
            unassigned: 'Nobody has taken these',
            elsewhere: 'Somebody else has these',
        },

        /** Opens the sheet that writes a task down. */
        newTask: 'Write something down',
        /** The sheet's own heading. */
        newTaskTitle: 'Write something down',
        /** ⚠ The only required field. Owner and date must never block writing something down. */
        taskTitle: 'What needs doing',
        taskTitlePlaceholder: 'Ring rørleggeren',
        note: 'Anything worth knowing',
        owner: 'Who',
        /** The owner picker's empty choice, and what an unassigned task is called on a card. */
        nobody: 'Nobody yet',
        due: 'Wanted by',
        /** Shown on a task carrying no date. A task with no date is never overdue. */
        noDate: 'No date',
        /** The date on a card. `{day}` is already formatted for the reader's language. */
        wantedBy: 'Wanted by {day}',
        /** Confirms the sheet. */
        save: 'Write it down',

        done: 'Done',
        take: 'I’ll take it',
        release: 'Let someone else take it',
        /** ⚠ Not "give up" and not "cancel". A blessed way to say it stopped mattering. */
        drop: 'No longer needed',
        /** Reverses both `Complete` and `Drop`. */
        reopen: 'Put it back',
        reassign: 'Hand it to someone',

        /**
         * Moving a task's day, and the way off an overdue band that is not a lie.
         *
         * ⚠ **Everybody gets this control, not only a parent.** `Drop` is parent-only, so before
         * `Tasks/Reschedule` existed a child who wrote something down and did not get to it had no
         * exit at all — the row simply went red and stayed red. The words avoid "postpone" and
         * "delay" in both languages for the same reason the module carries no count of moves: a
         * household saying when it now expects to get to something is not confessing to anything.
         */
        move: 'Another day',
        /** The sheet's own heading. */
        moveTitle: 'When is it wanted',
        /** Label on the date box. Deliberately the same words as `due` on the add sheet. */
        moveDay: 'Wanted by',
        /**
         * The line under the box, drawn only while the box is empty.
         *
         * States what saving will do rather than warning about it. Most of what a household writes
         * down genuinely has no day, and a screen that treats losing a date as a mistake is a screen
         * that turns every note into a deadline eventually.
         */
        moveClears: 'Saving now leaves it with no day at all, so it can never be late.',
        /** Under the save control while nothing has changed, so a disabled button is not silent. */
        moveUnchanged: 'That is the day it already has.',
        /** Confirms the sheet. */
        moveSave: 'Move it',
        /** Heading of the reassign sheet. */
        reassignTitle: 'Hand it to someone',
        reassignTo: 'Who should have it',
        /** `Reassign` with an empty owner. Handing something to nobody is a destination. */
        handBack: 'Whoever gets to it',
        /** Accessible name for the row of controls under one task. */
        actions: 'What to do with {title}',

        /** Said only when the server refused with nothing to say. */
        addFailed: 'That could not be written down.',
        completeFailed: 'That could not be marked done.',
        takeFailed: 'You could not take that task.',
        releaseFailed: 'That task could not be left for someone else.',
        dropFailed: 'That could not be set aside.',
        reopenFailed: 'That could not be put back.',
        reassignFailed: 'That could not be handed on.',
        moveFailed: 'That could not be moved.',
    },
} as const;

export default planning;
