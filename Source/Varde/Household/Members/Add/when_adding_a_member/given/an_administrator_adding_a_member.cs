#if DEBUG
using Varde.Identity;

using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member.given;

public abstract class an_administrator_adding_a_member : Specification
{
    protected CommandScenario<AddMember> Scenario;
    protected CommandResult Result;

    void Establish()
    {
        Scenario = new CommandScenario<AddMember>().AsRole(MemberRole.Administrator);
        Scenario.Services.AddSingleton<IPinHasher>(new FakePinHasher());
    }
}
#endif
