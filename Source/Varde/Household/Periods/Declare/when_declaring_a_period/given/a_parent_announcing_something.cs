#if DEBUG
using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period.given;

// A period is a household announcement and announcing one is an adult act, so a parent is the
// backdrop every spec below shares. What is announced, and what is wrong with it, is stated in each
// of them.
public abstract class a_parent_announcing_something : Specification
{
    protected CommandScenario<DeclarePeriod> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<DeclarePeriod>().AsRole(MemberRole.Parent);
}
#endif
