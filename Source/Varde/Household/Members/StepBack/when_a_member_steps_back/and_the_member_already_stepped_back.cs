#if DEBUG
using StepMemberBack = Varde.Household.Members.StepBack.StepBack;

namespace Varde.Household.Members.StepBack.when_a_member_steps_back;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_already_stepped_back : given.a_household_stepping_somebody_back
{
    readonly MemberId _dad = MemberId.New();

    void Establish() => GivenMember(_dad, MemberRole.Parent, isHere: false);

    async Task Because() => Result = await Scenario.Validate(new StepMemberBack(_dad));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_say_he_already_stepped_back() =>

        // pi-lens-ignore: lsp:CS0103
        // pi-lens-ignore: lsp:CS1061
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.StepBack_AlreadySteppedBack);
}
#endif
