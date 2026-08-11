import { Guid } from '@cratis/fundamentals';

import type { DoneEntry, MemberDone } from '../../Done';

/**
 * One completion as the wire delivers it, so a spec states only what it is about.
 *
 * A plain object rather than a constructed `DoneEntry`: the read model is data-only, so an object
 * literal satisfies it structurally.
 *
 * @param overrides What this spec is actually about.
 * @returns An entry.
 */
export const anEntry = (overrides: Partial<DoneEntry> = {}): DoneEntry => ({
    completionId: Guid.create(),
    title: 'Vaske bilen',
    experienceAwarded: 35,
    rewardAwarded: 15,
    ...overrides,
});

/**
 * A member's list of recent work, as `Mine` answers it.
 *
 * @param recent What she has done, most recent first.
 * @returns The answer.
 */
export const aDoneList = (recent: DoneEntry[]): MemberDone => ({
    memberId: Guid.parse('00000000-0000-0000-0000-000000000001'),
    recent,
});

/**
 * What the generated query hands a screen before the server has answered.
 *
 * `defaultValue` is `{}` cast to the read model's type, so every field is `undefined` at runtime
 * while the compiler believes otherwise. Reproduced here through the same cast, because a spec that
 * built a tidy object with empty arrays in it would be testing a state the app never reaches.
 */
export const theQueryDefault = {} as MemberDone;
