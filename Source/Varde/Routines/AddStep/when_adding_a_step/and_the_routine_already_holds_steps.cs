#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using AddRoutineStep = Varde.Routines.AddStep.AddStep;

namespace Varde.Routines.AddStep.when_adding_a_step;

// Adding appends. Where a step lands is decided here and nowhere else, so that reordering stays one
// deliberate act rather than a side effect of writing the plan.
public class and_the_routine_already_holds_steps : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _makeTheBed = ChoreId.New();
    readonly CommandScenario<AddRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.EtterFrokost,
                _emily,
                Weekdays.SchoolDays,
                [
                    new RoutineStep(StepId.New(), "Når jeg står opp,", "så tar jeg på meg klær.", ChoreId.NotSet, 0),
                    new RoutineStep(StepId.New(), "Når jeg er kledd,", "så spiser jeg frokost.", ChoreId.NotSet, 1)
                ]));
    }

    async Task Because() => _result = await _scenario.Execute(
        new AddRoutineStep(_morning, "Når jeg har spist,", "så rer jeg sengen.", _makeTheBed));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_put_the_step_at_the_end_of_the_plan() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<StepAddedToRoutine>(
            _morning,
            @event => @event.Position == 2);

    [Fact] async Task should_wire_the_step_to_the_chore_it_also_completes() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<StepAddedToRoutine>(
            _morning,
            @event => @event.CompletesChore == _makeTheBed);
}
#endif
