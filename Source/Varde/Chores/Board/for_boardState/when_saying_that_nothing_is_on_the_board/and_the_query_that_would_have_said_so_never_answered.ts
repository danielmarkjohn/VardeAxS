import { describe, expect, it } from 'vitest';

import { buildBoard, mayClaimNothingToday } from '../../boardState';
import { aDueChore } from '../given/entries';

const answered = { boardHasAnswered: true, unreachable: false, hasPeriodBanner: false };
const empty = buildBoard([]);

describe('when saying that nothing is on the board and the day really is empty', () => {
    it('should say so', () => {
        expect(mayClaimNothingToday(empty, answered)).toBe(true);
    });

    it('should say nothing of the sort while there is work on it', () => {
        expect(mayClaimNothingToday(buildBoard([aDueChore(1)]), answered)).toBe(false);
    });

    it('should leave the explaining to the household when it has already explained', () => {
        // A declared absence is the whole of the message, and two explanations for one empty screen
        // is worse than either.
        expect(mayClaimNothingToday(empty, { ...answered, hasPeriodBanner: true })).toBe(false);
    });
});

describe('when saying that nothing is on the board and the query that would have said so never answered', () => {
    it('should refuse to claim an empty board it has not been told about', () => {
        // The generated default value is `[]`, so a query still in flight hands the screen exactly
        // what a quiet Saturday hands it. Telling a seven-year-old she has no chores because a
        // request has not come back yet is a confident false statement, not a loading state.
        expect(mayClaimNothingToday(empty, { ...answered, boardHasAnswered: false })).toBe(false);
    });

    it('should refuse while the house is not answering at all', () => {
        expect(mayClaimNothingToday(empty, { ...answered, unreachable: true })).toBe(false);
    });

    it('should refuse even for a board that did answer once, if the house has since gone quiet', () => {
        // A refresh that failed leaves the last answer on screen with the query stuck performing.
        // What it says was true; whether it is still true is exactly what the app no longer knows.
        expect(
            mayClaimNothingToday(empty, {
                boardHasAnswered: true,
                unreachable: true,
                hasPeriodBanner: false,
            })
        ).toBe(false);
    });
});
