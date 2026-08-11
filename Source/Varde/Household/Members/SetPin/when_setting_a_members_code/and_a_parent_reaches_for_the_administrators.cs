#if DEBUG
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// Pappa sets a code on Mamma's account, and is told whose it is.
/// </summary>
/// <remarks>
/// ⚠ <b>This is the spec that keeps opening the command up from being a privilege escalation.</b>
/// The house rule for "own, or a parent's on a child's behalf" is
/// <c>session.Is(memberId) || session.IsParent</c>, and it is written that way in a dozen places.
/// Here it would be wrong: <see cref="IMemberSession.IsParent"/> is true for
/// <see cref="MemberRole.Administrator"/> <i>and</i> <see cref="MemberRole.Parent"/>, so the
/// disjunction lets a Parent rewrite the Administrator's code — and this command's own remarks say
/// what that means, because changing a code is how one member becomes another. A Parent who can set
/// the Administrator's credential can sign in as them.
/// <para>
/// Measured before this spec existed, on a running stack: signed in as a plain <c>Parent</c>, setting
/// the <c>Administrator</c>'s code answered <c>isSuccess: true</c>. The command had just been widened
/// from <c>[Roles(Administrator)]</c>, so the role gate that used to refuse it no longer did, and the
/// rule that replaced it was the house shape rather than the narrower one the decision described.
/// </para>
/// <para>
/// Pappa is a real signed-in <c>Parent</c>, so the refusal cannot come from the role gate — it admits
/// him. It has to come from <see cref="SetPinValidator"/> comparing the <i>target's</i> role against
/// the caller's, which is the same read the floor rule already makes.
/// </para>
/// </remarks>
public class and_a_parent_reaches_for_the_administrators : given.a_household_changing_a_code
{
    readonly MemberId _pappa = MemberId.New();
    readonly MemberId _mamma = MemberId.New();

    void Establish()
    {
        Acting(_pappa, MemberRole.Parent);
        GivenMember(_mamma, MemberRole.Administrator);
    }

    async Task Because() => Result = await Scenario.Validate(new SetMemberPin(_mamma, "1111"));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_code_belongs_to_somebody_else() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetPin_MustBeOwnCode);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
