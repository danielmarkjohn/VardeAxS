using Home.Chores;

namespace Home.Progression;

/// <summary>
/// What a member's level changes: which work is available to them, never what that work is worth.
/// </summary>
/// <remarks>
/// This replaces a diminishing-returns model, deliberately, and the reason is worth keeping.
/// <para>
/// The obvious way to build RPG-style progression into chores is to pay less for a chore as the
/// member outgrows it — low-level monsters give less gold. But that analogy only holds because an
/// RPG gives you dragons to fight instead. A seven-year-old has no dragon: she cannot level out of
/// easy chores by taking on harder ones that do not exist, so decay becomes a treadmill with no
/// exit, and she experiences months of pay cuts for getting better at her job. That is the inverse
/// of how competence works everywhere else.
/// </para>
/// <para>
/// So levels gate <i>availability</i> instead. A chore always pays exactly what it says; climbing a
/// level makes new, better-paid work appear. The progression beat is a reveal rather than a
/// deduction, which is the stronger moment anyway — and the household's weekly spend is bounded by
/// construction, because it is the sum of the jobs a parent has actually published.
/// </para>
/// <para>
/// A suggested ladder, which is guidance for whoever writes the chores rather than anything the code
/// enforces:
/// <list type="bullet">
/// <item><description>level 1 — sortere sokker, around 5 kr</description></item>
/// <item><description>level 5 — støvsuge stua, around 10 kr</description></item>
/// <item><description>level 10 — vaske bilen, around 15 kr</description></item>
/// <item><description>level 15 — helgevask av badet, around 25 kr</description></item>
/// </list>
/// </para>
/// </remarks>
public static class UnlockLadder
{
    /// <summary>
    /// Whether a member standing at a given level can see and take a chore.
    /// </summary>
    /// <param name="level">The member's level.</param>
    /// <param name="unlocksAt">The level the chore unlocks at.</param>
    /// <returns>True when the chore is available.</returns>
    public static bool IsUnlocked(Level level, Level unlocksAt) => level.Value >= unlocksAt.Value;

    /// <summary>
    /// How many levels a member still needs before a chore unlocks.
    /// </summary>
    /// <param name="level">The member's level.</param>
    /// <param name="unlocksAt">The level the chore unlocks at.</param>
    /// <returns>The number of levels remaining, zero when already unlocked.</returns>
    /// <remarks>
    /// Shown on the board as a locked teaser. Seeing what is coming is most of the motivation the
    /// ladder provides — a lock nobody knows about motivates nobody.
    /// </remarks>
    public static int LevelsUntilUnlocked(Level level, Level unlocksAt) =>
        Math.Max(0, unlocksAt.Value - level.Value);

    /// <summary>
    /// What a chore pays the member who completes it.
    /// </summary>
    /// <param name="kind">Whether the chore is a duty or a paid job.</param>
    /// <param name="reward">The chore's stated reward.</param>
    /// <returns>The money earned — always nothing for a duty.</returns>
    /// <remarks>
    /// The single place the plikt/oppdrag rule turns into a number. A duty pays nothing here even if
    /// a reward somehow reached the definition, so the invariant holds at the point of payment and
    /// not only at the point of definition.
    /// </remarks>
    public static RewardAmount RewardFor(ChoreKind kind, RewardAmount reward) =>
        kind == ChoreKind.Oppdrag ? reward : RewardAmount.Nothing;
}
