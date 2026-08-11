import { describe, expect, it } from 'vitest';

import { choresCatalogGate } from '../../choresPageState';

describe('when deciding whether to draw the catalogue and the stream never delivered', () => {
    /*
     * ⚠ The measured defect: «Laster …» was still on /parent/chores at 45 seconds with the SSE hub
     * blocked. Waiting is the right answer early and the wrong answer for ever, which is the whole
     * reason the deadline exists.
     */
    it('should wait while the answer may still be coming', () => {
        expect(
            choresCatalogGate({ hasAnswered: false, hasChores: false, unreachable: false })
        ).toBe('waiting');
    });

    it('should stop waiting and say so once the deadline has passed', () => {
        expect(
            choresCatalogGate({ hasAnswered: false, hasChores: false, unreachable: true })
        ).toBe('noAnswer');
    });

    it('should draw a catalogue the household really has emptied', () => {
        expect(
            choresCatalogGate({ hasAnswered: true, hasChores: false, unreachable: false })
        ).toBe('catalogue');
    });

    it('should draw the catalogue once chores are in hand', () => {
        expect(
            choresCatalogGate({ hasAnswered: true, hasChores: true, unreachable: false })
        ).toBe('catalogue');
    });

    it('should keep chores it already holds rather than replacing them with a notice', () => {
        expect(
            choresCatalogGate({ hasAnswered: false, hasChores: true, unreachable: true })
        ).toBe('catalogue');
    });
});
