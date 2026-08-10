import { type FormEvent } from 'react';

import {
    Button,
    Chip,
    cn,
    EmptyState,
    Field,
    IconButton,
    PageHeader,
    PageShell,
    PlainList,
    TextInput,
    TickRow,
} from 'Components';
import type { PageShellVariant } from 'Components';
import strings, { format } from 'Strings';

import { itemIdOf, type ListItemLike, type ListLines } from './listsState';

/** What the composer at the foot of the list is holding. */
export interface ItemDraft {
    /** What to get. The only field that has to be filled in. */
    readonly title: string;
    /** How much, as free text. */
    readonly quantity: string;
    /** Anything else. */
    readonly note: string;
}

/** Props for {@link ListDetailView}. */
export interface ListDetailViewProps {
    /** What the list is called. */
    readonly title: string;
    /** The lines, already split into outstanding and ticked. */
    readonly lines: ListLines;
    /** Which surface the page is on. */
    readonly variant: PageShellVariant;
    /** Whether the person looking may sweep and archive. */
    readonly canManage: boolean;
    /** Whether there is anything for the sweep to take off. */
    readonly canSweep: boolean;
    /** The list has been put away. Everything that writes is withdrawn. */
    readonly isArchived: boolean;
    /** What the composer is holding. */
    readonly draft: ItemDraft;
    /** Whether the composer has enough to send. */
    readonly canAdd: boolean;
    /** A command against this list is in flight. */
    readonly busy: boolean;
    /** What went wrong, already localized by the server. */
    readonly problems: readonly string[];
    /** Ticks or unticks one line. */
    readonly onToggle: (item: ListItemLike, ticked: boolean) => void;
    /** Takes one line off. */
    readonly onRemove: (item: ListItemLike) => void;
    /** Edits the composer. */
    readonly onDraftChange: (draft: ItemDraft) => void;
    /** Sends the composer. */
    readonly onAdd: () => void;
    /** Sweeps the ticked lines. Parent-only. */
    readonly onClear: () => void;
    /** Puts the list away. Parent-only. */
    readonly onArchive: () => void;
    /** Back to every list. */
    readonly onBack: () => void;
}

/** The longest a list line's title may be, mirroring `AddItemValidator`. */
const itemTitleLimit = 80;

/** The longest a quantity may be, mirroring `AddItemValidator`. */
const quantityLimit = 20;

/** The longest a note may be, mirroring `AddItemValidator`. */
const noteLimit = 500;

/**
 * One line, drawn as a whole-row tick target with its remove control outside it.
 *
 * The quantity rides beside the title rather than under it: it is the thing a person in an aisle
 * reads in the same glance as the noun, and "Melk / 2 l" on two lines reads as two facts.
 */
const Line = ({
    item,
    disabled,
    onToggle,
    onRemove,
}: {
    item: ListItemLike;
    disabled: boolean;
    onToggle: (item: ListItemLike, ticked: boolean) => void;
    onRemove: (item: ListItemLike) => void;
}) => (
    <li>
        <TickRow
            size='child'
            ticked={item.isTicked}
            disabled={disabled}
            ariaLabel={item.title}
            detail={item.note || undefined}
            onToggle={ticked => onToggle(item, ticked)}
            label={
                <span className='flex min-w-0 items-center gap-2'>
                    <span className='truncate'>{item.title}</span>
                    {item.quantity && <Chip size='sm'>{item.quantity}</Chip>}
                </span>
            }
            trailing={
                /*
                 * `md` (44 px) beside a `child` (64 px) row, and deliberately the smaller of the
                 * two. Removing a line is the one thing on this screen no command undoes — there is
                 * no un-remove — so the child-sized target is given to the reversible action and
                 * the irreversible one stays at the WCAG floor, outside the row's own button.
                 * Sizing them alike would make the destructive control exactly as easy to hit as
                 * the safe one, in a shop, one-handed.
                 */
                <IconButton
                    icon='trash'
                    variant='ghost'
                    size='md'
                    disabled={disabled}
                    label={format(strings.planning.list.remove, { title: item.title })}
                    onClick={() => onRemove(item)}
                />
            }
        />
    </li>
);

/**
 * One list, as it is read in a shop.
 *
 * Ticking is the only thing this screen makes easy, because it is the only thing that happens while
 * somebody is standing up holding a basket. Every target is `child`-sized, the whole row is the
 * target, and ticking is reversible on the same target — a fat finger on a phone in a shop is the
 * most common thing that happens to a shopping list, and an app that cannot take it back sends
 * somebody home without the milk.
 *
 * Ticked lines sink under the divider and stay there. Nothing on this screen removes something as a
 * consequence of finishing it; only the parent-only sweep does, and it says so.
 */
