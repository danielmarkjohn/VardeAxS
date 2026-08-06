using Home.Chores;
using Home.Chores.Complete;
using Home.Household;
using Home.Household.Members.Add;

namespace Home.Progression.Standing;

/// <summary>
/// One chore a member completed, as it stands in their history.
/// </summary>
/// <param name="CompletionId">Identifies this completion.</param>
/// <param name="ChoreId">The chore that was done.</param>
/// <param name="Title">What the chore was called at the time.</param>
/// <param name="CompletedOn">The household-local date it was done on.</param>
/// <param name="ExperienceAwarded">The experience earned.</param>
/// <param name="RewardAwarded">The money earned.</param>
/// <param name="LevelAtCompletion">The level the member stood at.</param>
public record CompletionEntry(
    CompletionId CompletionId,
    ChoreId ChoreId,
    ChoreTitle Title,
    DateOnly CompletedOn,
    ExperiencePoints ExperienceAwarded,
    RewardAmount RewardAwarded,
    Level LevelAtCompletion);

/// <summary>
/// What a member has actually done: every chore completion, in full.
/// </summary>
/// <remarks>
/// <b>Do not merge this back into <see cref="MemberStanding"/>.</b> It was one read model, and the
/// merge is precisely what broke it: when the same event type feeds both a root-level
/// <c>[AddFrom&lt;T&gt;]</c> and a <c>[ChildrenFrom&lt;T&gt;]</c> on one model, the children clause
/// contributes nothing and the collection stays permanently empty while the root total projects
/// correctly. That is silent — nothing throws, nothing logs, the totals look right — and it disabled
/// the "already done today" rule in <c>CompleteValidator</c> entirely, which meant one chore could be
/// completed and paid for an unlimited number of times in a single day.
/// <para>
/// The conflict was checked for an escape and does not have one. Declaring the children property
/// before the <c>[AddFrom]</c> one makes no difference; nor does <c>identifiedBy</c>. <c>[Nested]</c>
/// does not apply — it maps a single nullable object, not a collection. Hand-authoring the
/// projection through the fluent <c>IProjectionFor&lt;T&gt;</c> with both a root
/// <c>.From&lt;ChoreCompleted&gt;(…​.Add(…))</c> and a <c>.Children(…)</c> reproduces the same empty
/// collection, while the identical fluent definition with the root <c>.Add</c> removed yields the
/// child correctly. So the suppression lives in the projection engine, below the attribute mapping,
/// and one read model cannot carry both.
/// </para>
/// <para>
/// Splitting is the better design regardless, which is why this is a fix rather than a workaround.
/// The totals and the history have different readers and different shapes — <see cref="Owed"/> and
/// <see cref="MemberStanding.CurrentLevel"/> never look at the log, and the board and the streak
/// never look at the totals — so a per-consumer read model is what the project asks for anyway.
/// </para>
/// </remarks>
/// <param name="Id">The member's id. The same key <see cref="MemberStanding"/> uses, so anything
/// holding one can fetch the other without a second lookup path.</param>
/// <param name="Completions">Every chore the member has completed.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record MemberCompletionLog(
    MemberId Id,
    [property: ChildrenFrom<ChoreCompleted>(key: nameof(ChoreCompleted.CompletionId))]
    IEnumerable<CompletionEntry> Completions)
{
    /// <summary>
    /// Whether the member already completed a given chore on a given day.
    /// </summary>
    /// <param name="choreId">The chore to check.</param>
    /// <param name="on">The day to check.</param>
    /// <returns>True when it is already done.</returns>
    public bool HasCompleted(ChoreId choreId, DateOnly on) =>
        Completions.Any(completion => completion.ChoreId == choreId && completion.CompletedOn == on);

    /// <summary>
    /// The number of consecutive days up to and including a given day on which the member completed
    /// at least one chore.
    /// </summary>
    /// <param name="upTo">The day to count back from.</param>
    /// <returns>The streak length, zero when nothing was done that day.</returns>
    /// <remarks>
    /// Counted back from the given day rather than stored, so it cannot drift. A streak that
    /// includes today only once something has been done today is the honest reading — otherwise the
    /// flame shows a number the member has not earned yet that morning.
    /// </remarks>
    public int StreakOn(DateOnly upTo)
    {
        var days = Completions.Select(completion => completion.CompletedOn).ToHashSet();
        var streak = 0;
        var day = upTo;
        while (days.Contains(day))
        {
            streak++;
            day = day.AddDays(-1);
        }

        return streak;
    }
}
