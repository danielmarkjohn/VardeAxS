using Varde.Chores;
using Varde.Household;
using Varde.Household.Members.Listing;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Promises;

namespace Varde.Rewards.Queue;

/// <summary>
/// One chore a member has been credited for but not yet paid for.
/// </summary>
/// <param name="Title">What the chore was called.</param>
/// <param name="CompletedOn">The day it was done.</param>
/// <param name="Reward">What it earned.</param>
public record UnsettledCompletion(ChoreTitle Title, DateOnly CompletedOn, RewardAmount Reward);

/// <summary>One claimed experience or savings goal the household still has to fulfill.</summary>
/// <param name="ClaimId">Identifies the particular claim.</param>
/// <param name="Title">What was promised.</param>
/// <param name="Kind">What kind of promise it is.</param>
/// <param name="ClaimedOn">When the member chose it.</param>
public record OutstandingPromise(
    ClaimId ClaimId,
    RewardTitle Title,
    RewardKind Kind,
    DateOnly ClaimedOn);

/// <summary>
/// What a parent owes one member, and what it is made up of.
/// </summary>
/// <remarks>
/// The follow-up list the whole reward loop hinges on. The app deliberately does not move money, so
/// this queue is the only thing standing between a child earning something and actually receiving
/// it — if it is not in front of a parent, the promise quietly breaks, which is worse for trust
/// than not having promised.
/// <para>
/// The breakdown is reconstructed by walking the member's completions oldest-first and skipping
/// what has already been settled. Settlement is recorded as an amount rather than as a list of
/// chores, because a parent hands over coins, not line items — so the queue works out which
/// completions those coins covered rather than pretending the parent chose.
/// </para>
/// </remarks>
/// <param name="MemberId">The member owed.</param>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The member's picture.</param>
/// <param name="Owed">The outstanding balance.</param>
/// <param name="OldestUnsettledOn">The day of the oldest chore still unpaid.</param>
/// <param name="Unsettled">The completions making up the balance, oldest first.</param>
/// <param name="Promises">Claimed experiences or savings goals not yet fulfilled.</param>
[ReadModel]
public record PayoutQueueEntry(
    MemberId MemberId,
    DisplayName Name,
    Avatar Avatar,
    RewardAmount Owed,
    DateOnly OldestUnsettledOn,
    IEnumerable<UnsettledCompletion> Unsettled,
    IEnumerable<OutstandingPromise> Promises)
{
    /// <summary>
    /// Everyone a parent currently owes money, in role and then name order.
    /// </summary>
    /// <param name="readModels">Reads members and their standings.</param>
    /// <returns>One entry per member with an outstanding balance.</returns>
    /// <remarks>
    /// Parents only. A child seeing the household's whole payout ledger turns the reward loop into a
    /// comparison between siblings, which is the failure mode this design is most exposed to.
    /// <para>
    /// <b>The order is role, then name — the same rule <c>MemberProfile.Everyone</c> uses, and for the
    /// same reason.</b> This list used to come back longest-waiting first, which was defensible while
    /// a parent settled one member at a time: the queue was a worklist and the oldest broken promise
    /// belonged at the top. It stopped being defensible once the whole household is on screen at once
    /// under a single confirm. A vertical order over four children, derived from something the app
    /// measured about each of them, is a ranking whatever the sort key is called — and "who has been
    /// made to wait longest" is a particularly unkind one, because the person it ranks worst is the
    /// child who has been let down most.
    /// </para>
    /// <para>
    /// Role and name rank nobody: the order says nothing about anyone's standing and does not change
    /// from one week to the next, which is also the only order a parent can navigate from memory. The
    /// wait itself is not lost — <see cref="OldestUnsettledOn"/> still travels on every entry, and the
    /// screen prints it per member. Stating a fact about one person's own queue is not the same act as
    /// arranging four people by it. <b>Never sort this by amount owed</b>; that is the leaderboard the
    /// product decision on comparisons exists to forbid.
    /// </para>
    /// <para>
    /// ⚠️ <b>The arithmetic lives on <c>Arrears</c> rather than on this type, and that is
    /// load-bearing rather than tidiness</b> — see the remarks there before moving it back.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<PayoutQueueEntry>> Outstanding(IReadModels readModels)
    {
        var standings = (await readModels.GetInstances<MemberStanding>())
            .ToDictionary(standing => standing.Id);

        // The balance and the completions it is made of are two read models — see
        // MemberCompletionLog for why they cannot be one. The balance decides who appears in the
        // queue; the log only explains the number, so a member whose log has not caught up still
        // gets chased for the right amount, just without the breakdown.
        var completionLogs = (await readModels.GetInstances<MemberCompletionLog>())
            .ToDictionary(completionLog => completionLog.Id);

        var claimLogs = (await readModels.GetInstances<MemberClaimLog>())
            .ToDictionary(claimLog => claimLog.Id);

        // Driven from the members rather than from the standings, so the ordering is the household's
        // own — the same expression MemberProfile.Everyone sorts by — rather than a property of the
        // debts. A standing with no member behind it, and a member the projection has not given a
        // standing yet, are both simply absent, exactly as they were before.
        return
        [
            .. (await readModels.GetInstances<Member>())
                .OrderBy(member => member.Role)
                .ThenBy(member => member.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Select(member => (
                    Member: member,
                    Standing: standings.GetValueOrDefault(member.Id),
                    CompletionLog: completionLogs.GetValueOrDefault(member.Id),
                    Promises: PromiseQueue.Outstanding(claimLogs.GetValueOrDefault(member.Id))))
                .Where(pair => pair.Standing?.Owed().Value > 0 || pair.Promises.Count > 0)
                .Select(pair => Arrears.For(
                    pair.Member,
                    pair.Standing,
                    pair.CompletionLog,
                    pair.Promises))
        ];
    }
}

/// <summary>
/// Works out what one member is still owed, and which chores that money is for.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than two private statics on <see cref="PayoutQueueEntry"/>, and the
/// reason is authorization rather than taste.</b> Arc publishes a static method on a read model as an
/// HTTP query, keyed off its return shape, and <see langword="private"/> does not opt out — it only
/// hides the method from C# callers. While these two sat on the read model the Release build emitted
/// <c>/api/rewards/queue/compose</c> and <c>/api/rewards/queue/unsettled-from</c> into the generated
/// proxy, each with an <b>empty roles array</b>, beside an <c>Outstanding</c> restricted to parents
/// precisely so that a child cannot read the household's whole ledger. The restriction on the one
/// method everybody looks at was standing next to two unrestricted doors into the same data.
/// <para>
/// Making them local functions inside <c>Outstanding</c> does <b>not</b> fix it and looks like it
/// does: the compiler lowers a static local function to a private static method on the same type, so
/// the generator still finds them and emits classes named <c>&lt;Outstanding&gt;g__Compose|27_0</c> —
/// which is not even valid TypeScript, so that attempt at least fails loudly. Only moving them off the
/// read-model type removes them from the wire. <b>Do not fold them back in.</b>
/// </para>
/// </remarks>
public static class Arrears
{
    /// <summary>
    /// One member's line in the payout queue.
    /// </summary>
    /// <param name="member">Who is owed.</param>
    /// <param name="standing">Their totals, or null while that projection catches up.</param>
    /// <param name="completionLog">Their completion history, or null when the projection has not
    /// caught up.</param>
    /// <param name="promises">Their outstanding non-cash claims.</param>
    /// <returns>What they are owed and what it is made of.</returns>
    public static PayoutQueueEntry For(
        Member member,
        MemberStanding? standing,
        MemberCompletionLog? completionLog,
        IReadOnlyList<OutstandingPromise> promises)
    {
        var unsettled = standing is null ? [] : Unsettled(standing, completionLog);

        return new PayoutQueueEntry(
            member.Id,
            member.Name,
            member.Avatar,
            standing?.Owed() ?? RewardAmount.Nothing,
            unsettled.Count == 0 ? DateOnly.MinValue : unsettled[0].CompletedOn,
            unsettled,
            promises);
    }

    /// <summary>
    /// The chores a member has been credited for and not yet paid for, oldest first.
    /// </summary>
    /// <param name="standing">Their totals.</param>
    /// <param name="completionLog">Their completion history, or null when the projection has not
    /// caught up.</param>
    /// <returns>The completions still owed for, each for whatever part of it is still owed.</returns>
    public static IReadOnlyList<UnsettledCompletion> Unsettled(
        MemberStanding standing,
        MemberCompletionLog? completionLog)
    {
        // Settled money covers the oldest completions first, so the remainder is the tail of the
        // history. A partial settlement can land mid-completion; that completion stays in the queue
        // for whatever part of it is still owed rather than disappearing whole.
        //
        // Rewards claimed off the catalogue cover completions the same way coins do — the treat was
        // the payment — so they are counted here too. Leaving them out would print line items that
        // add up to more than the balance they are meant to explain.
        var remainingCovered = standing.TotalPaidOut.Value + standing.TotalClaimed.Value;
        var unsettled = new List<UnsettledCompletion>();

        foreach (var completion in (completionLog?.Completions ?? [])
            .Where(completion => completion.RewardAwarded.Value > 0)
            .OrderBy(completion => completion.CompletedOn))
        {
            if (remainingCovered >= completion.RewardAwarded.Value)
            {
                remainingCovered -= completion.RewardAwarded.Value;
                continue;
            }

            unsettled.Add(new UnsettledCompletion(
                completion.Title,
                completion.CompletedOn,
                new RewardAmount(completion.RewardAwarded.Value - remainingCovered)));
            remainingCovered = 0;
        }

        return unsettled;
    }
}

/// <summary>Finds the non-cash claims that still represent promises.</summary>
public static class PromiseQueue
{
    /// <summary>Gets outstanding promises in the order they were made.</summary>
    /// <param name="claimLog">The member's claim history, absent before their first claim.</param>
    /// <returns>Every unfulfilled experience or savings goal.</returns>
    public static IReadOnlyList<OutstandingPromise> Outstanding(MemberClaimLog? claimLog) =>
        [
            .. (claimLog?.All() ?? [])
                .Where(claim =>
                    claim.Kind != RewardKind.Cash &&
                    claim.GrantedOn == DateOnly.MinValue)
                .OrderBy(claim => claim.ClaimedOn)
                .ThenBy(claim => claim.ClaimId.Value)
                .Select(claim => new OutstandingPromise(
                    claim.ClaimId,
                    claim.Title,
                    claim.Kind,
                    claim.ClaimedOn))
        ];
}
