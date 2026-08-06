#if DEBUG
using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore.given;

public abstract class a_parent_defining_a_chore : Specification
{
    protected CommandScenario<DefineChore> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<DefineChore>().AsRole(MemberRole.Parent);
}
#endif
