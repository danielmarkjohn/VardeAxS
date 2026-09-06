#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Rewards;
using Varde.Rewards.Claim;

namespace Varde.Progression.Standing.for_MemberStanding.when_a_reward_is_claimed;

// A cash-out is priced at nothing, so it asks for the balance rather than spending it. The money
// only leaves once a parent records having handed it over — if a cash-out consumed the balance here
// too, the same kroner would be counted as gone twice and the child would be paid once.
public class and_the_member_asks_for_the_money_instead : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RewardId _penger = RewardId.New();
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
                new RewardClaimed(ClaimId.New(), _penger, "Penger", RewardKind.Cash, RewardAmount.Nothing, new DateOnly(2026, 3, 14)));

    [Fact] void should_leave_what_the_member_earned_alone() =>
        Assert.Equal(50, _scenario.Instance!.TotalEarned.Value);

    [Fact] void should_take_nothing_out_of_the_catalogue_spending() =>
        Assert.Equal(0, _scenario.Instance!.TotalClaimed.Value);

    [Fact] void should_leave_every_krone_still_waiting_to_be_handed_over() =>
        Assert.Equal(50, _scenario.Instance!.Owed().Value);
}
#endif
