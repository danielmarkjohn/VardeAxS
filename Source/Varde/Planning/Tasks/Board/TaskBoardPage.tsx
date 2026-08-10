import { EmptyState } from 'Components';
import strings from 'Strings';

/**
 * The household task board.
 *
 * Placeholder, replaced by the Planning module's frontend. This one is on `/parent/tasks` rather
 * than in the household shell: a household task is work somebody hands out, which is the same
 * register as the chore catalogue next to it. Lists, which the family keeps together, are on
 * `/house/lists`.
 */
export const TaskBoardPage = () => <EmptyState icon='list' title={strings.planning.nav.tasks} />;
