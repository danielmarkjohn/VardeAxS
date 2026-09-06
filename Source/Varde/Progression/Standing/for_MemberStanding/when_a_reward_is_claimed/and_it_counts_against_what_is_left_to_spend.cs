#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Rewards;
using Varde.Rewards.Claim;

namespace Varde.Progression.Standing.for_MemberStanding.when_a_reward_is_claimed;

/// <summary>
/// A treat taken off the catalogue, and what it leaves behind.
/// </summary>
/// <remarks>
/// The sibling spec next door covers the other way earnings leave — coins a parent hands over. This
/// one covers the catalogue, and the two totals stay apart because only one of them is a debt still
/// to settle.
/// <para>
/// It is also the only thing standing between the household and a balance that over-reports. Remove
/// the clause that counts claims and nothing else in the suite notices: the totals still look right,
/// every other spec stays green, and the app quietly tells a child she can afford things she has
/// already spent the money on.
/// </para>
/// </remarks>
public class and_it_counts_against_what_is_left_to_spend : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly RewardId _filmNight = RewardId.New();
    readonly CompletionId _completion = CompletionId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberStanding> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new ChoreCompleted(
                    _completion,
                    _washTheCar,
                    "Vaske bilen",
                    ChoreKind.Oppdrag,
                    _saturday,
                    new ExperiencePoints(35),
                    new RewardAmount(50),
                    Level.Start),
                new RewardClaimed(ClaimId.New(), _filmNight, "Filmkveld", RewardKind.Experience, new RewardAmount(30), new DateOnly(2026, 3, 14)));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_keep_the_name_the_member_joined_under() =>
        Assert.Equal("Emily", _scenario.Instance!.Name.Value);

    [Fact] void should_leave_the_experience_alone() =>
        Assert.Equal(35, _scenario.Instance!.TotalExperience.Value);

    [Fact] void should_leave_what_the_member_earned_alone() =>
        Assert.Equal(50, _scenario.Instance!.TotalEarned.Value);

    [Fact] void should_leave_what_a_parent_handed_over_at_nothing() =>
        Assert.Equal(0, _scenario.Instance!.TotalPaidOut.Value);

    [Fact] void should_count_what_the_treat_cost() =>
        Assert.Equal(30, _scenario.Instance!.TotalClaimed.Value);

    [Fact] void should_leave_only_the_rest_to_spend() => Assert.Equal(20, _scenario.Instance!.Owed().Value);
}
#endif
