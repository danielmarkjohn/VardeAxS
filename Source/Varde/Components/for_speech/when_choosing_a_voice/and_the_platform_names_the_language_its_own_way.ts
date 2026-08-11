import { describe, expect, it } from 'vitest';

import { languageMatches, voiceFor } from '../../speech';

/*
 * Platforms disagree about what Norwegian is called. macOS ships `nb-NO`, some Android builds report
 * `no-NO`, a Nynorsk voice reports `nn-NO`, and underscores turn up instead of hyphens.
 *
 * `Strings.resolveBrowserLocale` already folds `nb`, `nn` and `no` together when reading the
 * browser's language list, and this is the same decision on the way out. A Nynorsk voice reading
 * Bokmål is a reader with an accent; no voice at all is a control that is not there.
 */
describe('when choosing a voice and the platform names the language its own way', () => {
    it('should read a bokmål voice as norwegian', () => {
        expect(languageMatches('nb-NO', 'nb-NO')).toBe(true);
    });

    it('should read a nynorsk voice as norwegian', () => {
        expect(languageMatches('nn-NO', 'nb-NO')).toBe(true);
    });

    it('should read the deprecated macrolanguage as norwegian', () => {
        expect(languageMatches('no-NO', 'nb-NO')).toBe(true);
    });

    it('should read a bare primary subtag as norwegian', () => {
        expect(languageMatches('nb', 'nb-NO')).toBe(true);
    });

    it('should read an underscored tag, which some platforms report', () => {
        expect(languageMatches('nb_NO', 'nb-NO')).toBe(true);
    });

    it('should not care about case', () => {
        expect(languageMatches('NB-no', 'nb-NO')).toBe(true);
    });

    it('should treat region as a preference rather than a requirement', () => {
        expect(languageMatches('en-GB', 'en')).toBe(true);
        expect(languageMatches('en-US', 'en')).toBe(true);
    });

    it('should not offer an english voice for norwegian', () => {
        expect(languageMatches('en-US', 'nb-NO')).toBe(false);
    });

    it('should not offer a norwegian voice for english', () => {
        // ⚠ The fold is one-directional on purpose. Norwegian wants any of the three; English wants
        // English, and «nn» is not a near-miss for it.
        expect(languageMatches('nn-NO', 'en')).toBe(false);
    });

    it('should not be fooled by a tag that merely starts with the same letters', () => {
        expect(languageMatches('nl-NL', 'nb-NO')).toBe(false);
        expect(languageMatches('nb-NO', 'nl')).toBe(false);
    });

    it('should take the first voice that will do, in the order the platform listed them', () => {
        const voices = [{ lang: 'en-US' }, { lang: 'nn-NO' }, { lang: 'nb-NO' }];

        expect(voiceFor(voices, 'nb-NO')).toBe(voices[1]);
    });
});
