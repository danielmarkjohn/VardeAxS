#if DEBUG
using ClearPlan = Varde.Kitchen.Clear.Clear;

namespace Varde.Kitchen.Clear.when_clearing_a_planned_meal;

public class and_there_is_no_such_plan : Specification
{
    readonly CommandScenario<ClearPlan> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() => _result = await _scenario.Validate(new ClearPlan(PlanId.New()));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_there_is_no_such_plan() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Clear_PlanMustExist);
}
#endif
