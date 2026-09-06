import { Guid } from '@cratis/fundamentals';
import { useCallback, useRef, useState } from 'react';

import {
    Button,
    Card,
    Chip,
    EmptyState,
    NoAnswerNotice,
    PlainList,
    cn,
    errorText,
    helperText,
} from 'Components';
import { formatDay } from 'Locales/dates';
import { useLocale } from 'Locales/useLocale';
import strings, { format } from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { useQueryReach } from '../../../useQueryReach';
import { DeclarePeriodSheet } from '../Declare/DeclarePeriodSheet';
import { Withdraw } from '../Withdraw/Withdraw';
import { Current } from './Register';
import { periodKindKey, periodRows } from './periodsPanelState';

/** Today, as the browser sees it. The register is read against the household's calendar, not a clock. */
const browserToday = () => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
};

/**
 * Holidays and time away, on the household screen beside the members table.
 *
 * ── Who, and where ───────────────────────────────────────────────────────────────────────────────
 *
 * A parent or an administrator. A period is a household announcement and announcing one is an adult
 * act — the child never declares one and never dismisses one; she sees the banner. Both `Declare`
 * and `Withdraw` carry `[Roles(Parent, Administrator)]` on the server, and `/parent/household` is
 * gated by `AppShell` on top of that. The gate is the courtesy; the command is the boundary.
 *
 * ── Why this owns its own query rather than taking props ─────────────────────────────────────────
 *
 * The whole feature is four files in one folder, and threading a query, a command and a dialog
 * through `HouseholdPage` and `HouseholdView` would put periods into two files that otherwise have
 * nothing to do with them. `HouseholdView` renders one element and knows nothing else.
 *
 * ── What is deliberately not here ────────────────────────────────────────────────────────────────
 *
 * No count of periods, no total of days away, and no history of withdrawn ones. All three are
 * trivially derivable and all three are numbers about a household's own choices, which is the shape
 * `domain.md` keeps out. A period that has ended simply leaves the table — it is still on the
 * register, because the fold that builds it cannot reach for a clock, but nobody needs to see it.
 */
export const PeriodsPanel = () => {
    const p = strings.household.periods;
    const { locale } = useLocale();
    const [register, refresh] = Current.use();
    const [withdraw] = Withdraw.use();

    const [declaring, setDeclaring] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);
    const [busyId, setBusyId] = useState<string | undefined>(undefined);
    const [attempt, setAttempt] = useState(0);
    const [isRetrying, setIsRetrying] = useState(false);
    const lastPeriods = useRef(register.data?.periods);

    if (register.isReady && register.isSuccess) {
        lastPeriods.current = register.data?.periods;
    }

    const periods = register.isSuccess ? register.data?.periods : lastPeriods.current;
    const rows = periodRows(periods, browserToday());
    const reach = useQueryReach(register.isPerforming || isRetrying, undefined, attempt);
    const failed = !isRetrying && register.isReady && !register.isSuccess;
    const unreachable = failed || reach === 'unreachable';
    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        setIsRetrying(true);
        void refresh().finally(() => setIsRetrying(false));
    }, [refresh]);

    const takeBack = async (id: string) => {
        setProblems([]);
        setBusyId(id);

        withdraw.period = Guid.parse(id);
        const result = await withdraw.execute();

        setBusyId(undefined);

        if (!result.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map((rejection) => rejection.message),
                    result.exceptionMessages,
                    p.withdrawFailed,
                ),
            );
            return;
        }

        // A snapshot query, so the row does not leave by itself. `Current` is the register as it
        // stands rather than an observable, and the reducer has already taken the entry off it.
        await refresh();
    };

    return (
        <Card className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-start justify-between gap-3'>
                <div className='flex flex-col gap-1'>
                    <h2 className='text-home-title-s font-bold text-home-text-primary'>
                        {p.title}
                    </h2>
                    <p className={helperText}>{p.subtitle}</p>
                </div>

                <Button
                    variant='secondary'
                    iconLeft='plus'
                    onClick={() => setDeclaring(true)}
                >
                    {p.declare}
                </Button>
            </div>

            {problems.length > 0 && (
                <PlainList ariaLabel={p.title} className={errorText}>
                    {problems.map((problem) => (
                        <li key={problem}>{problem}</li>
                    ))}
                </PlainList>
            )}

            {unreachable && (
                <NoAnswerNotice stale={rows.length > 0} onTryAgain={onTryAgain} />
            )}

            {reach === 'waiting' && rows.length === 0 && (
                <EmptyState icon='clock' title={p.loading} size='sm' />
            )}

            {!unreachable && reach === 'answered' && rows.length === 0 && (
                <EmptyState
                    icon='calendar'
                    title={p.empty.title}
                    description={p.empty.description}
                    size='sm'
                />
            )}

            {rows.length > 0 && (
                <PlainList ariaLabel={p.title} className='flex flex-col gap-2'>
                    {rows.map((row) => (
                        <li
                            key={row.id}
                            className={cn(
                                'flex flex-wrap items-center justify-between gap-3',
                                'rounded-home-lg bg-home-subtle px-4 py-3',
                            )}
                        >
                            <span className='flex min-w-0 flex-col gap-1'>
                                <span className='flex flex-wrap items-center gap-2'>
                                    {/*
                                     * The household's own word, verbatim and untranslated. «Påske»,
                                     * «Hytta» — it is what is written on the actual board, and the
                                     * same word the banner says back to a child.
                                     */}
                                    <span className='font-semibold text-home-text-primary'>
                                        {row.name}
                                    </span>
                                    <Chip
                                        tone={
                                            row.standing === 'now' ? 'primary' : 'neutral'
                                        }
                                    >
                                        {row.standing === 'now' ? p.now : p.upcoming}
                                    </Chip>
                                </span>

                                <span className='text-home-body-s text-home-text-secondary'>
                                    {format(p.dates, {
                                        from: formatDay(row.from, locale),
                                        until: formatDay(row.until, locale),
                                    })}
                                    {/* What it does, never which holiday it is. */}
                                    <span className='block'>
                                        {p.kinds[periodKindKey(row.period.kind)]}
                                    </span>
                                </span>
                            </span>

                            <Button
                                variant='ghost'
                                size='sm'
                                iconLeft='undo'
                                loading={busyId === row.id}
                                aria-label={format(p.withdrawFor, { name: row.name })}
                                onClick={() => void takeBack(row.id)}
                            >
                                {p.withdraw}
                            </Button>
                        </li>
                    ))}
                </PlainList>
            )}

            <DeclarePeriodSheet
                open={declaring}
                onClose={() => setDeclaring(false)}
                onDeclared={() => void refresh()}
            />
        </Card>
    );
};
