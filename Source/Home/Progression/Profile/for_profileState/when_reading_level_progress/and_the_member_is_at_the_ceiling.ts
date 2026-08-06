import { describe, expect, it } from 'vitest';

import { isAtMaxLevel, levelProgressOf, maxLevel } from '../../profileState';
import { aProfile } from '../given/profiles';

/*
 * The curve in `Levelling` has no cap in the formula, only in `LevelFor`, so a profile at the top
 * still carries a non-zero `experienceForNextLevel`. Left alone, the bar would promise a level 51
 * that does not exist and can never arrive.
 */
describe('when reading level progress and the member is at the ceiling', () => {
    const profile = aProfile({
        level: maxLevel,
        experienceIntoLevel: 40,
        experienceForNextLevel: 824,
        progressThroughLevel: 1,
    });

    it('should recognise the ceiling', () => {
        expect(isAtMaxLevel(profile)).toBe(true);
    });

    it('should stop promising a next level', () => {
        expect(levelProgressOf(profile).xpToNextLevel).toBe(0);
    });

    it('should tell the bar to draw itself full and still', () => {
        expect(levelProgressOf(profile).atMaxLevel).toBe(true);
    });
});
