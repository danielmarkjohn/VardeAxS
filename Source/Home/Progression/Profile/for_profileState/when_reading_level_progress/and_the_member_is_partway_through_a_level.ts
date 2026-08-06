import { describe, expect, it } from 'vitest';

import { experienceToNextLevel, hasLoaded, levelProgressOf } from '../../profileState';
import { aProfile } from '../given/profiles';

describe('when reading level progress and the member is partway through a level', () => {
    const profile = aProfile({ level: 6, experienceIntoLevel: 60, experienceForNextLevel: 240 });

    it('should report what is LEFT of the level rather than the whole of it', () => {
        // `experienceForNextLevel` is the span of the level, not the remainder — see Profile.cs.
        expect(experienceToNextLevel(profile)).toBe(180);
    });

    it('should hand the bar the level it is filling', () => {
        expect(levelProgressOf(profile).level).toBe(6);
    });

    it('should pass the server-computed fraction straight through', () => {
        expect(levelProgressOf(profile).progress).toBe(0.25);
    });

    it('should not claim the ceiling', () => {
        expect(levelProgressOf(profile).atMaxLevel).toBe(false);
    });

    it('should treat a level of one as loaded, because a new member starts there', () => {
        expect(hasLoaded(aProfile({ level: 1 }))).toBe(true);
    });

    it('should treat the query default as not loaded', () => {
        // Every generated query hands back `{}` before it answers.
        expect(hasLoaded({} as never)).toBe(false);
        expect(hasLoaded(undefined)).toBe(false);
    });
});
