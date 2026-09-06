import { describe, expect, it } from 'vitest';

import { queryDataToShow, retainQueryAnswer } from '../queryAnswerState';

interface Answer {
    readonly rows?: readonly string[];
}

const usable = (answer: Answer): boolean => answer.rows !== undefined;
const previous = { key: 'emily', data: { rows: ['Vaske bilen'] } };

describe('when a query replaces a success with a failure', () => {
    const failure = { data: {}, isReady: true, isSuccess: false };

    it('keeps the earlier successful answer', () => {
        expect(retainQueryAnswer(failure, 'emily', previous, usable)).toBe(previous);
    });

    it('continues to show the earlier successful answer', () => {
        expect(queryDataToShow(failure, 'emily', previous, usable)).toEqual(
            previous.data,
        );
    });

    it('does not leak that answer into another member', () => {
        expect(queryDataToShow(failure, 'oliver', previous, usable)).toBeUndefined();
    });

    it('does not mistake a generated empty object for a successful answer', () => {
        const misleadingSuccess = { data: {}, isReady: true, isSuccess: true };
        expect(retainQueryAnswer(misleadingSuccess, 'emily', previous, usable)).toBe(
            previous,
        );
    });

    it('allows a genuine successful empty collection to replace old rows', () => {
        const empty = {
            data: { rows: [] },
            isReady: true,
            isSuccess: true,
        };
        expect(retainQueryAnswer(empty, 'emily', previous, usable)?.data.rows).toEqual(
            [],
        );
    });
});
