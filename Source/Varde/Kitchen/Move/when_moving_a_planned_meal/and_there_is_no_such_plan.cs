#if DEBUG
using MovePlan = Varde.Kitchen.Move.Move;

namespace Varde.Kitchen.Move.when_moving_a_planned_meal;

public class and_there_is_no_such_plan : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly CommandScenario<MovePlan> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent).WithToday(_today);

    async Task Because() => _result = await _scenario.Validate(new MovePlan(PlanId.New(), _today.AddDays(4)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_there_is_no_such_plan() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Move_PlanMustExist);
}
#endif
