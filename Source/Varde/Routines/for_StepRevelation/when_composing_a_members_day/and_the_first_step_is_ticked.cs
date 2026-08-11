#if DEBUG
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

public class and_the_first_step_is_ticked : given.a_members_day
{
    RoutineToday _day = null!;

    void Because() => _day = StepRevelation
        .ForDay([TheMorningRoutine(TheThreeSteps())], TheLogWith(GetDressed), Emily, Wednesday, period: null)
        .Single();

    [Fact] void should_move_next_along_to_the_second_step() => Assert.Equal(EatBreakfast, _day.NextStepId);

    [Fact] void should_show_the_second_steps_sentence() =>
        Assert.Equal("Når jeg er kledd, så spiser jeg frokost.", _day.NextPlan);

    [Fact] void should_mark_the_ticked_step_as_done() =>
        Assert.True(_day.Steps.Single(step => step.StepId == GetDressed).IsDone);

    [Fact] void should_not_mark_the_ticked_step_as_next() =>
        Assert.False(_day.Steps.Single(step => step.StepId == GetDressed).IsNext);

    [Fact] void should_count_one_done() => Assert.Equal(1, _day.StepsDone);

    [Fact] void should_count_two_still_ahead() => Assert.Equal(2, _day.StepsRemaining);

    [Fact] void should_not_call_the_routine_finished() => Assert.False(_day.IsFinished);
}
#endif
