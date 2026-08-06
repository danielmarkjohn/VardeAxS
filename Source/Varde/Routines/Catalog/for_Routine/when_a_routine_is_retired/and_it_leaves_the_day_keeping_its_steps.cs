#if DEBUG
using Varde.Chores;
using Varde.Routines.AddStep;
using Varde.Routines.Define;
using Varde.Routines.Retire;

namespace Varde.Routines.Catalog.for_Routine.when_a_routine_is_retired;

public class and_it_leaves_the_day_keeping_its_steps : Specification
{
    readonly RoutineId _afterSchool = RoutineId.New();
    ReadModelScenario<Routine> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_afterSchool)
            .Events(
                new RoutineDefined("Etter skolen", Anchor.EtterSkolen, MemberId.New(), Weekdays.SchoolDays),
                new StepAddedToRoutine(
                    StepId.New(),
                    "Når jeg kommer hjem,",
                    "så henger jeg opp jakken.",
                    ChoreId.NotSet,
                    0),
                new RoutineRetired());

    [Fact] void should_be_out_of_the_day() => Assert.True(_scenario.Instance!.IsRetired);

    // Retired, not deleted: the plan that once worked is worth looking back at, which is a different
    // reason from the chore catalogue's — a chore stays because money is owed against it.
    [Fact] void should_keep_the_plan_it_held() => Assert.Single(_scenario.Instance!.Steps);

    [Fact] void should_not_run_on_a_day_it_used_to() =>
        Assert.False(_scenario.Instance!.RunsOn(new DateOnly(2026, 3, 10)));
}
#endif
