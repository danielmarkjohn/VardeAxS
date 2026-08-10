import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * One event, opened from the week.
 *
 * Placeholder, replaced by the Calendar module's frontend. Mounted from `HouseShell` at
 * `/house/calendar/:eventId`, so the event id arrives through `useParams` rather than through a
 * prop — the row that opened it and the browser's back button then behave the same way.
 */
export const EventDetailPage = () => (
    <EmptyState icon='calendar' title={strings.calendar.nav.event} />
);
