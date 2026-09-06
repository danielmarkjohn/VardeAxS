#if DEBUG
using ChangeRole = Varde.Household.Members.SetRole.SetRole;

namespace Varde.Household.Members.SetRole.when_setting_a_role;

// pi-lens-ignore: lsp:CS0246
public class and_the_only_administrator_steps_down : given.a_household_setting_a_role
{
    readonly MemberId _mum = MemberId.New();

    void Establish()
    {
        var mum = GivenMember(_mum, MemberRole.Administrator);
        GivenRoster(mum);
    }

    async Task Because() => Result = await Scenario.Validate(new ChangeRole(_mum, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_keep_somebody_running_the_house() =>

        // pi-lens-ignore: lsp:CS0103
        // pi-lens-ignore: lsp:CS1061
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetRole_LastAdministratorMustStay);
}
#endif
