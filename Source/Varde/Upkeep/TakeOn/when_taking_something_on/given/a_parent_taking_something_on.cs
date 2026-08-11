#if DEBUG
using TakeOnUpkeep = Varde.Upkeep.TakeOn.TakeOn;

namespace Varde.Upkeep.TakeOn.when_taking_something_on.given;

public abstract class a_parent_taking_something_on : Specification
{
    protected static readonly DateOnly Today = new(2026, 8, 11);

    protected CommandScenario<TakeOnUpkeep> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<TakeOnUpkeep>()
        .AsRole(MemberRole.Parent)
        .WithToday(Today);
}
#endif