export const ListDetailView = ({
    title,
    lines,
    variant,
    canManage,
    canSweep,
    isArchived,
    draft,
    canAdd,
    busy,
    problems,
    onToggle,
    onRemove,
    onDraftChange,
    onAdd,
    onClear,
    onArchive,
    onBack,
}: ListDetailViewProps) => {
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (canAdd && !busy) onAdd();
    };

    const isEmpty = lines.outstanding.length === 0 && lines.ticked.length === 0;

    return (
        <PageShell variant={variant}>
            <PageHeader
                title={title}
                onBack={onBack}
                backLabel={strings.planning.list.backToLists}
                actions={
                    canManage &&
                    !isArchived && (
                        <>
                            {canSweep && (
                                <Button size='md' iconLeft='undo' disabled={busy} onClick={onClear}>
                                    {strings.planning.list.clearTicked}
                                </Button>
                            )}
                            <Button size='md' iconLeft='inbox' disabled={busy} onClick={onArchive}>
                                {strings.planning.list.archive}
                            </Button>
                        </>
                    )
                }
            />

            {isArchived && (
                <p className='text-home-body text-home-text-secondary'>
                    {strings.planning.list.archived}
                </p>
            )}

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <p
                            key={problem}
                            className='text-home-body font-medium text-home-overdue-ink'
                        >
                            {problem}
                        </p>
                    ))}
                </div>
            )}

            {isEmpty && (
                <EmptyState
                    icon='basket'
                    title={strings.planning.list.empty}
                    description={strings.planning.list.emptyHelp}
                />
            )}

            {lines.outstanding.length > 0 && (
                <section className='flex flex-col gap-3'>
                    <h2 className='text-home-title-s font-bold text-home-text-primary'>
                        {strings.planning.list.outstandingHeading}
                    </h2>
                    <PlainList className='flex flex-col gap-2'>
                        {lines.outstanding.map(item => (
                            <Line
                                key={itemIdOf(item)}
                                item={item}
                                disabled={isArchived}
                                onToggle={onToggle}
                                onRemove={onRemove}
                            />
                        ))}
                    </PlainList>
                </section>
            )}

            {lines.ticked.length > 0 && (
                <section className='flex flex-col gap-3'>
                    <h2
                        className={cn(
                            'flex items-center gap-2 text-home-title-s font-bold',
                            'text-home-done-ink'
                        )}
                    >
                        {strings.planning.list.ticked}
                    </h2>
                    <PlainList className='flex flex-col gap-2'>
                        {lines.ticked.map(item => (
                            <Line
                                key={itemIdOf(item)}
                                item={item}
                                disabled={isArchived}
                                onToggle={onToggle}
                                onRemove={onRemove}
                            />
                        ))}
                    </PlainList>
                </section>
            )}

            {!isArchived && (
                <form onSubmit={submit} className='flex flex-col gap-3'>
                    <h2 className='text-home-title-s font-bold text-home-text-primary'>
                        {strings.planning.list.addItem}
                    </h2>

                    <Field label={strings.planning.list.itemTitle} required>
                        {({ id }) => (
                            <TextInput
                                id={id}
                                size='lg'
                                value={draft.title}
                                maxLength={itemTitleLimit}
                                placeholder={strings.planning.list.itemTitlePlaceholder}
                                onChange={event =>
                                    onDraftChange({ ...draft, title: event.target.value })
                                }
                            />
                        )}
                    </Field>

                    <div className='flex flex-col gap-3 sm:flex-row'>
                        <Field
                            className='sm:w-40'
                            label={strings.planning.list.quantity}
                            description={strings.planning.list.quantityHint}
                        >
                            {({ id, describedBy }) => (
                                <TextInput
                                    id={id}
                                    aria-describedby={describedBy}
                                    size='lg'
                                    value={draft.quantity}
                                    maxLength={quantityLimit}
                                    placeholder={strings.planning.list.quantityPlaceholder}
                                    onChange={event =>
                                        onDraftChange({ ...draft, quantity: event.target.value })
                                    }
                                />
                            )}
                        </Field>

                        <Field className='flex-1' label={strings.planning.list.note}>
                            {({ id }) => (
                                <TextInput
                                    id={id}
                                    size='lg'
                                    value={draft.note}
                                    maxLength={noteLimit}
                                    onChange={event =>
                                        onDraftChange({ ...draft, note: event.target.value })
                                    }
                                />
                            )}
                        </Field>
                    </div>

                    <Button
                        type='submit'
                        variant='primary'
                        size='child'
                        block
                        iconLeft='plus'
                        loading={busy}
                        disabled={!canAdd}
                    >
                        {strings.planning.list.add}
                    </Button>
                </form>
            )}
        </PageShell>
    );
};
