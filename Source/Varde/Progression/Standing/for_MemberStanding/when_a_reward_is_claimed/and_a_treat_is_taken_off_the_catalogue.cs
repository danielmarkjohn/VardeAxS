#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Rewards;
using Varde.Rewards.Claim;

namespace Varde.Progression.Standing.for_MemberStanding.when_a_reward_is_claimed;

// The only spec in the suite that watches a RewardClaimed reach the totals. Without it the whole
// suite stays green while Owed() over-reports by every treat already bought — and a balance that is
// too high is the app telling a child she can afford something she cannot.
public class and_a_treat_is_taken_off_the_catalogue : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RewardId _filmkveld = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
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
                new RewardClaimed(ClaimId.New(), _filmkveld, "Filmkveld", RewardKind.Experience, new RewardAmount(30), new DateOnly(2026, 3, 14)));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_keep_the_name_the_member_joined_under() =>
        Assert.Equal("Emily", _scenario.Instance!.Name.Value);

    [Fact] void should_leave_the_experience_alone() =>
        Assert.Equal(35, _scenario.Instance!.TotalExperience.Value);

    [Fact] void should_leave_what_the_member_earned_alone() =>
        Assert.Equal(50, _scenario.Instance!.TotalEarned.Value);

    [Fact] void should_leave_what_has_been_handed_over_at_nothing() =>
        Assert.Equal(0, _scenario.Instance!.TotalPaidOut.Value);

    [Fact] void should_count_what_the_treat_cost() =>
        Assert.Equal(30, _scenario.Instance!.TotalClaimed.Value);

    [Fact] void should_leave_only_the_rest_of_the_earnings_to_spend() =>
        Assert.Equal(20, _scenario.Instance!.Owed().Value);
}
#endif
