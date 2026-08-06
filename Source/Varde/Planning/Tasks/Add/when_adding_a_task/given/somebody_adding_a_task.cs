#if DEBUG
using AddTask = Varde.Planning.Tasks.Add.Add;

namespace Varde.Planning.Tasks.Add.when_adding_a_task.given;

public abstract class somebody_adding_a_task : Specification
{
    protected CommandScenario<AddTask> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<AddTask>().AsRole(MemberRole.Parent);
}
#endif
