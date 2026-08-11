#if DEBUG
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// Ida sets a code on Emily's account, and is told whose it is.
/// </summary>
/// <remarks>
/// ⚠ <b>This is the spec the widening exists to be safe under.</b> Opening the command to
/// <c>Child</c> is what makes a member able to change her own code; the rule that must not widen
/// with it is this one, because a sibling who could reset a code would be the exact threat the code
/// was introduced to answer, wearing a different hat.
/// <para>
/// Ida is a real signed-in member rather than an anonymous caller, so the refusal cannot come from
/// the role gate — <c>[Roles]</c> now admits her. It has to come from
/// <see cref="SetPinValidator"/> reading <see cref="IMemberSession"/>, which is the only thing that
/// knows the id in the payload is Emily's rather than hers.
/// </para>
/// </remarks>
public class and_her_sister_tries_to_change_it : given.a_household_changing_a_code
{
    readonly MemberId _ida = MemberId.New();
    readonly MemberId _emily = MemberId.New();

    void Establish()
    {
        Acting(_ida, MemberRole.Child);
        GivenMember(_emily, MemberRole.Child);
    }

    async Task Because() => Result = await Scenario.Validate(new SetMemberPin(_emily, "1111"));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_code_belongs_to_somebody_else() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetPin_MustBeOwnCode);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
