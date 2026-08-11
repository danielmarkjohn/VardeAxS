import { describe, expect, it } from 'vitest';

import { gameFiguresFor } from '../familyPageState';

/*
 * ⚠ Guard specs, not coverage. Her card shows her name and her face, and NOTHING stands in for what
 * is gone — no "Turned off", no dash, no greyed figure, no empty cell. This screen is opened on an
 * always-on tablet in a kitchen the whole household walks through, so a caption naming her opt-out
 * broadcasts a private choice to everyone in the house, and declining is supposed to cost nothing.
 *
 * `any` is the part with teeth. A band that renders empty is a reserved space with nothing in it —
 * the drawn emptiness this screen refuses one level up — so a card with no game on it must not draw
 * the band at all. That is what lets the card's remaining two facts bottom-align with every
 * sibling's, and it is the difference between an absence that is structural and one that is
 * announced by a hole.
 */
describe('when a member has left the game', () => {
    const figures = gameFiguresFor({ showsLevels: false, showsStreak: false });

    it('should draw no level badge, bar or experience', () => {
        expect(figures.showsLevels).toBe(false);
    });

    it('should draw no streak', () => {
        expect(figures.showsStreak).toBe(false);
    });

    it('should not reserve a band for the figures that are gone', () => {
        expect(figures.any).toBe(false);
    });
});

describe('when a member is still in the game', () => {
    const figures = gameFiguresFor({ showsLevels: true, showsStreak: true });

    it('should draw everything she asked for', () => {
        expect(figures.showsLevels).toBe(true);
        expect(figures.showsStreak).toBe(true);
    });

    it('should draw the band that holds them', () => {
        expect(figures.any).toBe(true);
    });
});

describe('when a member has taken only one of the two', () => {
    /*
     * The case that used to leave a hole. Both figures sat in one four-cell grid whose second row
     * held the two household facts, so switching either one off left an empty half-cell with the
     * next fact wrapped up beside it. The band is now sized to what is in it.
     */
    it('should still draw the band for a member with levels but no streak', () => {
        // This is what `Presentation.Default` hands somebody who has never changed a setting.
        const figures = gameFiguresFor({ showsLevels: true, showsStreak: false });

        expect(figures.any).toBe(true);
        expect(figures.showsStreak).toBe(false);
    });

    it('should still draw the band for a member with a streak but no levels', () => {
        const figures = gameFiguresFor({ showsLevels: false, showsStreak: true });

        expect(figures.any).toBe(true);
        expect(figures.showsLevels).toBe(false);
    });
});
