import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * What one member has been told and not yet dealt with.
 *
 * Placeholder, replaced by the Notifications module's frontend. Mounted from `HouseShell` at
 * `/house/inbox`, because being told what happened is not administration — a child hearing that
 * her chore was settled is the notification working.
 *
 * The unread badge on the Inbox pill is **not** this screen's: `HouseShell` draws it from
 * `CountForMember` beside this file, so the count is right whichever screen is open.
 */
export const InboxPage = () => <EmptyState icon='inbox' title={strings.notifications.nav.inbox} />;
