#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household;
using Varde.Progression.Standing;

namespace Varde.Progression.Done.for_Recency.when_listing_what_a_member_has_done.given;

/// <summary>
/// A member who has been at it for a while: twenty chores done, one a day, oldest first.
/// </summary>
/// <remarks>
/// Built oldest first on purpose, because that is the order <c>[ChildrenFrom]</c> appends in and
/// therefore the order the read model really arrives in. A history seeded newest-first would let the
/// composition pass while doing nothing at all.
/// <para>
/// Every entry is titled with its own age in days, so a spec can name the row it expects without
/// arithmetic and a failure says which one turned up instead.
/// </para>
/// </remarks>
public abstract class a_member_with_a_long_history : Specification
{
    /// <summary>The day the list is composed as of.</summary>
    protected static readonly DateOnly Today = new(2026, 3, 14);

    /// <summary>The member whose history this is.</summary>
    protected readonly MemberId Emily = MemberId.New();

    /// <summary>
    /// One completion, dated a given number of days back.
    /// </summary>
    /// <param name="daysAgo">How long ago it was done.</param>
    /// <param name="experience">What it was worth in experience.</param>
    /// <param name="reward">What it paid.</param>
    /// <returns>The entry as the history holds it.</returns>
    protected static CompletionEntry Done(int daysAgo, int experience = 18, int reward = 0) =>
        new(
            CompletionId.New(),
            ChoreId.New(),
            $"{daysAgo} dager siden",
            Today.AddDays(-daysAgo),
            new ExperiencePoints(experience),
            new RewardAmount(reward),
            Level.Start);

    /// <summary>
    /// A history holding the entries given, in the order given.
    /// </summary>
    /// <param name="entries">What she has done, oldest first.</param>
    /// <returns>The read model to compose from.</returns>
    protected MemberCompletionLog History(params CompletionEntry[] entries) => new(Emily, entries);

    /// <summary>
    /// Twenty days of work, one chore a day, oldest first.
    /// </summary>
    /// <returns>The read model to compose from.</returns>
    protected MemberCompletionLog TwentyDaysOfWork() =>
        History([.. Enumerable.Range(0, 20).Reverse().Select(daysAgo => Done(daysAgo))]);
}
#endif
