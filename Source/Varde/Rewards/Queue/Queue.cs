using Varde.Chores;
using Varde.Household;
using Varde.Household.Members.Listing;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Rewards.Queue;

/// <summary>
/// One chore a member has been credited for but not yet paid for.
/// </summary>
/// <param name="Title">What the chore was called.</param>
/// <param name="CompletedOn">The day it was done.</param>
/// <param name="Reward">What it earned.</param>
public record UnsettledCompletion(ChoreTitle Title, DateOnly CompletedOn, RewardAmount Reward);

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
[ReadModel]
public record PayoutQueueEntry(
    MemberId MemberId,
    DisplayName Name,
    Avatar Avatar,
    RewardAmount Owed,
    DateOnly OldestUnsettledOn,
    IEnumerable<UnsettledCompletion> Unsettled)
{
    /// <summary>
    /// Everyone a parent currently owes money.
    /// </summary>
    /// <param name="readModels">Reads members and their standings.</param>
    /// <returns>One entry per member with an outstanding balance, longest-waiting first.</returns>
    /// <remarks>
    /// Parents only. A child seeing the household's whole payout ledger turns the reward loop into a
    /// comparison between siblings, which is the failure mode this design is most exposed to.
    /// </remarks>
    [Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<PayoutQueueEntry>> Outstanding(IReadModels readModels)
    {
        var members = (await readModels.GetInstances<Member>()).ToDictionary(member => member.Id);

        // The balance and the completions it is made of are two read models — see
        // MemberCompletionLog for why they cannot be one. The balance decides who appears in the
        // queue; the log only explains the number, so a member whose log has not caught up still
        // gets chased for the right amount, just without the breakdown.
        var completionLogs = (await readModels.GetInstances<MemberCompletionLog>())
            .ToDictionary(completionLog => completionLog.Id);

        return
        [
            .. (await readModels.GetInstances<MemberStanding>())
                .Where(standing => standing.Owed().Value > 0 && members.ContainsKey(standing.Id))
                .Select(standing => Compose(
                    members[standing.Id],
                    standing,
                    completionLogs.GetValueOrDefault(standing.Id)))
                .OrderBy(entry => entry.OldestUnsettledOn)
        ];
    }

    static PayoutQueueEntry Compose(Member member, MemberStanding standing, MemberCompletionLog? completionLog)
    {
        var unsettled = UnsettledFrom(standing, completionLog);

        return new PayoutQueueEntry(
            member.Id,
            member.Name,
            member.Avatar,
            standing.Owed(),
            unsettled.Count == 0 ? DateOnly.MinValue : unsettled[0].CompletedOn,
            unsettled);
    }

    static List<UnsettledCompletion> UnsettledFrom(MemberStanding standing, MemberCompletionLog? completionLog)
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
