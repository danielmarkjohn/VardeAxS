import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * What the household is eating this week.
 *
 * Placeholder, replaced by the Kitchen module's frontend. Mounted from `HouseShell` at
 * `/house/meals`, because the question it answers — what is for dinner — is asked by whoever is
 * standing at the tablet, and an answer only a parent can reach is not an answer.
 */
export const MealWeekPage = () => <EmptyState icon='utensils' title={strings.kitchen.nav.meals} />;
