#if DEBUG
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// A projection that is behind gives a day where nothing is ticked yet. That is the right answer and
// it is not worth a crash — the child sees her first step, taps it, and the record catches up.
public class and_the_members_record_has_not_caught_up : given.a_members_day
{
    RoutineToday _day = null!;

    void Because() => _day = StepRevelation
        .ForDay([TheMorningRoutine(TheThreeSteps())], null, Emily, Wednesday, period: null)
        .Single();

    [Fact] void should_still_hand_over_the_plan() => Assert.Equal(3, _day.StepCount);

    [Fact] void should_put_the_first_step_next() => Assert.Equal(GetDressed, _day.NextStepId);

    [Fact] void should_count_nothing_done() => Assert.Equal(0, _day.StepsDone);

    [Fact] void should_not_call_the_routine_finished() => Assert.False(_day.IsFinished);
}
#endif
