import { describe, expect, it } from 'vitest';

import { BalanceSubject } from '../../../BalanceSubject';
import { ObservationKind } from '../../../ObservationKind';
import { ObservationTone } from '../../../ObservationTone';
import { balanceStripOf } from '../../mealWeekState';
import { anObservation } from '../given/week';

describe('when reading the observations and something was worth noticing', () => {
    const strip = balanceStripOf({
        describedDinners: 22,
        observations: [
            anObservation({
                kind: ObservationKind.plentyOfLately,
                tone: ObservationTone.observation,
                subject: BalanceSubject.meat,
                count: 5,
                weeks: 0,
            }),
            anObservation({
                kind: ObservationKind.noneYetThisWeek,
                subject: BalanceSubject.whiteFish,
                count: 0,
                weeks: 0,
            }),
            anObservation({ subject: BalanceSubject.vegetarian, weeks: 3 }),
        ],
    });

    it('should have something to say', () => {
        expect(strip.state).toBe('noticed');
        expect(strip.lines).toHaveLength(3);
    });

    it('should name each subject in the words the locale keys', () => {
        expect(strip.lines.map(line => line.subject)).toEqual([
            'meat',
            'whiteFish',
            'vegetarian',
        ]);
    });

    it('should name each fact without turning it into a verdict', () => {
        expect(strip.lines.map(line => line.fact)).toEqual([
            'plentyOfLately',
            'noneYetThisWeek',
            'notForAWhile',
        ]);
    });

    it('should carry the two numbers the sentences need', () => {
        expect(strip.lines[0].count).toBe(5);
        expect(strip.lines[2].weeks).toBe(3);
    });

    it('should keep the order the engine returned rather than ranking them', () => {
        // Nothing here sorts by severity, because there is no severity: `ObservationTone` stops at
        // `suggestion` and an ordering by how bad something is would reintroduce the scale the enum
        // was shaped to exclude.
        expect(strip.lines[0].subject).toBe('meat');
    });

    it('should be silent, not empty, when ten dinners are on record and nothing stood out', () => {
        const quiet = balanceStripOf({ describedDinners: 18, observations: [] });

        expect(quiet.state).toBe('silent');
        expect(quiet.lines).toEqual([]);
    });

    it('should drop an observation it cannot name rather than drawing it half-rendered', () => {
        const unknown = balanceStripOf({
            describedDinners: 18,
            observations: [anObservation({ subject: BalanceSubject.none })],
        });

        expect(unknown.state).toBe('silent');
        expect(unknown.lines).toEqual([]);
    });
});
