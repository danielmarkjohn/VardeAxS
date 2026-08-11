import { Guid } from '@cratis/fundamentals';

import { ChoreKind } from '../../../ChoreKind';
import type { BoardEntry } from '../../Board';

/**
 * A board entry with everything filled in, so a spec states only the field it is about.
 *
 * A plain object rather than a constructed `BoardEntry`: the read model is data-only — no methods,
 * no private members — so an object literal satisfies it structurally, and building one by hand
 * keeps the specs free of the decorator metadata the deserializer needs and nothing else does.
 */
export const anEntry = (overrides: Partial<BoardEntry> = {}): BoardEntry => ({
    choreId: choreId(1),
    title: 'Make your bed',
    kind: ChoreKind.oppdrag,
    reward: 6,
    experience: 18,
    isDone: false,
    isMine: true,
    unlocksAt: 1,
    levelsUntilUnlocked: 0,
    // Nobody has described this chore, which is what almost every chore looks like. The server
    // sends each field as the concept's own sentinel rather than as a null, so an undescribed chore
    // arrives with empty strings and an empty list — not with the fields missing.
    firstMove: '',
    steps: [],
    doneLooksLike: '',
    whyItMatters: '',
    ...overrides,
});

/** A stable chore id, so a spec can name the same chore twice. */
export function choreId(ordinal: number): Guid {
    return Guid.parse(`00000000-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`);
}

/** A chore that is expected today and not done yet. */
export const aDueChore = (ordinal: number): BoardEntry => anEntry({ choreId: choreId(ordinal) });

/** A chore the member already completed today. */
export const aDoneChore = (ordinal: number): BoardEntry =>
    anEntry({ choreId: choreId(ordinal), isDone: true });

/** A chore the member has not levelled up to yet. */
export const aLockedChore = (ordinal: number, levelsAway: number): BoardEntry =>
    anEntry({ choreId: choreId(ordinal), unlocksAt: 1 + levelsAway, levelsUntilUnlocked: levelsAway });

/** A duty: it earns experience and, by definition, no money. */
export const aPlikt = (ordinal: number): BoardEntry =>
    anEntry({ choreId: choreId(ordinal), kind: ChoreKind.plikt, reward: 0 });

/** A chore the household has said everything there is to say about. */
export const aDescribedChore = (ordinal: number): BoardEntry =>
    anEntry({
        choreId: choreId(ordinal),
        firstMove: 'åpne skuffen',
        steps: ['tallerkener', 'glass', 'bestikk'],
        doneLooksLike: 'ingen tomme plasser ved bordet',
        whyItMatters: 'Så vi kan spise sammen ved bordet',
    });
