import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * Who hears about what, and when the house is quiet.
 *
 * Placeholder, replaced by the Notifications module's frontend. On `/parent/settings`: reading the
 * inbox is everybody's, deciding what gets sent to whom is not. `Toggle` in the design system is
 * the control this screen is a column of.
 */
export const NotificationSettingsPage = () => (
    <EmptyState icon='settings' title={strings.notifications.nav.settings} />
);
