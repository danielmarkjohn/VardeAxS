#if DEBUG
using ChangeRole = Varde.Household.Members.SetRole.SetRole;

namespace Varde.Household.Members.SetRole.when_setting_a_role;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_has_stepped_back : given.a_household_setting_a_role
{
    readonly MemberId _emily = MemberId.New();

    void Establish() => GivenMember(_emily, MemberRole.Child, isHere: false);

    async Task Because() => Result = await Scenario.Validate(new ChangeRole(_emily, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_say_to_welcome_them_back_first() =>

        // pi-lens-ignore: lsp:CS0103
        // pi-lens-ignore: lsp:CS1061
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetRole_MemberMustBeHere);
}
#endif
