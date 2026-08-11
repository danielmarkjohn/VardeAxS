import { describe, expect, it } from 'vitest';

import { stepChanged } from '../../describeChoreState';

describe('when editing the steps and a step is typed into the empty row', () => {
    it('should offer another empty row under it', () => {
        expect(stepChanged([''], 0, 'åpne luka')).toEqual(['åpne luka', '']);
    });

    it('should keep the rows above it as they were', () => {
        expect(stepChanged(['åpne luka', ''], 1, 'tøm maskina')).toEqual([
            'åpne luka',
            'tøm maskina',
            '',
        ]);
    });

    it('should take the row back out when the last step is emptied again', () => {
        // Emptying a row is how a step is removed without reaching for the button, and the list has
        // to shrink back rather than leave two blank lines behind.
        expect(stepChanged(['åpne luka', 'tøm maskina', ''], 1, '')).toEqual(['åpne luka', '']);
    });

    it('should leave a blank row in the middle alone while it is being typed into', () => {
        // Only trailing blanks are furniture. A blank in the middle is a row a parent is part-way
        // through, and collapsing it under them would move the cursor out of the box.
        expect(stepChanged(['åpne luka', '', 'lukk luka'], 0, 'åpne luka igjen')).toEqual([
            'åpne luka igjen',
            '',
            'lukk luka',
            '',
        ]);
    });
});
