#if DEBUG
using Varde.Household.Members.Listing;

using ChangeRole = Varde.Household.Members.SetRole.SetRole;

namespace Varde.Household.Members.SetRole.when_setting_a_role;

public class and_another_administrator_is_still_here : given.a_household_setting_a_role
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();

    void Establish()
    {
        var mum = GivenMember(_mum, MemberRole.Administrator);
        var dad = new Member(_dad, "Pappa", "bear", MemberRole.Administrator, true);
        GivenRoster(mum, dad);
    }

    async Task Because() => Result = await Scenario.Execute(new ChangeRole(_mum, MemberRole.Parent));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_step_down() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberRoleChanged>(
            _mum,
            @event => @event.Role == MemberRole.Parent);

    [Fact] async Task should_append_nothing_besides_the_role_change() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
