#if DEBUG
using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// A parent whose form never sent a code field at all is still refused, in the household's language.
/// </summary>
/// <remarks>
/// The sibling spec sends <see cref="Varde.Identity.Pin.NotSet"/> — an administrator who was offered
/// a code and gave none. This one sends no field at all, which leaves the concept
/// <see langword="null"/>. The two arrive by different routes and must reach the same answer, because
/// a browser that omits the key and a browser that sends an empty string are the same household
/// making the same mistake.
/// <para>
/// ⚠️ <b>This spec is the reason <c>SetPin.Pin</c> is declared <c>Pin?</c>.</b> While it was
/// non-nullable, Arc's <c>RequiredConceptFilter</c> answered this path before the validator ran, so
/// this file could only say "rejected on a rule" — the caller actually received Arc's hardcoded
/// English <c>"The value is required."</c>, and <c>SetPin_ParentMustHaveAPin</c> never fired here.
/// Making the property nullable moves the answer to <see cref="SetPinValidator"/>, which is the only
/// one of the two that can speak Norwegian. Undo the <c>?</c> and this file is what goes red.
/// </para>
/// <para>
/// The same nullability is what lets a screen take a code <i>away</i> at all: the proxy generator
/// emits <c>isOptional</c> straight off it, and <c>CommandForm</c> gates Save on the required
/// properties being filled. <c>Household/Members/Add</c> carries the twin of this spec for the
/// same reason.
/// </para>
/// </remarks>
public class and_no_code_is_sent_at_all : given.a_household_changing_a_code
{
    readonly MemberId _administrator = MemberId.New();
    readonly MemberId _mum = MemberId.New();

    void Establish()
    {
        Acting(_administrator, MemberRole.Administrator);
        GivenMember(_mum, MemberRole.Parent);
    }

    async Task Because() => Result = await Scenario.Validate(new SetMemberPin(_mum, null));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_parent_must_have_a_code_rather_than_answering_in_english() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetPin_ParentMustHaveAPin);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
