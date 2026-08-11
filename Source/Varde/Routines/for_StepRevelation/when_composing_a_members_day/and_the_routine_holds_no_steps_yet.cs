#if DEBUG
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// An empty routine is not finished. Telling a child she completed a plan with nothing in it is the
// app lying to her, and the zero-of-zero case is exactly where a naive "done == count" would.
public class and_the_routine_holds_no_steps_yet : given.a_members_day
{
    RoutineToday _day = null!;

    void Because() => _day = StepRevelation
        .ForDay([TheMorningRoutine()], TheLogWith(), Emily, Wednesday, period: null)
        .Single();

    [Fact] void should_not_call_the_routine_finished() => Assert.False(_day.IsFinished);

    [Fact] void should_have_nothing_to_put_in_front_of_her() => Assert.Equal(StepId.NotSet, _day.NextStepId);

    [Fact] void should_count_no_steps_at_all() => Assert.Equal(0, _day.StepCount);
}
#endif
