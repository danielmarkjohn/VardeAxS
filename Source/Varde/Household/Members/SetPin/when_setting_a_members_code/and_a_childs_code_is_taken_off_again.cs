#if DEBUG
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// Going back to tapping a face — the direction that matters most, because it is the one that has
/// to be reachable without a code being typed several times a day first.
/// </summary>
public class and_a_childs_code_is_taken_off_again : given.a_household_changing_a_code
{
    readonly MemberId _administrator = MemberId.New();
    readonly MemberId _emily = MemberId.New();

    void Establish()
    {
        Acting(_administrator, MemberRole.Administrator);
        GivenMember(_emily, MemberRole.Child);
    }

    async Task Because() => Result = await Scenario.Execute(new SetMemberPin(_emily, Pin.NotSet));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_that_she_signs_in_by_tapping_her_own_face() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberPinCleared>(_emily);

    [Fact] async Task should_append_nothing_besides_the_clearing() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
