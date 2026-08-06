#if DEBUG
using AddTask = Home.Planning.Tasks.Add.Add;

namespace Home.Planning.Tasks.Add.when_adding_a_task.given;

public abstract class somebody_adding_a_task : Specification
{
    protected CommandScenario<AddTask> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<AddTask>().AsRole(MemberRole.Parent);
}
#endif
