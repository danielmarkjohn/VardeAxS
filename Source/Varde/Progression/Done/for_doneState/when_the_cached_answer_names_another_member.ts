import { Guid } from '@cratis/fundamentals';
import { describe, expect, it } from 'vitest';

import { belongsToMember } from '../doneState';

const emily = Guid.parse('00000000-0000-0000-0000-000000000001');
const oliver = Guid.parse('00000000-0000-0000-0000-000000000002');
const cached = { memberId: emily, recent: [] };

describe('when the cached answer names another member', () => {
    it('refuses to relabel Emily’s work as Oliver’s', () => {
        expect(belongsToMember(cached, oliver.toString())).toBe(false);
    });

    it('keeps the answer for the member it names', () => {
        expect(belongsToMember(cached, emily.toString())).toBe(true);
    });

    it('does not accept the generated empty-object default', () => {
        expect(belongsToMember({} as typeof cached, emily.toString())).toBe(false);
    });
});
