#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using ReorderRoutineSteps = Varde.Routines.ReorderSteps.ReorderSteps;

namespace Varde.Routines.ReorderSteps.when_reordering_steps;

// A partial order is refused rather than applied to the part it covers: the step left out would keep
// its old position and land somewhere arbitrary among the moved ones, and a child would be the one
// to find out.
public class and_a_step_is_left_out_of_the_new_order : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _getDressed = StepId.New();
    readonly StepId _eatBreakfast = StepId.New();
    readonly StepId _brushTeeth = StepId.New();
    readonly CommandScenario<ReorderRoutineSteps> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.NårJegVåkner,
                MemberId.New(),
                Weekdays.SchoolDays,
                [
                    new RoutineStep(_getDressed, "Når jeg står opp,", "så tar jeg på meg klær.", ChoreId.NotSet, 0),
                    new RoutineStep(_eatBreakfast, "Når jeg er kledd,", "så spiser jeg frokost.", ChoreId.NotSet, 1),
                    new RoutineStep(_brushTeeth, "Når jeg har spist,", "så pusser jeg tenner.", ChoreId.NotSet, 2)
                ]));
    }

    async Task Because() => _result = await _scenario.Validate(
        new ReorderRoutineSteps(_morning, [_brushTeeth, _getDressed]));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_an_order_that_lists_every_step() =>
        _result.ShouldHaveValidationErrorFor(RoutinesMessages.ReorderSteps_OrderMustCoverEveryStep);
}
#endif
