import { describe, expect, it } from 'vitest';

import { guidanceIsOpen } from '../../boardState';

/*
 * `StepVisibility.Always` decides what a card looks like before anybody has touched it, and nothing
 * more than that. The moment the member folds one away, or opens one, her answer is the one that
 * holds for the rest of the visit.
 */
describe('when deciding whether a card starts open and her own tap beats the setting', () => {
    it('should start open for the member who asked for the steps in front of her', () => {
        expect(guidanceIsOpen(undefined, true)).toBe(true);
    });

    it('should start shut for everybody else', () => {
        expect(guidanceIsOpen(undefined, false)).toBe(false);
    });

    it('should let her fold away a card that opened itself', () => {
        expect(guidanceIsOpen(false, true)).toBe(false);
    });

    it('should let her open a card that started shut', () => {
        expect(guidanceIsOpen(true, false)).toBe(true);
    });
});
