/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Reading a `MemberProfile` the way the XP bar and the level badge need it.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Two screens draw the same bar — the board header and the progress screen — and both need the same
 * three derivations off the profile. They live here rather than in either screen so the bar cannot
 * say one thing in the header and another two taps later.
 */

import type { MemberProfile } from './Profile';

/**
 * The highest level the curve defines. Mirrors `Levelling.MaxLevel`.
 *
 * Duplicated from the backend deliberately, and it is the ONLY number here that is: the profile
 * carries no "is this the top" flag, and `experienceForNextLevel` keeps growing past level 50
 * because the formula has no cap in it. Without this constant the bar at the ceiling would show a
 * next level that can never be reached.
 */
export const maxLevel = 50;

/** What the {@link XpBar} needs, derived from a profile. */
export interface LevelProgress {
    /** The level currently reached. */
    level: number;
    /** How far through it, zero to one. */
    progress: number;
    /** Experience still owed before the next level. Zero at the ceiling. */
    xpToNextLevel: number;
    /** The member is at the level cap: the bar is full and there is nothing above it. */
    atMaxLevel: boolean;
}

/** Whether the member has reached the level cap. */
export const isAtMaxLevel = (profile: MemberProfile): boolean => profile.level >= maxLevel;

/**
 * Experience still to earn before the next level.
 *
 * `experienceForNextLevel` is the SPAN of the current level, not what is left of it — see
 * `Profile.cs`, which composes it as `cost(level + 1) - cost(level)`. Subtracting what is already
 * banked into the level is what turns it into the number the caption promises: "180 xp to level 7".
 */
export const experienceToNextLevel = (profile: MemberProfile): number =>
    isAtMaxLevel(profile) ? 0 : Math.max(0, profile.experienceForNextLevel - profile.experienceIntoLevel);

/**
 * Everything the XP bar needs, in one read.
 * @param profile The member's standing.
 * @returns The level, the fraction, the remaining experience and whether this is the ceiling.
 */
export const levelProgressOf = (profile: MemberProfile): LevelProgress => ({
    level: profile.level,
    progress: profile.progressThroughLevel,
    xpToNextLevel: experienceToNextLevel(profile),
    atMaxLevel: isAtMaxLevel(profile),
});

/**
 * Whether a profile has actually loaded.
 *
 * The generated query's `defaultValue` is `{}`, so the first render of every screen gets a profile
 * whose every field is `undefined`. `level` is the honest probe: it is `1` for a brand-new member
 * and never zero, so a falsy level means "the query has not answered yet" and never "this member
 * has not started".
 */
export const hasLoaded = (profile: MemberProfile | undefined): profile is MemberProfile =>
    Boolean(profile) && typeof profile?.level === 'number';
