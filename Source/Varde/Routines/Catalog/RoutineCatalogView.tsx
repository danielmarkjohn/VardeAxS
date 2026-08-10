import {
    Avatar,
    Button,
    Card,
    Chip,
    describeSchedule,
    EmptyState,
    errorText,
    helperText,
    PageHeader,
    PlainList,
    Toggle,
} from 'Components';
import strings, { format } from 'Strings';

import { anchorKey } from '../anchorState';
import type { MemberRoutines, RoutinePlan } from './routineCatalogState';
import { isCatalogBare } from './routineCatalogState';

/** Props for {@link RoutineCatalogView}. */
export interface RoutineCatalogViewProps {
    /** The household's routines, grouped by the member they were written for. */
    groups: readonly MemberRoutines[];
    /** Whether routines taken out of the day are being listed. */
    includeRetired: boolean;
    /** The routine whose retirement is in flight. */
    retiring?: string;
    /** The routine whose rehearsal is in flight. */
    rehearsing?: string;
    /** Anything a command came back refused with. */
    problems: readonly string[];
    /** Called when the retired filter is flipped. */
    onIncludeRetired: (include: boolean) => void;
    /** Called to write a new routine. */
    onNew: () => void;
    /** Called to open an existing routine's steps. */
    onEdit: (routine: RoutinePlan) => void;
    /** Called to take a routine out of the day. */
    onRetire: (routine: RoutinePlan) => void;
    /** Called to record that a routine has been walked through out loud. */
    onRehearse: (routine: RoutinePlan) => void;
}

/**
 * The parent's list of routine plans.
 *
 * A different register from the runner: this is an adult surface, allowed to be denser and wordier,
 * and it exists so the child's screen does not have to explain anything. Grouped by member and then
 * by the order the day happens, which is what `routineCatalogState` decided — this file only draws
 * it.
 *
 * `RoutinesFor` deliberately ignores the weekday mask so Saturday's plan can be edited on a Tuesday,
 * and this list follows the same principle: a routine that does not run today is listed exactly like
 * one that does, with a plain chip saying which days it is on. Nothing here dims, greys or scores a
 * plan.
 */
export const RoutineCatalogView = ({
    groups,
    includeRetired,
    retiring,
    rehearsing,
    problems,
    onIncludeRetired,
    onNew,
    onEdit,
    onRetire,
    onRehearse,
}: RoutineCatalogViewProps) => {
    const p = strings.routines.plan;

    /*
     * No `PageShell` here: `AppShell` already draws one around every route under `/parent`, and it
     * is the one that decides the variant — a wall tablet opening a parent screen gets the phone
     * layout rather than the kiosk one, because the kiosk shell does not scroll and this is a list.
     */
    return (
        <>
            <PageHeader
                title={p.title}
                subtitle={p.subtitle}
                actions={
                    <Button variant='primary' iconLeft='plus' onClick={onNew}>
                        {p.newRoutine}
                    </Button>
                }
            />

            <Toggle
                checked={includeRetired}
                onChange={onIncludeRetired}
                label={p.showRetired}
            />

            {problems.length > 0 && (
                <PlainList className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <li key={problem} className={errorText}>
                            {problem}
                        </li>
                    ))}
                </PlainList>
            )}

            {isCatalogBare(groups) ? (
                <EmptyState
                    icon='repeat'
                    title={p.empty}
                    description={p.emptyDescription}
                    size='lg'
                    action={
                        <Button variant='primary' iconLeft='plus' onClick={onNew}>
                            {p.newRoutine}
                        </Button>
                    }
                />
            ) : (
                <div className='flex flex-col gap-7'>
                    {groups.map(group => (
                        <section key={group.memberId} className='flex flex-col gap-3'>
                            <div className='flex items-center gap-3'>
                                <Avatar
                                    name={group.name ?? p.unknownMember}
                                    avatar={group.avatar}
                                    seed={group.memberId}
                                    size='sm'
                                />
                                <h2 className='text-home-title-s font-bold text-home-text-primary'>
                                    {group.name ?? p.unknownMember}
                                </h2>
                            </div>

                            {group.routines.length === 0 ? (
                                <p className={helperText}>{p.empty}</p>
                            ) : (
                                group.routines.map(routine => (
                                    <RoutinePlanCard
                                        key={routine.id}
                                        routine={routine}
                                        retiring={retiring === routine.id}
                                        rehearsing={rehearsing === routine.id}
                                        onEdit={onEdit}
                                        onRetire={onRetire}
                                        onRehearse={onRehearse}
                                    />
                                ))
                            )}
                        </section>
                    ))}
                </div>
            )}
        </>
    );
};

