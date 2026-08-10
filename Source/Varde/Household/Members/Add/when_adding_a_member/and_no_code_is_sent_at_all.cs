#if DEBUG
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member;

/// <summary>
/// A parent whose form never sent a code field at all is still refused, in the household's language.
/// </summary>
/// <remarks>
/// The sibling spec sends <see cref="Varde.Identity.Pin.NotSet"/> — a parent who was offered a code
/// and given none. This one sends no field at all, which leaves the concept <see langword="null"/>.
/// The two arrive by different routes and must reach the same answer, because a browser that omits
/// the key and a browser that sends an empty string are the same household making the same mistake.
/// <para>
/// ⚠️ <b>This spec is the reason <c>Add.Pin</c> is declared <c>Pin?</c>.</b> While it was
/// non-nullable, Arc's <c>RequiredConceptFilter</c> answered this path before the validator ran, so
/// the assertion below could only say "rejected on a rule" — the caller actually received Arc's
/// hardcoded English <c>"The value is required."</c>, and <c>Add_ParentMustHaveAPin</c> never fired.
/// Making the property nullable moves the answer to <see cref="AddValidator"/>, which is the only
/// one of the two that can speak Norwegian. Undo the <c>?</c> and this file is what goes red.
/// </para>
/// <para>
/// <c>SetPin</c> carries the same <c>Pin?</c> for the same two reasons, and its twin of this spec
/// asserts the same localized refusal. It had to: a command that cannot be sent without a code is a
/// command that cannot take one away, which is half of what <c>D12</c> rules must be possible.
/// </para>
/// </remarks>
public class and_no_code_is_sent_at_all : given.an_administrator_adding_a_member
{
    readonly DisplayName _name = $"Mamma {Guid.NewGuid():N}";

    async Task Because() => Result = await Scenario.Validate(
        new AddMember(_name, "owl", MemberRole.Parent, null));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_parent_must_have_a_code_rather_than_answering_in_english() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.Add_ParentMustHaveAPin);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
