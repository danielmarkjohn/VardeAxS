#if DEBUG
using Varde.Chores;
using Varde.Routines.AddStep;
using Varde.Routines.Define;

namespace Varde.Routines.Catalog.for_Routine.when_steps_are_added;

// The projection-level pin for the children collection. This read model deliberately carries no
// root-level [AddFrom] or [Count] fed by StepAddedToRoutine: that combination leaves the collection
// silently empty while the root value looks right, and it has cost this codebase real time already.
// See Progression/Standing/CompletionLog.cs. If anybody adds one, this spec is what goes red.
public class and_they_land_in_the_order_they_were_written : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _getDressed = StepId.New();
    readonly StepId _clearThePlate = StepId.New();
    readonly ChoreId _reSengen = ChoreId.New();
    ReadModelScenario<Routine> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_morning)
            .Events(
                new RoutineDefined("Morgenrutinen", Anchor.EtterFrokost, MemberId.New(), Weekdays.SchoolDays),
                new StepAddedToRoutine(_getDressed, "Når jeg står opp,", "så tar jeg på meg klær.", _reSengen, 0),
                new StepAddedToRoutine(
                    _clearThePlate,
                    "Når jeg er ferdig med frokost,",
                    "så setter jeg tallerkenen i oppvaskmaskinen.",
                    ChoreId.NotSet,
                    1));

    [Fact] void should_hold_both_steps() => Assert.Equal(2, _scenario.Instance!.Steps.Count());

    [Fact] void should_keep_both_halves_of_each_plan() =>
        Assert.Equal(
            new RoutineStep(
                _clearThePlate,
                "Når jeg er ferdig med frokost,",
                "så setter jeg tallerkenen i oppvaskmaskinen.",
                ChoreId.NotSet,
                1),
            _scenario.Instance!.Steps.Single(step => step.StepId == _clearThePlate));

    [Fact] void should_remember_which_chore_a_step_stands_in_for() =>
        Assert.Equal(_reSengen, _scenario.Instance!.Steps.Single(step => step.StepId == _getDressed).CompletesChore);

    [Fact] void should_read_out_in_the_order_the_day_happens() =>
        Assert.Equal(
            [_getDressed, _clearThePlate],
            _scenario.Instance!.OrderedSteps().Select(step => step.StepId));

    [Fact] void should_know_a_step_of_its_own() => Assert.True(_scenario.Instance!.Has(_clearThePlate));

    [Fact] void should_not_claim_a_step_it_does_not_hold() => Assert.False(_scenario.Instance!.Has(StepId.New()));
}
#endif
