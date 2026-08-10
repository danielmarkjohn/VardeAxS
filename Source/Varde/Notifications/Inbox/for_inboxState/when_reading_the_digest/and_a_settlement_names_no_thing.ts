import { describe, expect, it } from 'vitest';

import { formatDay, lineTitle } from '../../inboxState';
import { aLine, saturday } from '../given/digest';

describe('when reading the digest and a settlement names no thing', () => {
    it('should leave the line untitled rather than inventing a name for it', () => {
        expect(lineTitle(aLine(7, { title: '' }))).toBeUndefined();
        expect(lineTitle(aLine(7, { title: undefined }))).toBeUndefined();
    });

    it('should keep the title a chore was called at the time', () => {
        expect(lineTitle(aLine(7, { title: 'Vaske bilen' }))).toBe('Vaske bilen');
    });

    it('should write the day the fact belongs to', () => {
        expect(formatDay(saturday, 'no')).not.toBe('');
        expect(formatDay(saturday, 'en')).not.toBe('');
    });

    it('should print nothing at all for the date the backend uses to mean nothing', () => {
        expect(formatDay({ year: 1, month: 1, day: 1 }, 'no')).toBe('');
        expect(formatDay(undefined, 'en')).toBe('');
    });
});
