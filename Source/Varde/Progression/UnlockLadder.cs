using Varde.Chores;

namespace Varde.Progression;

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
    /// Whether a member standing at a given level can see and take a chore, when levels are in play
    /// for them.
    /// </summary>
    /// <param name="level">The member's level.</param>
    /// <param name="unlocksAt">The level the chore unlocks at.</param>
    /// <returns>True when the chore is available.</returns>
    /// <remarks>
    /// The two-argument form assumes the member is in the levelling game. Any caller composing a
    /// board, a showcase or anything else a member actually looks at must use the three-argument
    /// overload and pass that member's <c>ShowLevels</c> preference, or a member who has left the
    /// game stays locked out of work by a ladder they are no longer climbing.
    /// </remarks>
    public static bool IsUnlocked(Level level, Level unlocksAt) => level.Value >= unlocksAt.Value;

    /// <summary>
    /// Whether a member can see and take a chore, given whether levels are in play for them at all.
    /// </summary>
    /// <param name="level">The member's level.</param>
    /// <param name="unlocksAt">The level the chore unlocks at.</param>
    /// <param name="levelsInPlay">
    /// The member's <c>ShowLevels</c> preference. False means they have left the levelling game.
    /// </param>
    /// <returns>True when the chore is available, and always true when levels are not in play.</returns>
    /// <remarks>
    /// <b>Turning levels off unlocks everything, and that is the point rather than a side effect.</b>
    /// A member who switches the game off must not thereby be locked out of work: if the ladder still
    /// gated their board, the switch would mean "hide the game" rather than "leave the game", and
    /// only the second is a real opt-out. Without a real opt-out the points are not a record of what
    /// happened, they are the terms of participating in the household — and a member who finds them
    /// stressful has no exit that is not "stop participating".
    /// <para>
    /// Nothing is lost by it. Experience still accumulates on <c>MemberStanding</c>, the level is
    /// still computed from it, and switching levels back on restores the exact level the member would
    /// have had. It is also the escape hatch for the one real cost of the ladder: after a long
    /// absence the ladder leaves a board smaller than the person's actual capability, and this is how
    /// they get their work back without a conversation about it.
    /// </para>
    /// <para>
    /// <b>The rule lives here rather than in the frontend deliberately.</b> A rule enforced only in
    /// the UI is one new caller away from being wrong, and this one decides what work a person is
    /// allowed to be paid for.
    /// </para>
    /// </remarks>
    public static bool IsUnlocked(Level level, Level unlocksAt, bool levelsInPlay) =>
        !levelsInPlay || IsUnlocked(level, unlocksAt);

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
    /// How many levels a member still needs before a chore unlocks, given whether levels are in play
    /// for them at all.
    /// </summary>
    /// <param name="level">The member's level.</param>
    /// <param name="unlocksAt">The level the chore unlocks at.</param>
    /// <param name="levelsInPlay">
    /// The member's <c>ShowLevels</c> preference. False means they have left the levelling game.
    /// </param>
    /// <returns>The number of levels remaining, and always zero when levels are not in play.</returns>
    /// <remarks>
    /// Zero rather than the true distance, because for a member who has left the game there is no
    /// distance: the chore is open. Sending the real number would put "3 levels away" back on a
    /// screen belonging to somebody who switched levels off precisely so that nothing would measure
    /// the gap between where they are and where the app thinks they should be.
    /// </remarks>
    public static int LevelsUntilUnlocked(Level level, Level unlocksAt, bool levelsInPlay) =>
        levelsInPlay ? LevelsUntilUnlocked(level, unlocksAt) : 0;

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
