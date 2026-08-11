#if DEBUG
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// The chain is the thing worth celebrating, once, at the end — not each link. A screen that
// congratulates every tap teaches that the tap is the achievement.
public class and_every_step_is_ticked : given.a_members_day
{
    RoutineToday _day = null!;

    void Because() => _day = StepRevelation
        .ForDay(
            [TheMorningRoutine(TheThreeSteps())],
            TheLogWith(GetDressed, EatBreakfast, BrushTeeth),
            Emily,
            Wednesday,
            period: null)
        .Single();

    [Fact] void should_call_the_routine_finished() => Assert.True(_day.IsFinished);

    [Fact] void should_have_nothing_left_to_put_in_front_of_her() => Assert.Equal(StepId.NotSet, _day.NextStepId);

    [Fact] void should_hand_over_no_sentence_to_render() => Assert.Empty(_day.NextPlan);

    [Fact] void should_count_every_step_done() => Assert.Equal(3, _day.StepsDone);

    [Fact] void should_count_nothing_remaining() => Assert.Equal(0, _day.StepsRemaining);

    [Fact] void should_mark_no_step_as_next() => Assert.DoesNotContain(_day.Steps, step => step.IsNext);
}
#endif
