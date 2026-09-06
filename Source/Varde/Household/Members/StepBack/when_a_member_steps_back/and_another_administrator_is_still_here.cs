#if DEBUG
using Varde.Household.Members.Listing;

using StepMemberBack = Varde.Household.Members.StepBack.StepBack;

namespace Varde.Household.Members.StepBack.when_a_member_steps_back;

public class and_another_administrator_is_still_here : given.a_household_stepping_somebody_back
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();

    void Establish()
    {
        var mum = GivenMember(_mum, MemberRole.Administrator);
        var dad = new Member(_dad, "Pappa", "bear", MemberRole.Administrator, true);
        GivenRoster(mum, dad);
    }

    async Task Because() => Result = await Scenario.Execute(new StepMemberBack(_mum));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_that_she_stepped_back() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberSteppedBack>(_mum);

    [Fact] async Task should_append_nothing_besides_stepping_back() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
