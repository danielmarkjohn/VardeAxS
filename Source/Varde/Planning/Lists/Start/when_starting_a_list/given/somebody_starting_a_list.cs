#if DEBUG
using StartList = Varde.Planning.Lists.Start.Start;

namespace Varde.Planning.Lists.Start.when_starting_a_list.given;

public abstract class somebody_starting_a_list : Specification
{
    protected CommandScenario<StartList> Scenario;
    protected CommandResult Result;

    // A child, deliberately. Starting a list is open to the whole household, and specifying it from
    // the least privileged role is what proves that rather than assuming it.
    void Establish() => Scenario = new CommandScenario<StartList>().AsRole(MemberRole.Child);
}
#endif
