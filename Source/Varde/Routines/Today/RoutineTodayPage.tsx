import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * The routine somebody is walking through right now.
 *
 * Placeholder, replaced by the Routines module's frontend. Mounted from `HouseShell` at
 * `/house/routines`. `StepRevelation` beside this module decides which step is showing; the screen
 * renders that decision rather than making its own, because how much of a routine is visible at
 * once is exactly the sort of rule that becomes untestable inside a component.
 */
export const RoutineTodayPage = () => (
    <EmptyState icon='clock' title={strings.routines.nav.today} />
);
