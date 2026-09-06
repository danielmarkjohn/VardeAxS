#if DEBUG
using ChangeRole = Varde.Household.Members.SetRole.SetRole;

namespace Varde.Household.Members.SetRole.when_setting_a_role;

// pi-lens-ignore: lsp:CS0246
public class and_a_child_without_a_code_is_made_a_parent : given.a_household_setting_a_role
{
    readonly MemberId _emily = MemberId.New();

    void Establish() => GivenMember(_emily, MemberRole.Child, requiresPin: false);

    async Task Because() => Result = await Scenario.Validate(new ChangeRole(_emily, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_say_a_parent_needs_a_code() =>

        // pi-lens-ignore: lsp:CS0103
        // pi-lens-ignore: lsp:CS1061
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetRole_ParentMustHaveAPin);
}
#endif
