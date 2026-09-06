#if DEBUG
using Varde.Household.Members.Listing;

using ChangeRole = Varde.Household.Members.SetRole.SetRole;

namespace Varde.Household.Members.SetRole.when_setting_a_role;

public class and_the_other_administrator_has_stepped_back : given.a_household_setting_a_role
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();

    void Establish()
    {
        var mum = GivenMember(_mum, MemberRole.Administrator);
        var dad = new Member(_dad, "Pappa", "bear", MemberRole.Administrator, true, false);
        GivenRoster(mum, dad);
    }

    async Task Because() => Result = await Scenario.Validate(new ChangeRole(_mum, MemberRole.Parent));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_not_count_somebody_who_is_no_longer_here() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.SetRole_LastAdministratorMustStay);
}
#endif
