import { describe, expect, it } from 'vitest';

import { packPresentation, unpackPresentation } from '../../memberPresentationState';

/*
 * The cache exists to remove one frame: the preferences are a query, so they land after first paint,
 * and without a cached answer a member who asked for the low-stimulus palette gets a flash of full
 * chroma every time the tablet wakes.
 *
 * ⚠ Which is exactly why an unreadable entry must answer "not known yet" and never a default. A
 * default here would paint the app from a guess that nothing ever corrects, because a guess and an
 * answer are indistinguishable once they are both in a variable — and the query answering a moment
 * later would be indistinguishable from the guess having been right.
 */
describe('when remembering a presentation between wakes and what was stored is not recognised', () => {
    const quietest = {
        celebration: 'still',
        reduceMotion: true,
        lowStimulus: true,
        look: 'rose',
    } as const;

    it('should read back exactly what it wrote', () => {
        expect(unpackPresentation(packPresentation(quietest))).toEqual(quietest);
    });

    it('should know nothing when the member has never been on this device', () => {
        expect(unpackPresentation(undefined)).toBeUndefined();
    });

    it('should know nothing when the entry is empty', () => {
        expect(unpackPresentation('')).toBeUndefined();
    });

    it('should know nothing when an older build wrote a tier this one has never heard of', () => {
        expect(unpackPresentation('boisterous|reduced|standard|rose')).toBeUndefined();
    });

    it('should know nothing when the entry is missing a field', () => {
        expect(unpackPresentation('quiet|reduced')).toBeUndefined();
    });

    /*
     * The upgrade case, and the reason it refuses rather than defaults. Every entry written before
     * looks existed has three words, so on the first wake after an upgrade every member on the
     * household has one of these. Defaulting the missing word to Blåbær would paint the wrong accent
     * on the first frame for anybody who had chosen otherwise — and it would look exactly like an
     * answer, so nothing downstream could tell it from the real one. Refusing costs one flash and is
     * honest about knowing nothing.
     */
    it('should know nothing when the entry predates looks', () => {
        expect(unpackPresentation('quiet|reduced|lowStimulus')).toBeUndefined();
    });

    it('should know nothing when a newer build wrote a look this one has never heard of', () => {
        expect(unpackPresentation('quiet|reduced|standard|chartreuse')).toBeUndefined();
    });

    it('should know nothing when the entry belongs to something else entirely', () => {
        expect(unpackPresentation('{"theme":"dark"}')).toBeUndefined();
    });
});
