/*
 * Lists and household tasks.
 *
 * The two halves sit in different shells and the labels say so. A shopping list is something the
 * family keeps together on `/house/lists`; a household task is work a parent hands out, so its
 * board is on `/parent/tasks`.
 *
 * Only the navigation labels exist so far; the screens themselves fill this in.
 */
const planning = {
    nav: {
        /** The `/house/lists` pill — every list the household is keeping. */
        lists: 'Lists',
        /** One list, opened from the pill above. */
        list: 'List',
        /** The `/parent/tasks` pill — the household task board. */
        tasks: 'Tasks',
    },
} as const;

export default planning;
