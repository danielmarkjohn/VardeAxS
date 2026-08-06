#if DEBUG
using Varde.Chores;
using Varde.Routines.Define;

namespace Varde.Routines.Catalog.for_Routine.when_a_routine_is_defined;

public class and_it_holds_what_the_day_needs : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<Routine> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_morning)
            .Events(new RoutineDefined("Morgenrutinen", Anchor.EtterFrokost, _emily, Weekdays.SchoolDays));

    [Fact] void should_stand_on_the_routines_own_id() => Assert.Equal(_morning, _scenario.Instance!.Id);

    [Fact] void should_show_what_the_routine_is_called() =>
        Assert.Equal("Morgenrutinen", _scenario.Instance!.Title.Value);

    [Fact] void should_show_the_moment_in_the_day_it_starts_at() =>
        Assert.Equal(Anchor.EtterFrokost, _scenario.Instance!.Anchor);

    [Fact] void should_show_whose_routine_it_is() => Assert.Equal(_emily, _scenario.Instance!.BelongsTo);

    [Fact] void should_show_the_days_it_runs_on() => Assert.Equal(Weekdays.SchoolDays, _scenario.Instance!.Days);

    [Fact] void should_start_out_with_no_steps() => Assert.Empty(_scenario.Instance!.Steps);

    // The flag the module's whole effect size leans on starts false. A plan nobody has said out loud
    // is not broken and is not flagged — it simply has not had the thing done to it that makes plans
    // work.
    [Fact] void should_start_out_never_having_been_rehearsed() =>
        Assert.False(_scenario.Instance!.HasBeenRehearsed);

    [Fact] void should_start_out_part_of_the_day() => Assert.False(_scenario.Instance!.IsRetired);
}
#endif
