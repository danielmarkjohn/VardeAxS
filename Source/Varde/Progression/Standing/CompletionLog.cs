using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household;
using Varde.Household.Members.Add;

namespace Varde.Progression.Standing;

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
/// <b>Do not merge this back into <see cref="MemberStanding"/>.</b> It used to live there, and that
/// is what broke it: when one event type feeds both a root-level <c>[AddFrom&lt;T&gt;]</c> and a
/// <c>[ChildrenFrom&lt;T&gt;]</c> on the same model, the children clause contributes nothing — the
/// collection stays empty while the root total projects correctly. Nothing throws and the totals look
/// right, which is why it went unnoticed; what it cost was the "already done today" rule in
/// <c>CompleteValidator</c>, the rule that stops one chore being completed and paid out over and over
/// in a single day.
/// <para>
/// Be precise about where that failure lives, because it decides whether this split may ever be
/// undone. Reproduced under the in-process read model harness four ways: the attributes as written;
/// the children property declared before the <c>[AddFrom]</c> one; and a hand-authored fluent
/// <c>IProjectionFor&lt;T&gt;</c> carrying both a root <c>.From&lt;ChoreCompleted&gt;(….Add(…))</c> and
/// a <c>.Children(…)</c> — all three yield zero children, while the identical fluent definition with
/// the root <c>.Add</c> removed yields the child correctly. <c>[Nested]</c> is not an escape either;
/// it maps a single nullable object, not a collection. Reading the engine, the harness resolves one
/// key from the <i>root</i> projection and reuses it for every child, so the child's key arrives
/// without the array indexer it needs and the add is dropped; the kernel's own dispatch re-resolves
/// per child and so may well be unaffected in production. That last part is a code-reading claim,
/// not something verified here — and the kernel carries an explicit TODO that only one key resolver
/// can exist per event type per projection, child projections included, so it is thin ice either way.
/// </para>
/// <para>
/// Which is the point: whether or not production would have got away with it, a money-affecting rule
/// that no spec can cover is not a rule anyone can rely on. Split, it is provable — see
/// <c>when_completing_a_chore/and_the_same_chore_is_completed_twice_in_one_day</c>, which drives the
/// command off real events rather than a seeded read model and would go red the moment these two are
/// recombined.
/// </para>
/// <para>
/// Splitting is the better design regardless, which is why this is a fix rather than a workaround.
/// The totals and the history have different readers and different shapes —
/// <see cref="MemberStanding.Owed"/> and <see cref="MemberStanding.CurrentLevel"/> never look at the
/// log, and the board and the streak never look at the totals — so a per-consumer read model is what
/// the project asks for anyway.
/// </para>
/// </remarks>
/// <param name="Id">The member's id. The same key <see cref="MemberStanding"/> uses, so anything
/// holding one can fetch the other without a second lookup path.</param>
/// <param name="Completions">Every chore the member has completed.</param>
/// <remarks>
/// No document exists until the first completion. A member joining changes no property on this
/// child-only model, and Chronicle deliberately does not persist an untouched empty collection.
/// Callers therefore treat a missing log as an empty history rather than requiring a shell document.
/// </remarks>
[ReadModel]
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
