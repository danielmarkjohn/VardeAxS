namespace Varde.Progression;

/// <summary>
/// The experience curve: how much work a level costs, and what level a total of experience buys.
/// </summary>
/// <remarks>
/// Pure arithmetic with no dependencies, so it is specified directly rather than through the event
/// store.
/// <para>
/// The curve is <c>total(L) = 40(L-1) + 8(L-1)²</c>, chosen so the <i>marginal</i> cost of a level
/// is linear: each level costs exactly 16 experience more than the one before. That matters most at
/// the very first step. A pure power curve makes level 2 cost 83% more than level 1 — the steepest
/// relative wall a child ever meets, hit on day two. This one makes it 33%, and every later step
/// gentler still.
/// </para>
/// <para>
/// Tuned around chores worth about twenty points each: level 2 on the first evening, so the first
/// day's work visibly counts. Pace still matters — after twelve weeks, two, three or four chores a
/// day place a member at roughly levels 19, 23 or 27 respectively. Nothing compresses those paths;
/// D1 removed experience decay.
/// </para>
/// <para>
/// Three constants with orthogonal effects: <see cref="BaseCost"/> sets the early pace,
/// <see cref="Steepness"/> sets how fast it decelerates, and <see cref="MaxLevel"/> caps it.
/// </para>
/// </remarks>
public static class Levelling
{
    /// <summary>The linear term — what the first level costs, and the early pace.</summary>
    public const int BaseCost = 40;

    /// <summary>The quadratic term — how fast each level outpaces the last.</summary>
    public const int Steepness = 8;

    /// <summary>
    /// The highest level the curve defines. Reaching it is meant to take a long time, not to be a
    /// wall a child actually hits.
    /// </summary>
    public const int MaxLevel = 50;

    /// <summary>
    /// Total experience a member must have accumulated to stand at a given level.
    /// </summary>
    /// <param name="level">The level to price.</param>
    /// <returns>The cumulative experience needed.</returns>
    public static ExperiencePoints TotalExperienceForLevel(Level level)
    {
        if (level.Value <= Level.Start.Value)
        {
            return ExperiencePoints.None;
        }

        var steps = level.Value - 1;
        return new ExperiencePoints((BaseCost * steps) + (Steepness * steps * steps));
    }

    /// <summary>
    /// The level a total of experience places a member at.
    /// </summary>
    /// <param name="total">The member's accumulated experience.</param>
    /// <returns>The level reached.</returns>
    public static Level LevelFor(ExperiencePoints total)
    {
        if (total.Value <= 0)
        {
            return Level.Start;
        }

        // Invert the quadratic directly rather than walking the curve:
        // steps = (-base + sqrt(base² + 4·steepness·total)) / (2·steepness).
        var discriminant = (BaseCost * BaseCost) + (4.0 * Steepness * total.Value);
        var steps = (int)Math.Floor((-BaseCost + Math.Sqrt(discriminant)) / (2.0 * Steepness));
        var level = Math.Clamp(steps + 1, Level.Start.Value, MaxLevel);

        // Floating-point rounding can leave the estimate a level either side of the threshold it
        // belongs on, so settle it against the authoritative cost.
        while (level < MaxLevel && total.Value >= TotalExperienceForLevel(new Level(level + 1)).Value)
        {
            level++;
        }

        while (level > Level.Start.Value && total.Value < TotalExperienceForLevel(new Level(level)).Value)
        {
            level--;
        }

        return new Level(level);
    }

    /// <summary>
    /// How far a member is through their current level, as a fraction between zero and one.
    /// </summary>
    /// <param name="total">The member's accumulated experience.</param>
    /// <returns>Progress towards the next level, or one at the maximum level.</returns>
    /// <remarks>
    /// What the progress bar renders. Computed rather than stored: it is a view of the total, not an
    /// independent fact, so projecting it would create a second thing to keep in step with the first.
    /// </remarks>
    public static double ProgressThroughLevel(ExperiencePoints total)
    {
        var level = LevelFor(total);
        if (level.Value >= MaxLevel)
        {
            return 1;
        }

        var floor = TotalExperienceForLevel(level).Value;
        var ceiling = TotalExperienceForLevel(new Level(level.Value + 1)).Value;
        var span = ceiling - floor;

        return span <= 0 ? 1 : Math.Clamp((double)(total.Value - floor) / span, 0, 1);
    }

    /// <summary>
    /// Experience still owed before the next level.
    /// </summary>
    /// <param name="total">The member's accumulated experience.</param>
    /// <returns>The remaining experience, or zero at the maximum level.</returns>
    public static ExperiencePoints ExperienceToNextLevel(ExperiencePoints total)
    {
        var level = LevelFor(total);
        if (level.Value >= MaxLevel)
        {
            return ExperiencePoints.None;
        }

        var ceiling = TotalExperienceForLevel(new Level(level.Value + 1)).Value;
        return new ExperiencePoints(Math.Max(0, ceiling - total.Value));
    }
}
