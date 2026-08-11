import { describe, expect, it } from 'vitest';

import { firstProbeDelayMs, longestProbeDelayMs, nextProbeDelayMs } from '../../identityApi';

/*
 * The schedule behind the one screen in this app that re-asks on its own. Two things have to be
 * true at once and they pull in opposite directions, which is why the rule is here rather than
 * inline in the provider where neither could be specified.
 *
 * It must come back quickly, because the measured outage — an event store between connections — was
 * about two seconds, and every second past it is a household looking at an error screen for no
 * reason. And it must stop coming back quickly, because a server that is trying to reconnect should
 * not be answering a request every second while it does.
 *
 * ⚠ It must also never stop. The screen this backs is a wall tablet in a kitchen that nobody
 * touches until morning; a schedule that gives up is the original defect on a longer fuse.
 */
describe('when scheduling another attempt and the house keeps not answering', () => {
    it('should come back within a second of the first failure', () => {
        expect(nextProbeDelayMs(1)).toBe(firstProbeDelayMs);
    });

    it('should back off rather than ask at the same rate for ever', () => {
        expect(nextProbeDelayMs(2)).toBeGreaterThan(nextProbeDelayMs(1));
        expect(nextProbeDelayMs(3)).toBeGreaterThan(nextProbeDelayMs(2));
        expect(nextProbeDelayMs(4)).toBeGreaterThan(nextProbeDelayMs(3));
    });

    it('should cover a two-second reconnect inside the first two attempts', () => {
        expect(nextProbeDelayMs(1) + nextProbeDelayMs(2)).toBeLessThanOrEqual(4_000);
    });

    it('should settle on a ceiling rather than climbing without limit', () => {
        expect(nextProbeDelayMs(9)).toBe(longestProbeDelayMs);
        expect(nextProbeDelayMs(500)).toBe(longestProbeDelayMs);
    });

    it('should keep asking however long the outage lasts', () => {
        expect(Number.isFinite(nextProbeDelayMs(10_000))).toBe(true);
    });

    /* A tap resets the counter, so the provider asks for a delay for a failure that has not
     * happened yet. It must not answer with zero — that is a loop with no wait in it. */
    it('should still wait when nothing has failed yet', () => {
        expect(nextProbeDelayMs(0)).toBe(firstProbeDelayMs);
    });
});
