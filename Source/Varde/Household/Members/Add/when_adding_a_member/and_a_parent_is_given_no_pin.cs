#if DEBUG
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member;

/// <summary>
/// The floor under <c>D12</c>: only a child may be credential-less.
/// </summary>
/// <remarks>
/// Without this, "a PIN is optional" reads as "a PIN is optional for everybody", and the household
/// screen becomes a tap-to-become-an-administrator screen — the one member who can change everyone
/// else's code would have none of their own.
/// </remarks>
public class and_a_parent_is_given_no_pin : given.an_administrator_adding_a_member
{
    readonly DisplayName _name = $"Mamma {Guid.NewGuid():N}";

    async Task Because() => Result = await Scenario.Validate(
        new AddMember(_name, "owl", MemberRole.Parent, Varde.Identity.Pin.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_parent_must_have_a_code() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.Add_ParentMustHaveAPin);
}
#endif
