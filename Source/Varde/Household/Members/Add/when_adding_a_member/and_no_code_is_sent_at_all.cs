#if DEBUG
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member;

/// <summary>
/// An omitted code comes back as a rejection rather than as an exception.
/// </summary>
/// <remarks>
/// The sibling spec sends <see cref="Varde.Identity.Pin.NotSet"/> — a parent who was offered a code
/// and given none. This one sends no field at all, which leaves the concept <see langword="null"/>.
/// <para>
/// ⚠️ Arc answers a missing concept before the validator is reached, so
/// <c>Add_ParentMustHaveAPin</c> never fires on this path and is deliberately not asserted; the
/// caller gets Arc's hardcoded English <c>"The value is required."</c> instead. See the fuller note
/// on <c>SetPin</c>'s twin of this spec, including the mutation that established it.
/// </para>
/// </remarks>
public class and_no_code_is_sent_at_all : given.an_administrator_adding_a_member
{
    readonly DisplayName _name = $"Mamma {Guid.NewGuid():N}";

    async Task Because() => Result = await Scenario.Validate(
        new AddMember(_name, "owl", MemberRole.Parent, null!));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
