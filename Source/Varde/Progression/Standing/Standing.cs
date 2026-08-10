using Varde.Chores.Complete;
using Varde.Household;
using Varde.Household.Members.Add;
using Varde.Rewards.Claim;
using Varde.Rewards.PayOut;

namespace Varde.Progression.Standing;

/// <summary>
/// Where a member stands: what they have earned, and what has left again.
/// </summary>
/// <remarks>
/// The scalar side of a member's progression — the board, the profile screen, the showcase and the
/// payout queue all read their level and balance from here rather than each summing the log
/// themselves. What the member has actually <i>done</i> lives next door in
/// <see cref="MemberCompletionLog"/>; see the note there for why the two cannot be one read model.
/// <para>
/// Level and outstanding balance are deliberately <b>not</b> stored. They are exact functions of
/// the totals beside them, so storing them would create a second thing that can disagree with the
/// first — and the disagreement would be invisible until someone was paid the wrong amount.
/// </para>
/// <para>
/// The two ways earnings leave — handed over as coins, or spent on the reward catalogue — are
/// counted separately rather than summed into one "gone" total. They are different facts about
/// different conversations, and only one of them is a debt a parent still has to settle.
/// </para>
/// <para>
/// The four totals are declared nullable and normalised on the way out, and that is load-bearing. A
/// projection sink writes only the properties an event has actually touched, so a member who has
/// joined and completed nothing has no total in their document at all — and an absent property
/// materializes as null, not as zero. That is every brand-new member on their very first load, so
/// every reader of <see cref="CurrentLevel"/> or <see cref="Owed"/> would otherwise crash on the one
/// path that has to work. Normalising here rather than at each call site is the only version that
/// stays fixed: a caller who forgets <c>?? None</c> reintroduces the crash, and there is no way to
/// notice until a new member loads the board. A parameter default is not the answer either — a
/// <c>[ReadModel]</c> parameter may not carry one, and it would only cover the constructor path
/// while materialization can also assign through <c>init</c>. Never having earned anything and
/// having earned zero are the same fact about a member, so they are the same value here.
/// </para>
/// </remarks>
/// <param name="Id">The member's id.</param>
/// <param name="Name">What the member is shown as.</param>
/// <param name="TotalExperience">Every point of experience the member has ever earned, or null before anything has been.</param>
/// <param name="TotalEarned">Every krone the member has ever earned, or null before anything has been.</param>
/// <param name="TotalPaidOut">Every krone a parent has actually handed over, or null before any has been.</param>
/// <param name="TotalClaimed">Every krone the member has spent on the reward catalogue, or null before any has been.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record MemberStanding(
    MemberId Id,
    [property: SetFrom<MemberJoinedHousehold>(nameof(MemberJoinedHousehold.Name))]
    DisplayName Name,
    ExperiencePoints? TotalExperience,
    RewardAmount? TotalEarned,
    RewardAmount? TotalPaidOut,
    RewardAmount? TotalClaimed)
{
    readonly ExperiencePoints? _totalExperience = TotalExperience;
    readonly RewardAmount? _totalEarned = TotalEarned;
    readonly RewardAmount? _totalPaidOut = TotalPaidOut;
    readonly RewardAmount? _totalClaimed = TotalClaimed;

    /// <summary>
    /// Gets every point of experience the member has ever earned.
    /// </summary>
    [AddFrom<ChoreCompleted>(nameof(ChoreCompleted.ExperienceAwarded))]
    public ExperiencePoints TotalExperience
    {
        get => _totalExperience ?? ExperiencePoints.None;
        init => _totalExperience = value;
    }

    /// <summary>
    /// Gets every krone the member has ever earned.
    /// </summary>
    /// <remarks>
    /// The only total here that can never fall, and the reward showcase draws its saving bars from
    /// it for exactly that reason. <see cref="Owed"/> answers what can be spent today and drops
    /// every time a parent settles up or a treat is claimed; a progress bar drawn from that would
    /// shrink in front of the child who filled it. See the remarks on <c>ShowcaseEntry</c>.
    /// </remarks>
    [AddFrom<ChoreCompleted>(nameof(ChoreCompleted.RewardAwarded))]
    public RewardAmount TotalEarned
    {
        get => _totalEarned ?? RewardAmount.Nothing;
        init => _totalEarned = value;
    }

    /// <summary>
    /// Gets every krone a parent has actually handed over.
    /// </summary>
    [AddFrom<RewardSettled>(nameof(RewardSettled.Amount))]
    public RewardAmount TotalPaidOut
    {
        get => _totalPaidOut ?? RewardAmount.Nothing;
        init => _totalPaidOut = value;
    }

    /// <summary>
    /// Gets every krone the member has spent on the reward catalogue.
    /// </summary>
    [AddFrom<RewardClaimed>(nameof(RewardClaimed.Price))]
    public RewardAmount TotalClaimed
    {
        get => _totalClaimed ?? RewardAmount.Nothing;
        init => _totalClaimed = value;
    }

    /// <summary>
    /// The level the member currently stands at.
    /// </summary>
    /// <returns>The level.</returns>
    public Level CurrentLevel() => Levelling.LevelFor(TotalExperience);

    /// <summary>
    /// What a parent still owes this member — and equally, what the member still has to spend.
    /// </summary>
    /// <returns>The outstanding balance.</returns>
    /// <remarks>
    /// One number doing both jobs, deliberately: they are the same kroner. A treat claimed off the
    /// catalogue is earnings consumed, so it comes out here rather than being tracked as a parallel
    /// spending balance — two balances over one pot of money would eventually disagree, and the
    /// disagreement would surface as a child being told she could afford something she could not.
    /// <para>
    /// A cash-out claim is priced at nothing and so does not reduce this. It asks for the balance
    /// rather than spending it; the reduction happens when a parent records handing the money over.
    /// </para>
    /// </remarks>
    public RewardAmount Owed() =>
        new(Math.Max(0, TotalEarned.Value - TotalPaidOut.Value - TotalClaimed.Value));
}
