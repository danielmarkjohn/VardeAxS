#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using ReorderRoutineSteps = Varde.Routines.ReorderSteps.ReorderSteps;

namespace Varde.Routines.ReorderSteps.when_reordering_steps;

// Socks before shoes. The order is not layout — it is the order the child is asked to do things in,
// because the steps are revealed one at a time.
public class and_the_new_order_covers_every_step : Specification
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

    async Task Because() => _result = await _scenario.Execute(
        new ReorderRoutineSteps(_morning, [_eatBreakfast, _brushTeeth, _getDressed]));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_move_the_step_that_now_comes_first() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepMoved>(
            _morning,
            @event => @event.StepId == _eatBreakfast && @event.Position == 0);

    [Fact] async Task should_move_the_step_that_now_comes_last() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepMoved>(
            _morning,
            @event => @event.StepId == _getDressed && @event.Position == 2);

    [Fact] async Task should_record_the_reorder_as_one_act() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepsReordered>(
            _morning,
            @event => @event.StepsMoved == 3);

    [Fact] async Task should_append_one_move_per_step_and_the_record_of_the_act() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(3);
}
#endif
