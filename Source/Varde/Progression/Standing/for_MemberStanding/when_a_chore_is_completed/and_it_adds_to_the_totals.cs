#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;

namespace Varde.Progression.Standing.for_MemberStanding.when_a_chore_is_completed;

public class and_it_adds_to_the_totals : Specification
{
    readonly MemberId _emily = MemberId.New();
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
                    new RewardAmount(15),
                    Level.Start));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_keep_the_name_the_member_joined_under() =>
        Assert.Equal("Emily", _scenario.Instance!.Name.Value);

    [Fact] void should_add_the_experience_to_the_running_total() =>
        Assert.Equal(35, _scenario.Instance!.TotalExperience.Value);

    [Fact] void should_add_the_money_to_what_the_member_has_earned() =>
        Assert.Equal(15, _scenario.Instance!.TotalEarned.Value);

    [Fact] void should_leave_what_has_been_handed_over_at_nothing() =>
        Assert.Equal(0, _scenario.Instance!.TotalPaidOut.Value);

    [Fact] void should_leave_what_has_been_spent_at_nothing() =>
        Assert.Equal(0, _scenario.Instance!.TotalClaimed.Value);
}
#endif
