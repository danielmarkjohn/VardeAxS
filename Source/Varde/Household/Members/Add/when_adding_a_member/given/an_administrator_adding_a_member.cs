#if DEBUG
using Varde.Identity;

using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member.given;

// pi-lens-ignore: lsp:CS0246
public abstract class an_administrator_adding_a_member : Specification
{
    // pi-lens-ignore: lsp:CS0246
    protected CommandScenario<AddMember> Scenario;
    protected CommandResult Result;

    void Establish()
    {
        // pi-lens-ignore: lsp:CS0246
        Scenario = new CommandScenario<AddMember>().AsRole(MemberRole.Administrator);
        Scenario.Services.AddSingleton<IPinHasher>(new FakePinHasher());
        Scenario.Services.AddSingleton<IHouseholdAdministration>(new FakeHouseholdAdministration());
    }
}
#endif
