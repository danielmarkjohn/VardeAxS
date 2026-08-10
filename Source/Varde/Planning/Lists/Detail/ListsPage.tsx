import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * Every list the household is keeping.
 *
 * Placeholder, replaced by the Planning module's frontend. Mounted from `HouseShell` at
 * `/house/lists`. It sits in the `Detail` slice folder beside `ListDetailPage` because both read
 * `HouseholdList` — the overview is that read model listed, not a second query.
 */
export const ListsPage = () => <EmptyState icon='basket' title={strings.planning.nav.lists} />;
