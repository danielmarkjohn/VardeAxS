import { describe, expect, it } from 'vitest';

import { roleChangedWordingOf } from '../../inboxState';
import { aGroup, aLine } from '../given/digest';

describe('when saying what role changed and the new role was recorded', () => {
    it.each([
        ['Child', 'child'],
        ['Parent', 'parent'],
        ['Administrator', 'administrator'],
    ] as const)('should localize %s through the %s wording', (role, wording) => {
        expect(
            roleChangedWordingOf(aGroup({ entries: [aLine(1, { title: role })] })),
        ).toEqual(wording);
    });

    it('should fall back honestly when an older row does not name the role', () => {
        expect(roleChangedWordingOf(aGroup({ entries: [] }))).toEqual('unknown');
    });

    it('should read the newest role when it changed more than once that day', () => {
        expect(
            roleChangedWordingOf(
                aGroup({
                    entries: [
                        aLine(2, { title: 'Parent' }),
                        aLine(1, { title: 'Child' }),
                    ],
                }),
            ),
        ).toEqual('parent');
    });
});
