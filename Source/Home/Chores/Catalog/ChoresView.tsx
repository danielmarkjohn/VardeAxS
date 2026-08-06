import {
    Button,
    Card,
    CoinAmount,
    EmptyState,
    PageHeader,
    Toolbar,
    cn,
    describeSchedule,
    errorText,
    helperText,
} from 'Components';
import strings, { format } from 'Strings';

import { ChoreKind } from '../ChoreKind';
import type { ChoreDefinition } from './Catalog';
import { countChores, isUnassigned, orderedChores } from './choresPageState';

/** Props for {@link ChoresView}. */
export interface ChoresViewProps {
    /** Every chore the household has ever defined. */
    chores: readonly ChoreDefinition[];
    /** Member names by id, for the "who" column. */
    membersById: ReadonlyMap<string, string>;
    /** The query has not answered yet. */
    isLoading: boolean;
    /** Whether retired chores are in the table. */
    showRetired: boolean;
    /** Flips retired chores in and out. */
    onToggleRetired: () => void;
    /** Opens the definition form. */
    onDefine: () => void;
    /** Takes a chore off the board. */
    onRetire: (choreId: string) => void;
    /** The chore whose retirement is in flight, if any. */
    retiringChoreId?: string;
    /** Server messages from a retirement that came back refused. */
    problems: readonly string[];
}

const headerCell = 'px-4 py-3 text-left text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary whitespace-nowrap';
const bodyCell = 'px-4 py-3 align-middle text-home-body-s text-home-text-primary';

/**
 * The Plikt/Oppdrag chip.
 *
 * The word is the signal and the colour is the reinforcement, never the other way round — remove
 * all colour and the table still says which is which.
 */
const KindChip = ({ kind }: { kind: ChoreKind }) => {
    const isOppdrag = kind === ChoreKind.oppdrag;
    const label = isOppdrag ? strings.chores.kind.oppdrag.name : strings.chores.kind.plikt.name;

    return (
        <span
            className={cn(
                'inline-flex items-center rounded-home-pill px-3 py-1 text-home-caption font-bold',
                isOppdrag
                    ? 'bg-home-coin-soft text-home-coin-ink'
                    : 'bg-home-primary-50 text-home-primary-700'
            )}
        >
            {label}
        </span>
    );
};

/**
 * The chore catalogue.
 *
 * The one surface in HomeApp allowed to look like admin software (UX.md §2.3), and it earns it:
 * this is where a parent scales work to a growing child, so it has to show the whole ladder at
 * once rather than a card per chore.
 *
 * Retired chores are shown, dimmed, below everything still expected. They are here precisely to
 * answer "why did that stop appearing?" — hiding them turns a retirement into an unexplained
 * disappearance, which is the question this screen exists to close.
 */
