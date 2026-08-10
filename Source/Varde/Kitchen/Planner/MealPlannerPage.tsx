import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * Where the week's meals are planned.
 *
 * Placeholder, replaced by the Kitchen module's frontend. This is the authoring half and it lives
 * on `/parent/kitchen`, while `MealWeekPage` shows the result to the whole house — the split is
 * deliberate, and reading one screen is never gated on being allowed to write the other.
 */
export const MealPlannerPage = () => (
    <EmptyState icon='utensils' title={strings.kitchen.nav.planner} />
);
