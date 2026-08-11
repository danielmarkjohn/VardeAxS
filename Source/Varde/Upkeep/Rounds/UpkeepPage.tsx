import { useCallback, useRef, useState } from 'react';

import {
    Button,
    EmptyState,
    Field,
    NoAnswerScreen,
    Select,
    Sheet,
    TextInput,
    helperText,
} from 'Components';
import type { CommandResult } from '@cratis/arc/commands';
import { useSurfaceMode } from 'DesignSystem';
import { DateOnly, Guid } from '@cratis/fundamentals';
import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { useQueryReach } from '../../useQueryReach';
import { LetGo } from '../LetGo/LetGo';
import { SeeTo } from '../SeeTo/SeeTo';
import { TakeOn } from '../TakeOn/TakeOn';
import { Everything } from './Rounds';
import { UpkeepView } from './UpkeepView';
import {
    canWriteDown,
    emptyUpkeepDraft,
    groupUpkeep,
    hasNothingWrittenDown,
    lastSeenOnToSend,
    upkeepGate,
    type UpkeepCard,
    type UpkeepDraft,
} from './upkeepState';

/*
 * The parent's upkeep screen, mounted at `/parent/upkeep`.
 *
 * ⚠ `Everything.use()` is called here and nowhere else. Two components calling one generated query
 * class on the same page leave one holding the default value silently, so the query is called once,
 * high enough to cover every consumer, and the rows are passed down.
 *
 * The cadences offered are a short list of round spans rather than a free number. The value is an
 * estimate — a spinner inviting "7" implies a precision nobody has — and the server accepts anything
 * from two to sixty months, so this list can grow without a backend change.
 */

/** The spans the picker offers, in months. */
const cadenceOptions = (): { value: number; label: string }[] => {
    const c = strings.upkeep.cadences;

    return [
        { value: 2, label: c.everyTwoMonths },
        { value: 3, label: c.quarterly },
        { value: 6, label: c.twiceAYear },
        { value: 12, label: c.onceAYear },
        { value: 24, label: c.everyTwoYears },
        { value: 60, label: c.everyFiveYears },
    ];
};

/** What a refused command says: the server's own words, with a fallback so nothing goes silent. */
const problemsFrom = (result: CommandResult<unknown>, fallback: string): readonly string[] =>
    commandProblemsOrFallback(
        result.validationResults.map(rejection => rejection.message),
        result.exceptionMessages,
        fallback
    );

/**
 * The things the household looks after.
 *
 * @returns The screen.
 */
