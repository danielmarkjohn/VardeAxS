import { describe, expect, it } from 'vitest';

import { mayClaimDayIsBare, routineDayGate } from '../../routineTodayState';

describe('when deciding whether to draw the day and the answer has arrived', () => {
    it('should draw the day', () => {
        expect(
            routineDayGate({ hasAnswered: true, hasRoutines: true, unreachable: false })
        ).toBe('day');
    });

    it('should draw the day even when the answer was that nothing runs today', () => {
        // An answered, genuinely empty day is a fact about her Sunday and belongs on screen.
        expect(
            routineDayGate({ hasAnswered: true, hasRoutines: false, unreachable: false })
        ).toBe('day');
    });
});

describe('when deciding whether to draw the day and nothing has arrived yet', () => {
    it('should wait while the wait is still young', () => {
        expect(
            routineDayGate({ hasAnswered: false, hasRoutines: false, unreachable: false })
        ).toBe('waiting');
    });
});

describe('when deciding whether to draw the day and the house stopped answering', () => {
    it('should say so when there is nothing on screen to keep', () => {
        expect(
            routineDayGate({ hasAnswered: false, hasRoutines: false, unreachable: true })
        ).toBe('noAnswer');
    });

    it('should keep a plan she is standing in front of when a refresh is what died', () => {
        // Arc keeps the previous rows on a failed refetch and leaves `isPerforming` stuck true, so
        // this is the live case rather than a hypothetical. Blanking a hallway to report a network
        // throws away the best guide the house still has; the notice says the rest.
        expect(
            routineDayGate({ hasAnswered: true, hasRoutines: true, unreachable: true })
        ).toBe('day');
    });

    it('should never hold the screen on a waiting state', () => {
        // The whole defect: `waiting` is the state with no way out of it, so an unreachable house
        // must never resolve to it whatever else the page knows.
        const everyCombination = [true, false].flatMap(hasAnswered =>
            [true, false].map(hasRoutines =>
                routineDayGate({ hasAnswered, hasRoutines, unreachable: true })
            )
        );

        expect(everyCombination).not.toContain('waiting');
    });
});

describe('when saying that nothing runs today', () => {
    it('should say it once the query has come back empty', () => {
        expect(mayClaimDayIsBare(true, true)).toBe(true);
    });

    it('should refuse to say it before the query has come back', () => {
        // ⚠ The claim this exists to stop. `ForMember`'s default value is `[]`, so an unanswered
        // query and a quiet Sunday hand the screen the same array — and telling a seven-year-old
        // standing in a hallway that she has nothing to do is a plain sentence she cannot doubt.
        expect(mayClaimDayIsBare(true, false)).toBe(false);
    });

    it('should not claim an empty day when the day is not empty', () => {
        expect(mayClaimDayIsBare(false, true)).toBe(false);
    });
});
