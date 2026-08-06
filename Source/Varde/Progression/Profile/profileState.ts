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

/** What the `XpBar` needs, derived from a profile. */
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

/**
 * Whether the member has reached the level cap.
 *
 * Read off `progressThroughLevel` rather than by comparing the level to a copy of
 * `Levelling.MaxLevel`. Below the ceiling the fraction is `(total - floor) / span` with `total`
 * strictly under the next level's cost, so it is strictly under one; `Levelling.ProgressThroughLevel`
 * returns exactly one only at the cap. That makes a full bar an unambiguous signal the server
 * already sends — and it keeps the level curve's constants where they belong, which is the one
 * place that owns them.
 */
export const isAtMaxLevel = (profile: MemberProfile): boolean => profile.progressThroughLevel >= 1;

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
