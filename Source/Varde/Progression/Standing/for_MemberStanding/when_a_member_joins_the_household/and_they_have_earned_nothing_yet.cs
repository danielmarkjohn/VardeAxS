#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Progression.Standing.for_MemberStanding.when_a_member_joins_the_household;

public class and_they_have_earned_nothing_yet : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<MemberStanding> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_show_the_name_the_member_joined_under() =>
        Assert.Equal("Emily", _scenario.Instance!.Name.Value);

    [Fact] void should_have_no_experience() => Assert.Equal(0, _scenario.Instance!.TotalExperience.Value);

    [Fact] void should_have_earned_nothing() => Assert.Equal(0, _scenario.Instance!.TotalEarned.Value);

    [Fact] void should_have_been_paid_nothing() => Assert.Equal(0, _scenario.Instance!.TotalPaidOut.Value);

    [Fact] void should_have_spent_nothing_on_the_reward_catalogue() =>
        Assert.Equal(0, _scenario.Instance!.TotalClaimed.Value);
}
#endif
