#if DEBUG
using Varde.Household.Members.Listing;

using StepMemberBack = Varde.Household.Members.StepBack.StepBack;

namespace Varde.Household.Members.StepBack.when_a_member_steps_back.given;

// pi-lens-ignore: lsp:CS0246
public abstract class a_household_stepping_somebody_back : Specification
{
    // pi-lens-ignore: lsp:CS0246
    protected readonly CommandScenario<StepMemberBack> Scenario = new();

    // pi-lens-ignore: lsp:CS0103
    protected readonly IHouseholdRoster Roster = Substitute.For<IHouseholdRoster>();
    protected CommandResult Result;

    void Establish()
    {
        Scenario.AsRole(MemberRole.Administrator);
        Scenario.Services.AddSingleton(Roster);
        Scenario.Services.AddSingleton<IHouseholdAdministration>(new FakeHouseholdAdministration());

        // pi-lens-ignore: lsp:CS1061
        Roster.All().Returns(Task.FromResult<IEnumerable<Member>>([]));
    }

    protected Member GivenMember(MemberId id, MemberRole role, bool isHere = true)
    {
        var member = new Member(id, $"Somebody {id.Value:N}", "fox", role, true, isHere);
        Scenario.Given.ForEventSource(id).ReadModel(member);
        return member;
    }

    protected void GivenRoster(params Member[] members) =>

        // pi-lens-ignore: lsp:CS1061
        Roster.All().Returns(Task.FromResult<IEnumerable<Member>>(members));
}
#endif