/** Props for {@link RoutinePlanCard}. */
interface RoutinePlanCardProps {
    /** The routine to draw. */
    routine: RoutinePlan;
    /** Its retirement is in flight. */
    retiring: boolean;
    /** Its rehearsal is in flight. */
    rehearsing: boolean;
    /** Called to open its steps. */
    onEdit: (routine: RoutinePlan) => void;
    /** Called to take it out of the day. */
    onRetire: (routine: RoutinePlan) => void;
    /** Called to record that it has been walked through. */
    onRehearse: (routine: RoutinePlan) => void;
}

/** One routine in the catalogue: what it is called, when it runs, and how long it is. */
const RoutinePlanCard = ({
    routine,
    retiring,
    rehearsing,
    onEdit,
    onRetire,
    onRehearse,
}: RoutinePlanCardProps) => {
    const p = strings.routines.plan;
    const r = strings.routines.rehearsal;
    const key = anchorKey(routine.anchor);

    return (
        <Card padding='md' className='flex flex-col gap-3'>
            <div className='flex flex-wrap items-center gap-2'>
                <h3 className='text-home-body-l font-bold text-home-text-primary'>
                    {routine.title}
                </h3>
                {key && (
                    <Chip tone='neutral' icon='anchor'>
                        {strings.routines.anchor[key].name}
                    </Chip>
                )}
                <Chip tone='neutral' icon='calendar'>
                    {describeSchedule(routine.days)}
                </Chip>
                {routine.runsToday && (
                    <Chip tone='primary' icon='sun'>
                        {p.inToday}
                    </Chip>
                )}
                {routine.isRetired && (
                    <Chip tone='locked' icon='moon'>
                        {p.retired}
                    </Chip>
                )}
            </div>

            <p className={helperText}>
                {routine.steps.length === 1
                    ? p.oneStep
                    : format(p.stepCount, { count: routine.steps.length })}
            </p>

            {/*
             * The gloss is shown here rather than on the runner: this is where the anchor is being
             * chosen, so this is where the term is introduced and where saying what it means costs
             * nothing. On a child standing at the tablet it would only be more to read.
             */}
            {key && <p className={helperText}>{strings.routines.anchor[key].gloss}</p>}

            <div className='flex flex-wrap items-center gap-2'>
                <Button variant='secondary' iconLeft='pencil' onClick={() => onEdit(routine)}>
                    {p.edit}
                </Button>

                {/*
                 * Rehearsal is a threshold, never a counter, and is never asked for again once it is
                 * true — so a routine that has been walked through simply says so and offers
                 * nothing. An unrehearsed one is not flagged as broken; it is a plan that has not yet
                 * had the one thing done to it that makes plans work.
                 */}
                {routine.hasBeenRehearsed ? (
                    <Chip tone='done' icon='check'>
                        {r.done}
                    </Chip>
                ) : (
                    routine.steps.length > 0 && (
                        <Button
                            variant='ghost'
                            iconLeft='sparkle'
                            loading={rehearsing}
                            onClick={() => onRehearse(routine)}
                        >
                            {r.action}
                        </Button>
                    )
                )}

                {!routine.isRetired && (
                    <Button
                        variant='ghost'
                        iconLeft='moon'
                        loading={retiring}
                        onClick={() => onRetire(routine)}
                    >
                        {p.retire}
                    </Button>
                )}
            </div>

            {!routine.hasBeenRehearsed && routine.steps.length > 0 && (
                <p className={helperText}>{r.why}</p>
            )}
        </Card>
    );
};
