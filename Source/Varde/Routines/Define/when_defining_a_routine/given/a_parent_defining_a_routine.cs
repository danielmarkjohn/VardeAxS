#if DEBUG
using DefineRoutine = Varde.Routines.Define.Define;

namespace Varde.Routines.Define.when_defining_a_routine.given;

public abstract class a_parent_defining_a_routine : Specification
{
    protected CommandScenario<DefineRoutine> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<DefineRoutine>().AsRole(MemberRole.Parent);
}
#endif
