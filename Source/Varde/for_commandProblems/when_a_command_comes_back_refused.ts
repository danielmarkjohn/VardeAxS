import { describe, expect, it } from 'vitest';

import { commandProblems, commandProblemsOrFallback } from '../commandProblems';

describe('when a command comes back refused', () => {
    it('should show the server messages exactly as they arrived', () => {
        // Already localized by the request-localization middleware, under the culture the language
        // toggle sends. Touching them here is how a Norwegian field gets an English sentence.
        expect(commandProblems(['Beløpet er større enn det som skyldes'], [])).toEqual([
            'Beløpet er større enn det som skyldes',
        ]);
    });

    it('should merge validation failures and exceptions into one list', () => {
        // The person reading does not care which pipe it came down.
        expect(commandProblems(['a'], ['b'])).toEqual(['a', 'b']);
    });

    it('should keep the validation failures first', () => {
        expect(commandProblems(['rule'], ['boom'])).toEqual(['rule', 'boom']);
    });

    it('should show the same message once', () => {
        expect(commandProblems(['a'], ['a'])).toEqual(['a']);
    });

    it('should drop blanks rather than render an empty error line', () => {
        expect(commandProblems(['', '   '], [''])).toEqual([]);
    });

    it('should be empty when nothing went wrong', () => {
        expect(commandProblems([], [])).toEqual([]);
    });
});

describe('when a refusal arrives with nothing to say', () => {
    it('should fall back so the control never fails silently', () => {
        // An unauthorized command puts its reason on a different field; a transport failure has
        // none. A button that stops spinning and says nothing is the worst of the three.
        expect(commandProblemsOrFallback([], [], 'That did not load')).toEqual([
            'That did not load',
        ]);
    });

    it('should not use the fallback when the server did say something', () => {
        expect(commandProblemsOrFallback(['real reason'], [], 'fallback')).toEqual(['real reason']);
    });
});
