import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * Where routines and their steps are written.
 *
 * Placeholder, replaced by the Routines module's frontend. The authoring half, on
 * `/parent/routineplans`; walking a routine happens on `/house/routines`, which anybody in the
 * house can open.
 */
export const RoutineCatalogPage = () => (
    <EmptyState icon='repeat' title={strings.routines.nav.catalog} />
);
