import { describe, expect, it } from 'vitest';

import { buildDay } from '../../routineTodayState';
import { aRoutine, aStep, aTickedStep, routineId } from '../given/routines';

describe('when reading a whole day and the household wrote several routines', () => {
    const morning = aRoutine([aTickedStep(1), aTickedStep(2)], {
        routineId: routineId(1),
        title: 'Morgenen',
        anchor: 1,
    });
    const evening = aRoutine([aStep(3)], {
        routineId: routineId(2),
        title: 'Kvelden',
        anchor: 6,
    });

    const day = buildDay([morning, evening]);

    it('should keep the order the day happens exactly as it arrived', () => {
        expect(day.routines.map(routine => routine.id)).toEqual([routineId(1), routineId(2)]);
    });

    it('should not call the day finished while one plan is still going', () => {
        expect(day.isDayFinished).toBe(false);
    });

    it('should still call the finished plan finished', () => {
        expect(day.routines[0].isFinished).toBe(true);
    });

    it('should not call a day with routines on it bare', () => {
        expect(day.isDayBare).toBe(false);
    });

    it('should call a day with nothing on it bare', () => {
        expect(buildDay([]).isDayBare).toBe(true);
    });

    it('should not call an empty day finished either', () => {
        expect(buildDay([]).isDayFinished).toBe(false);
    });

    it('should call the day finished only once every plan is', () => {
        const finished = buildDay([morning, aRoutine([aTickedStep(3)], { routineId: routineId(2) })]);
        expect(finished.isDayFinished).toBe(true);
    });
});
