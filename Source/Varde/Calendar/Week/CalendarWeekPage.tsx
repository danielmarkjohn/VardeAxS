import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * The family week, as a grid.
 *
 * Placeholder, replaced by the Calendar module's frontend. Mounted from `HouseShell` at
 * `/house/calendar` rather than anywhere under `/parent`: scheduling is open to `Child`, `Parent`
 * and `Administrator`, so the schedule, reschedule and cancel controls belong on a screen a child
 * can open — see decision D13.
 */
export const CalendarWeekPage = () => (
    <EmptyState icon='calendar' title={strings.calendar.nav.calendar} />
);
