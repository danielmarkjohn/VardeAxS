/*
 * What the household has been told, and what it wants to hear about.
 *
 * The inbox is on `/house/inbox` because being told what happened is not administration — a child
 * hearing that her chore was paid out is the notification working. Choosing what gets sent is,
 * so the preferences screen sits on `/parent/settings`.
 *
 * The unread badge on the Inbox pill is NOT here: it is shell chrome, drawn by `HouseShell`, and
 * its accessible name lives with the rest of that shell's strings in `app.house.nav`.
 *
 * Only the navigation labels exist so far; the screens themselves fill this in.
 */
const notifications = {
    nav: {
        /** The `/house/inbox` pill. */
        inbox: 'Inbox',
        /** The `/parent/settings` pill — who hears about what, and when the house is quiet. */
        settings: 'Notifications',
    },
} as const;

export default notifications;