export const UpkeepPage = () => {
    const { locale } = useLocale();
    const { surface } = useSurfaceMode();
    const [rounds, refresh] = Everything.use();
    const [takeOn] = TakeOn.use();
    const [seeTo] = SeeTo.use();
    const [letGo] = LetGo.use();

    const [draft, setDraft] = useState<UpkeepDraft>(emptyUpkeepDraft);
    const [writingDown, setWritingDown] = useState(false);
    const [busyId, setBusyId] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<readonly string[]>([]);
    /** Which attempt at reaching the house this is; see {@link useQueryReach}'s wait key. */
    const [attempt, setAttempt] = useState(0);

    const u = strings.upkeep;
    const items = rounds.data ?? [];

    const settle = useCallback(
        (result: CommandResult<unknown>): boolean => {
            if (result.isSuccess) {
                setProblems([]);
                return true;
            }

            setProblems(problemsFrom(result, strings.upkeep.failed));
            return false;
        },
        []
    );

    const onSeeTo = useCallback(
        async (card: UpkeepCard) => {
            setBusyId(card.id);
            seeTo.upkeepId = Guid.parse(card.id);

            if (settle(await seeTo.execute())) {
                await refresh();
            }

            setBusyId(undefined);
        },
        [refresh, seeTo, settle]
    );

    const onLetGo = useCallback(
        async (card: UpkeepCard) => {
            letGo.upkeepId = Guid.parse(card.id);

            if (settle(await letGo.execute())) {
                await refresh();
            }
        },
        [letGo, refresh, settle]
    );

    const onWriteDown = useCallback(async () => {
        takeOn.title = draft.title.trim();
        takeOn.cadence = draft.cadence;
        takeOn.lastSeenOn = DateOnly.parse(lastSeenOnToSend(draft));

        if (settle(await takeOn.execute())) {
            setDraft(emptyUpkeepDraft);
            setWritingDown(false);
            await refresh();
        }
    }, [draft, refresh, settle, takeOn]);

    /*
     * ── When the house stops answering ───────────────────────────────────────────────────────────
     *
     * ⚠ A **latch**, not `!rounds.isPerforming`, and the difference matters here in a way it does not
     * on the observable screens. `Everything` is a snapshot query and every `refresh()` above raises
     * `isPerforming` a second time, so reading it directly would un-answer a register that is already
     * drawn — a parent ticking «Gjort i dag» would watch the list she is working in blank itself. The
     * latch moves one way: once an answer has landed, this screen has earned the right to say the
     * register is empty. `BoardPage` and `RoutineTodayPage` carry the same ref for the same reason.
     */
    const hasEverAnswered = useRef(false);
    if (!rounds.isPerforming) hasEverAnswered.current = true;
    const reach = useQueryReach(!hasEverAnswered.current, undefined, attempt);

    /* One control, tapped by a person, and deliberately not a retry loop — a screen that re-queries
       on a timer looks identical whether it is working or not. `attempt` restarts the deadline, so
       tapping this *during* an outage does not redraw the notice in the frame it was cleared. */
    const onTryAgain = useCallback(() => {
        setAttempt(count => count + 1);
        void refresh();
    }, [refresh]);

    const gate = upkeepGate({
        hasAnswered: hasEverAnswered.current,
        hasRounds: items.length > 0,
        unreachable: reach === 'unreachable',
    });

    // `AppShell` supplies the page shell; these are only what goes inside it.
    if (gate === 'waiting') {
        return (
            <EmptyState icon='clock' title={strings.app.loading} size='lg' headingLevel='h1' />
        );
    }

    if (gate === 'noAnswer') {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    return (
        <>
            <UpkeepView
                groups={groupUpkeep(items)}
                nothingWrittenDown={hasNothingWrittenDown(items)}
                locale={locale}
                busyId={busyId}
                problems={problems}
                onNew={() => setWritingDown(true)}
                onSeeTo={onSeeTo}
                onLetGo={onLetGo}
            />

            <Sheet
                open={writingDown}
                onClose={() => setWritingDown(false)}
                title={u.add.title}
                footer={
                    <Button
                        variant='primary'
                        block
                        disabled={!canWriteDown(draft)}
                        onClick={onWriteDown}
                    >
                        {u.add.save}
                    </Button>
                }
            >
                <div className='flex flex-col gap-4'>
                    <Field label={u.add.name} required>
                        {({ id }) => (
                            <TextInput
                                id={id}
                                size='lg'
                                value={draft.title}
                                placeholder={u.add.namePlaceholder}
                                onChange={event =>
                                    setDraft({ ...draft, title: event.target.value })
                                }
                            />
                        )}
                    </Field>

                    <Field label={u.add.howOften} required>
                        {({ id }) => (
                            <Select
                                id={id}
                                size='lg'
                                value={draft.cadence === 0 ? undefined : draft.cadence}
                                options={cadenceOptions()}
                                placeholder={u.add.howOftenUnchosen}
                                onChange={value => setDraft({ ...draft, cadence: value })}
                            />
                        )}
                    </Field>

                    {/* Deliberately not required. "Nobody remembers" is the ordinary case and
                        travels as the never sentinel — see `canWriteDown`, which does not wait for
                        this field. */}
                    <Field label={u.add.lastDone} description={u.add.lastDoneUnknown}>
                        {({ id }) => (
                            <TextInput
                                id={id}
                                type='date'
                                size='lg'
                                value={draft.lastSeenOn}
                                onChange={event =>
                                    setDraft({ ...draft, lastSeenOn: event.target.value })
                                }
                            />
                        )}
                    </Field>

                    <p className={helperText}>{u.subtitle}</p>
                </div>
            </Sheet>
        </>
    );
};
