#if DEBUG
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// The floor holds here too, or it does not hold at all.
/// </summary>
/// <remarks>
/// <c>AddValidator</c> refuses a credential-less parent at joining time, and without the same rule
/// here the refusal is one command away from being undone: add the parent with a code, then take it
/// off. The role is read off the household's own record of who this person is, never off the
/// payload.
/// </remarks>
public class and_a_parents_code_is_taken_off : given.a_household_changing_a_code
{
    readonly MemberId _administrator = MemberId.New();
    readonly MemberId _mum = MemberId.New();

    void Establish()
    {
        Acting(_administrator, MemberRole.Administrator);
        GivenMember(_mum, MemberRole.Parent);
    }

    async Task Because() => Result = await Scenario.Validate(new SetMemberPin(_mum, Pin.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_parent_must_have_a_code() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetPin_ParentMustHaveAPin);
}
#endif
