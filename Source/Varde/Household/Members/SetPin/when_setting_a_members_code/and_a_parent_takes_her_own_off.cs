#if DEBUG
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// Mamma decides she is tired of typing hers, and the floor holds anyway.
/// </summary>
/// <remarks>
/// The one case the widening newly makes reachable, and the reason the two rules in
/// <see cref="SetPinValidator"/> are about two different people. The ownership rule passes — it is
/// her own code — and the floor rule still refuses, because whether a member may go without a
/// credential turns on <i>that member's</i> role and not on who is asking. Without both rules being
/// consulted, "my own code" would be a way round <c>AddValidator</c>'s refusal to admit a
/// credential-less parent.
/// </remarks>
public class and_a_parent_takes_her_own_off : given.a_household_changing_a_code
{
    readonly MemberId _mum = MemberId.New();

    void Establish()
    {
        Acting(_mum, MemberRole.Parent);
        GivenMember(_mum, MemberRole.Parent);
    }

    async Task Because() => Result = await Scenario.Validate(new SetMemberPin(_mum, Pin.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_parent_must_have_a_code() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetPin_ParentMustHaveAPin);

    [Fact] void should_not_say_the_code_belongs_to_somebody_else() =>
        Assert.DoesNotContain(
            Result.ValidationResults,
            rejection => rejection.Message == HouseholdMessages.SetPin_MustBeOwnCode);
}
#endif
