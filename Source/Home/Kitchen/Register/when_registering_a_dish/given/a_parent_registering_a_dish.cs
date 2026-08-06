#if DEBUG
using RegisterDish = Home.Kitchen.Register.Register;

namespace Home.Kitchen.Register.when_registering_a_dish.given;

public abstract class a_parent_registering_a_dish : Specification
{
    protected CommandScenario<RegisterDish> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<RegisterDish>().AsRole(MemberRole.Parent);
}
#endif
