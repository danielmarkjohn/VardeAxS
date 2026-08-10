#if DEBUG
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member;

public class and_no_role_is_given_for_them : given.an_administrator_adding_a_member
{
    readonly DisplayName _name = $"Emily {Guid.NewGuid():N}";

    async Task Because() => Result = await Scenario.Validate(
        new AddMember(_name, "fox", MemberRole.None, "1234"));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_which_role_they_hold() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.Add_RoleMustBeChosen);
}
#endif
