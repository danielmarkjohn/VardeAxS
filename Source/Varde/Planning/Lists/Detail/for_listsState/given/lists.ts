import { ListKind } from '../../../../ListKind';
import type { HouseholdListLike, ListItemLike } from '../../listsState';

/**
 * A line with everything filled in, so a spec states only the field it is about.
 *
 * A plain object rather than a constructed `ListItem`: `listsState` declares its inputs
 * structurally, so an object literal satisfies them — and a plain `string` id satisfies
 * `{ toString(): string }`, which keeps every spec free of `Guid` and of the decorator metadata the
 * deserializer needs and nothing else does.
 */
export const anItem = (overrides: Partial<ListItemLike> = {}): ListItemLike => ({
    itemId: 'item-1',
    title: 'Melk',
    quantity: '',
    note: '',
    isTicked: false,
    ...overrides,
});

/** A line still to get. */
export const outstanding = (itemId: string, title: string): ListItemLike =>
    anItem({ itemId, title });

/** A line already in the trolley. */
export const ticked = (itemId: string, title: string): ListItemLike =>
    anItem({ itemId, title, isTicked: true });

/** A list with everything filled in. */
export const aList = (overrides: Partial<HouseholdListLike> = {}): HouseholdListLike => ({
    id: 'list-1',
    title: 'Dagligvarer',
    kind: ListKind.groceries,
    items: [],
    isArchived: false,
    ...overrides,
});
