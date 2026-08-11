import { describe, expect, it } from 'vitest';

import { mostSteps, stepChanged, stepRemoved, stepRows } from '../../describeChoreState';

const five = ['åpne luka', 'ta ut glass', 'ta ut tallerkener', 'ta ut bestikk', 'lukk luka'];

describe('when editing the steps and the fifth one leaves no room for another', () => {
    it('should stop offering an empty row', () => {
        // The cap is felt as "there is nowhere left to type" rather than met as a refusal after the
        // work is done. The server still owns the rule; this only decides what the form offers.
        expect(stepRows(five)).toEqual(five);
    });

    it('should hold exactly the cap', () => {
        expect(five).toHaveLength(mostSteps);
    });

    it('should offer the row again once one is taken out', () => {
        expect(stepRemoved(five, 2)).toEqual([
            'åpne luka',
            'ta ut glass',
            'ta ut bestikk',
            'lukk luka',
            '',
        ]);
    });

    it('should offer the row again once one is emptied', () => {
        expect(stepChanged(five, 4, '')).toEqual([
            'åpne luka',
            'ta ut glass',
            'ta ut tallerkener',
            'ta ut bestikk',
            '',
        ]);
    });
});
