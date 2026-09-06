#if DEBUG
using Varde.Household.Members.Credentials;
using Varde.Household.Members.Listing;
using Varde.Identity;

using ChangeRole = Varde.Household.Members.SetRole.SetRole;

namespace Varde.Household.Members.SetRole.when_setting_a_role.given;

// pi-lens-ignore: lsp:CS0246
public abstract class a_household_setting_a_role : Specification
{
    // pi-lens-ignore: lsp:CS0246
    protected readonly CommandScenario<ChangeRole> Scenario = new();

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

    protected Member GivenMember(
        MemberId id,
        MemberRole role,
        bool requiresPin = true,
        bool isHere = true)
    {
        var member = new Member(id, $"Somebody {id.Value:N}", "fox", role, requiresPin, isHere);
        var credential = new MemberCredential(
            id,
            requiresPin ? new PinHash("hashed:1234") : PinHash.NotSet,
            requiresPin);
        Scenario.Given.ForEventSource(id).ReadModel(member);
        Scenario.Given.ForEventSource(id).ReadModel(credential);
        return member;
    }

    protected void GivenRoster(params Member[] members) =>

        // pi-lens-ignore: lsp:CS1061
        // pi-lens-ignore: lsp:CS1061
        Roster.All().Returns(Task.FromResult<IEnumerable<Member>>(members));
}
#endif
