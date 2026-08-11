import type { ReactNode } from 'react';

import {
    Button,
    Card,
    CoinAmount,
    EmptyState,
    PageHeader,
    PlainList,
    Toolbar,
    cn,
    describeSchedule,
    errorText,
    fieldLabel,
    helperText,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { ChoreKind } from '../ChoreKind';
import { WeeklyCeilingView } from '../Ceiling/WeeklyCeilingView';
import type { CeilingNote } from '../Ceiling/weeklyCeilingState';
import type { ChoreDefinition } from './Catalog';
import { countChores, isUnassigned, orderedChores } from './choresPageState';

/** Props for {@link ChoresView}. */
export interface ChoresViewProps {
    /** Every chore the household has ever defined. */
    chores: readonly ChoreDefinition[];
    /** Member names by id, for the "who" column. */
    membersById: ReadonlyMap<string, string>;
    /**
     * Which chores already say something about how they go, by chore id.
     *
     * Only ever used to choose one word on one button. There is deliberately no count of described
     * chores on this screen and no column for it — that number is a completeness score for a parent,
     * kept by software, against a job nobody set them.
     */
    describedChoreIds: ReadonlySet<string>;
    /**
     * What the published board can pay in a week, already decided.
     *
     * ⚠ Arrives as a prop rather than being read by the note itself, and it has to stay that way.
     * The figure has to follow the catalogue — a note that lags the row a parent just edited is a
     * ceiling describing the board as it was — and the catalogue's push lives one level up, in
     * `ChoresPage`. Reading the query down here again would also put two consumers of one generated
     * query class on one page, and one of them would silently hold the default.
     */
    ceiling: CeilingNote;
    /** Opens the description form for a chore. */
    onDescribe: (choreId: string) => void;
    /**
     * Opens the amendment form for a chore.
     *
     * ⚠ This is the way in to `Chores/Amend`, and without it the whole slice is documentation. Every
     * other route to changing a chore's terms is retire-and-redefine, which severs it from its own
     * completion history.
     */
    onAmend: (choreId: string) => void;
    /** Which surface this is being drawn on. Only `desktop` gets the table; see {@link ChoreCards}. */
    surface: SurfaceMode;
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

/** Who a chore is for, in the words the table and the cards both use. */
const whoFor = (assignedTo: string, membersById: ReadonlyMap<string, string>): string =>
    isUnassigned(assignedTo)
        ? strings.parent.shared.anyone
        : (membersById.get(assignedTo) ?? strings.parent.shared.unknownMember);

/** Props for {@link Detail}. */
interface DetailProps {
    /** The column name this value would have sat under in the table. */
    label: string;
    /** The value itself. */
    children: ReactNode;
}

/** One label-and-value pair inside a kiosk chore card. */
const Detail = ({ label, children }: DetailProps) => (
    <div className='flex flex-col gap-1'>
        <dt className={fieldLabel}>{label}</dt>
        <dd className='m-0 text-home-body text-home-text-primary'>{children}</dd>
    </div>
);

/** Props for {@link ChoreCards}. */
interface ChoreCardsProps {
    /** The chores to draw, already ordered and filtered. */
    rows: readonly ChoreDefinition[];
    /** Member names by id. */
    membersById: ReadonlyMap<string, string>;
    /** Which chores already say something about how they go. */
    describedChoreIds: ReadonlySet<string>;
    /** Opens the description form for a chore. */
    onDescribe: (choreId: string) => void;
    /** Opens the amendment form for a chore. */
    onAmend: (choreId: string) => void;
    /** Takes a chore off the board. */
    onRetire: (choreId: string) => void;
    /** The chore whose retirement is in flight, if any. */
    retiringChoreId?: string;
}

/** Props for {@link DescribeButton}. */
interface DescribeButtonProps {
    /** The chore this describes. */
    choreId: string;
    /** What the chore is called, for the spoken name. */
    title: string;
    /** Whether the chore already says something. */
    described: boolean;
    /** Size step, matching the surface. */
    size: 'sm' | 'lg';
    /** Opens the form. */
    onDescribe: (choreId: string) => void;
}

/**
 * The control that opens the description form.
 *
 * The word changes once there is something to change, which is the only way a parent can tell at a
 * glance which chores they have already been through. It is a label rather than a badge on purpose:
 * a marker in its own column would read as a checklist of chores still to do, and the whole feature
 * is optional.
 */
const DescribeButton = ({ choreId, title, described, size, onDescribe }: DescribeButtonProps) => {
    const c = strings.parent.chores;

    return (
        <Button
            variant='ghost'
            size={size}
            iconLeft='list'
            aria-label={format(described ? c.describeAgainLabel : c.describeLabel, { title })}
            onClick={() => onDescribe(choreId)}
        >
            {described ? c.describeAgain : c.describe}
        </Button>
    );
};

/** Props for {@link AmendButton}. */
interface AmendButtonProps {
    /** The chore this changes. */
    choreId: string;
    /** What the chore is called, for the spoken name. */
    title: string;
    /** Size step, matching the surface. */
    size: 'sm' | 'lg';
    /** Opens the form. */
    onAmend: (choreId: string) => void;
}

/**
 * The control that opens the amendment form.
 *
 * ⚠ The only way in to `Chores/Amend`. It is drawn on every row that is still on the board, beside
 * the description control and before the retirement one — the order is deliberate, because changing
 * a chore is what a parent almost always wants when they are reaching for "retire" out of habit.
 *
 * It carries the chore in its accessible name, like every other per-row control here: a screen
 * reader moving down a catalogue of nine chores would otherwise announce "change" nine times with
 * nothing to tell them apart.
 */
const AmendButton = ({ choreId, title, size, onAmend }: AmendButtonProps) => (
    <Button
        variant='ghost'
        size={size}
        iconLeft='pencil'
        aria-label={format(strings.chores.amend.openLabel, { title })}
        onClick={() => onAmend(choreId)}
    >
        {strings.chores.amend.open}
    </Button>
);

/**
 * The catalogue as one card per chore — the shape for every surface that is not a desktop.
 *
 * ⚠ **This said "the wall tablet's shape", and the condition selecting it said `surface === 'kiosk'`,
 * and between them they left the phone drawing the desktop table.** `getStoredSurfaceMode()` defaults
 * to `'phone'`, so that was not an exotic case — it is what an unconfigured device gets. Measured at
 * 390 px, in Norwegian: the **Endre** control of the first row sat at **x ≈ 865 inside a 356 px
 * scroller** holding 1240 px of table, and swiping fully right revealed nine identical
 * `Endre / Beskriv / Legg bort` groups with no chore names beside them, because the title column had
 * scrolled away. The page itself did not overflow (`body.scrollWidth` 390), so the failure was
 * contained and unusable rather than visibly broken.
 *
 * The reasoning below was always an argument about **narrowness**, and the phone is narrower than
 * the kiosk by a factor of three; it simply named the one surface it had been measured on, and the
 * condition was written to match the name rather than the argument. So the test is now "is this a
 * desktop" — the table is the desktop's shape and nothing else's.
 *
 * ── Why the table is not simply narrower here ────────────────────────────────────────────────────
 *
 * The table is the right thing on a desktop and it is measurably wrong on the kiosk, because every
 * cell is set 25 % larger there than on a desktop and the columns cannot answer for it.
 *
 * ⚠ **The original reason given here has expired, and the conclusion survived it.** This said the
 * parent screens were drawn into `PageShell variant='phone'`, whose column is 38 rem — 760 px at the
 * kiosk root — and that the table's intrinsic 1114 px left 356 px outside the box. That column is
 * gone: `parentShellVariantFor` maps the kiosk surface to `'wall'` and `PageShell` gives `'wall'`
 * 100 %, so the box is 1178 px at 1280x800.
 *
 * It is still not enough, and the table has grown in the meantime. **Measured by rendering the table
 * on the kiosk surface and reading the wrapper: 1263 px of table in a 1178 px box, 85 px behind a
 * sideways scroll** — the rightmost column, which is the one carrying the controls. Half the reason
 * is that the description column arrived after the first measurement. So the release condition this
 * comment used to name is met and the answer is unchanged; the arithmetic is written out above so
 * the next reader can re-run it rather than re-derive it.
 *
 * Three ways out were considered.
 *
 * **Fewer columns on kiosk** was rejected first: the complaint is that a parent cannot see what
 * they are setting, and hiding the level, the pay or the days answers that by removing the answer.
 * A catalogue exists to show the whole ladder at once.
 *
 * **A discoverable horizontal scroll** was rejected second. It keeps every field, but it puts the
 * primary control of each row behind a gesture, on a device that is mounted on a wall and read from
 * a metre away. A sideways scroll on a kitchen board is the interaction nobody performs, and
 * dressing it in an arrow or a fade only advertises a thing that still should not be necessary.
 *
 * **A card per chore** is what is here. Nothing is dropped, nothing is behind a gesture, the fields
 * wrap into two readable columns, and the retire button is back on screen at a size a standing
 * adult can hit. It costs vertical scrolling, which this surface already does and which is the one
 * direction a person does scroll.
 *
 * The desktop keeps the table, unchanged. The condition for deleting this component is now a
 * number rather than a hope: the table has to fit 1178 px at the kiosk root, which means losing
 * 85 px of column — retiring a column, or narrowing the cells, not widening the shell, because the
 * shell has already given everything it has. ⚠ That condition would retire the *kiosk's* use of
 * these cards and not the phone's: 1240 px of table has never had anywhere to go in 356 px, and no
 * column diet closes that gap.
 */
const ChoreCards = ({
    rows,
    membersById,
    describedChoreIds,
    onDescribe,
    onAmend,
    onRetire,
    retiringChoreId,
}: ChoreCardsProps) => {
    const c = strings.parent.chores;

    return (
        <PlainList className='flex flex-col gap-4' ariaLabel={c.subtitle}>
            {rows.map(chore => {
                const choreId = String(chore.id);
                const who = whoFor(String(chore.assignedTo ?? ''), membersById);

                return (
                    <li key={choreId}>
                        <Card
                            padding='md'
                            className={cn('flex flex-col gap-4', chore.isRetired && 'opacity-55')}
                        >
                            <div className='flex flex-wrap items-center gap-3'>
                                {/* An `h2`, not an `h3`. The page's only other heading is the
                                    `h1` the `PageHeader` draws, so an `h3` here skipped a level
                                    for every screen reader on the catalogue. */}
                                <h2
                                    className={cn(
                                        'text-home-title-s font-semibold text-home-text-primary',
                                        chore.isRetired && 'line-through decoration-2'
                                    )}
                                >
                                    {chore.title}
                                </h2>
                                <KindChip kind={chore.kind} />
                                {chore.isRetired && (
                                    <span className='rounded-home-pill bg-home-locked-soft px-3 py-1 text-home-caption font-bold text-home-locked-ink'>
                                        {c.retired}
                                    </span>
                                )}
                            </div>

                            <dl className='m-0 grid grid-cols-2 gap-x-4 gap-y-3'>
                                <Detail label={c.columns.unlocksAt}>
                                    <span className='home-tnum'>
                                        {format(strings.parent.shared.levelShort, {
                                            level: chore.unlocksAt,
                                        })}
                                    </span>
                                </Detail>
                                <Detail label={c.columns.pays}>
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
                                </Detail>
                                <Detail label={c.columns.gives}>
                                    <span className='home-tnum'>
                                        {chore.experience}{' '}
                                        {strings.parent.shared.experienceSuffix}
                                    </span>
                                </Detail>
                                <Detail label={c.columns.days}>
                                    {describeSchedule(chore.schedule)}
                                </Detail>
                                <Detail label={c.columns.who}>{who}</Detail>
                            </dl>

                            {!chore.isRetired && (
                                <div className='flex flex-wrap gap-2'>
                                    <AmendButton
                                        choreId={choreId}
                                        title={chore.title}
                                        size='lg'
                                        onAmend={onAmend}
                                    />
                                    <DescribeButton
                                        choreId={choreId}
                                        title={chore.title}
                                        described={describedChoreIds.has(choreId)}
                                        size='lg'
                                        onDescribe={onDescribe}
                                    />
                                    <Button
                                        variant='ghost'
                                        size='lg'
                                        iconLeft='trash'
                                        loading={retiringChoreId === choreId}
                                        aria-label={format(c.retireLabel, { title: chore.title })}
                                        onClick={() => onRetire(choreId)}
                                    >
                                        {c.retire}
                                    </Button>
                                </div>
                            )}
                        </Card>
                    </li>
                );
            })}
        </PlainList>
    );
};

/**
 * The chore catalogue.
 *
 * The one surface in Varde allowed to look like admin software (UX.md §2.3), and it earns it:
 * this is where a parent scales work to a growing child, so it has to show the whole ladder at
 * once rather than a card per chore. That holds on a desktop; see {@link ChoreCards} for why the
 * wall tablet is the one surface where it does not.
 *
 * Retired chores are shown, dimmed, below everything still expected. They are here precisely to
 * answer "why did that stop appearing?" — hiding them turns a retirement into an unexplained
 * disappearance, which is the question this screen exists to close.
 */
export const ChoresView = ({
    chores,
    membersById,
    describedChoreIds,
    ceiling,
    onDescribe,
    onAmend,
    surface,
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
    // The table is the desktop's shape and nothing else's — see `ChoreCards` for the measurements
    // behind that, on both of the surfaces this now covers.
    const table = surface === 'desktop';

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
                {/* ⚠ No count at all until the catalogue has answered. `AllChores` defaults to `[]`,
                    so an unanswered query printed «0 på tavla» over a board of twelve — a confident
                    count, in ordinary words, directly above a spinner that said the opposite. The
                    same refusal `ShowcasePage` makes about a balance and `weeklyCeilingState` makes
                    about a week's money: a figure that is not there must not be reported as a
                    zero. */}
                {!isLoading && (
                    <span className='text-home-body-s text-home-text-secondary'>
                        {format(c.activeCount, { count: counts.active })}
                    </span>
                )}
                {counts.retired > 0 && (
                    <span className='text-home-body-s text-home-text-tertiary'>
                        {format(c.retiredCount, { count: counts.retired })}
                    </span>
                )}
            </Toolbar>

            {/* What this board commits the household to, said where the committing happens. Owned
                by `Chores/Ceiling`; the figure is read and decided in `ChoresPage` so that it
                follows the catalogue rather than lagging it. Nothing is drawn until the first
                answer lands — a ceiling flicking from 0 to 240 is the one thing this note may never
                do, because the wrong number is the reassuring one. */}
            {!ceiling.isWaiting && <WeeklyCeilingView note={ceiling} />}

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

            {rows.length > 0 && !table && (
                <ChoreCards
                    rows={rows}
                    membersById={membersById}
                    describedChoreIds={describedChoreIds}
                    onDescribe={onDescribe}
                    onAmend={onAmend}
                    onRetire={onRetire}
                    retiringChoreId={retiringChoreId}
                />
            )}

            {rows.length > 0 && table && (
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
                                    const choreId = String(chore.id);
                                    const who = whoFor(
                                        String(chore.assignedTo ?? ''),
                                        membersById
                                    );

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
                                                    <span className='inline-flex justify-end gap-1'>
                                                        <AmendButton
                                                            choreId={choreId}
                                                            title={chore.title}
                                                            size='sm'
                                                            onAmend={onAmend}
                                                        />
                                                        <DescribeButton
                                                            choreId={choreId}
                                                            title={chore.title}
                                                            described={describedChoreIds.has(choreId)}
                                                            size='sm'
                                                            onDescribe={onDescribe}
                                                        />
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
                                                    </span>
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
