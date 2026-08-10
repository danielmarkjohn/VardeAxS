import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * One list, with its items.
 *
 * Placeholder, replaced by the Planning module's frontend. Mounted from `HouseShell` at
 * `/house/lists/:listId`, so the list id arrives through `useParams`. `TickRow` in the design
 * system is the row this screen is built from, including the part where a ticked item stays on the
 * list struck through rather than vanishing.
 */
export const ListDetailPage = () => <EmptyState icon='basket' title={strings.planning.nav.list} />;