export const ChoresView = ({
    chores,
    membersById,
    isLoading,
    showRetired,
    onToggleRetired,
    onDefine,
    onRetire,
    retiringChoreId,
    problems,
}: ChoresViewProps) => {
    const c = strings.parent.chores;
    const counts = countChores(chores);
    const rows = orderedChores(chores, showRetired);

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader
                title={c.title}
                subtitle={c.subtitle}
                actions={
                    <Button variant='primary' iconLeft='plus' onClick={onDefine}>
                        {c.define}
                    </Button>
                }
            />

            <Toolbar
                ariaLabel={c.title}
                actions={
                    counts.retired > 0 && (
                        <Button variant='ghost' size='sm' onClick={onToggleRetired}>
                            {showRetired ? c.hideRetired : c.showRetired}
                        </Button>
                    )
                }
            >
                <span className='text-home-body-s text-home-text-secondary'>
                    {format(c.activeCount, { count: counts.active })}
                </span>
                {counts.retired > 0 && (
                    <span className='text-home-body-s text-home-text-tertiary'>
                        {format(c.retiredCount, { count: counts.retired })}
                    </span>
                )}
            </Toolbar>

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <p key={problem} className={errorText}>
                            {problem}
                        </p>
                    ))}
                </div>
            )}

            {isLoading && rows.length === 0 && (
                <EmptyState icon='clock' title={strings.parent.shared.loading} />
            )}

            {!isLoading && chores.length === 0 && (
                <EmptyState
                    icon='list'
                    title={c.empty.title}
                    description={c.empty.description}
                    action={
                        <Button variant='primary' iconLeft='plus' onClick={onDefine}>
                            {c.define}
                        </Button>
                    }
                />
            )}

            {rows.length > 0 && (
                <Card padding='none' className='overflow-hidden'>
                    <div className='overflow-x-auto'>
                        <table className='w-full border-collapse'>
                            <caption className='sr-only'>{c.subtitle}</caption>
                            <thead className='bg-home-subtle'>
                                <tr className='border-b border-home-border-default'>
                                    <th scope='col' className={headerCell}>{c.columns.chore}</th>
                                    <th scope='col' className={headerCell}>{c.columns.kind}</th>
                                    <th scope='col' className={headerCell}>{c.columns.unlocksAt}</th>
                                    <th scope='col' className={headerCell}>{c.columns.pays}</th>
                                    <th scope='col' className={headerCell}>{c.columns.gives}</th>
                                    <th scope='col' className={headerCell}>{c.columns.days}</th>
                                    <th scope='col' className={headerCell}>{c.columns.who}</th>
                                    <th scope='col' className={cn(headerCell, 'text-right')}>
                                        <span className='sr-only'>{c.columns.actions}</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-home-border-subtle'>
                                {rows.map(chore => {
                                    const choreId = chore.id.toString();
                                    const assignedTo = chore.assignedTo?.toString();
                                    const who = isUnassigned(assignedTo)
                                        ? strings.parent.shared.anyone
                                        : (membersById.get(assignedTo ?? '') ??
                                          strings.parent.shared.unknownMember);

                                    return (
                                        <tr
                                            key={choreId}
                                            className={cn(chore.isRetired && 'opacity-55')}
                                        >
                                            <th
                                                scope='row'
                                                className={cn(bodyCell, 'text-left font-semibold')}
                                            >
                                                <span
                                                    className={cn(
                                                        chore.isRetired && 'line-through decoration-2'
                                                    )}
                                                >
                                                    {chore.title}
                                                </span>
                                                {chore.isRetired && (
                                                    <span className='ml-2 rounded-home-pill bg-home-locked-soft px-2 py-0.5 text-home-caption font-bold text-home-locked-ink'>
                                                        {c.retired}
                                                    </span>
                                                )}
                                            </th>
                                            <td className={bodyCell}>
                                                <KindChip kind={chore.kind} />
                                            </td>
                                            <td className={cn(bodyCell, 'home-tnum whitespace-nowrap')}>
                                                <span title={format(strings.parent.shared.unlocksAt, { level: chore.unlocksAt })}>
                                                    {format(strings.parent.shared.levelShort, {
                                                        level: chore.unlocksAt,
                                                    })}
                                                </span>
                                            </td>
                                            <td className={bodyCell}>
                                                {chore.reward > 0 ? (
                                                    <CoinAmount
                                                        amount={chore.reward}
                                                        tone='plain'
                                                        size='sm'
                                                        showIcon={false}
                                                    />
                                                ) : (
                                                    <span className='text-home-text-tertiary'>—</span>
                                                )}
                                            </td>
                                            <td className={cn(bodyCell, 'home-tnum whitespace-nowrap')}>
                                                {chore.experience}{' '}
                                                {strings.parent.shared.experienceSuffix}
                                            </td>
                                            <td className={bodyCell}>
                                                {describeSchedule(chore.schedule)}
                                            </td>
                                            <td className={bodyCell}>{who}</td>
                                            <td className={cn(bodyCell, 'text-right')}>
                                                {!chore.isRetired && (
                                                    <Button
                                                        variant='ghost'
                                                        size='sm'
                                                        iconLeft='trash'
                                                        loading={retiringChoreId === choreId}
                                                        aria-label={format(c.retireLabel, {
                                                            title: chore.title,
                                                        })}
                                                        onClick={() => onRetire(choreId)}
                                                    >
                                                        {c.retire}
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {counts.retired > 0 && showRetired && <p className={helperText}>{c.retiredNote}</p>}
        </div>
    );
};
