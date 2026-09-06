#if DEBUG
using StepMemberBack = Varde.Household.Members.StepBack.StepBack;

namespace Varde.Household.Members.StepBack.when_a_member_steps_back;

// pi-lens-ignore: lsp:CS0246
public class and_the_only_administrator_steps_back : given.a_household_stepping_somebody_back
{
    readonly MemberId _mum = MemberId.New();

    void Establish()
    {
        var mum = GivenMember(_mum, MemberRole.Administrator);
        GivenRoster(mum);
    }

    async Task Because() => Result = await Scenario.Validate(new StepMemberBack(_mum));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_keep_somebody_running_the_house() =>

        // pi-lens-ignore: lsp:CS0103
        // pi-lens-ignore: lsp:CS1061
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.StepBack_LastAdministratorMustStay);
}
#endif
