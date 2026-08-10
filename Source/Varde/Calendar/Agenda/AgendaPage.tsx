import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * What is happening today — the household shell's landing screen.
 *
 * Placeholder. `HouseholdAgenda` beside this file already folds a week of events, meals, tasks and
 * routines into one answer; the screen that draws it belongs to the Calendar module's frontend and
 * replaces this file whole. It is mounted from `HouseShell` at `/house/today` and at the index, so
 * the route exists and lands somewhere from the first commit rather than 404-ing while five module
 * surfaces are built in parallel.
 */
export const AgendaPage = () => <EmptyState icon='clock' title={strings.calendar.nav.today} />;
