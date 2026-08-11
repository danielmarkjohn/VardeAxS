#if DEBUG
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// The plan is a guide, not a gate. Doing the teeth before getting dressed is allowed, changes
// nothing, and simply means the next step is the first one still outstanding. An app that refused
// out-of-order taps would be correcting a child for doing the right things in the wrong order.
public class and_a_later_step_is_ticked_before_an_earlier_one : given.a_members_day
{
    RoutineToday _day = null!;

    void Because() => _day = StepRevelation
        .ForDay([TheMorningRoutine(TheThreeSteps())], TheLogWith(BrushTeeth), Emily, Wednesday, period: null)
        .Single();

    [Fact] void should_put_the_first_outstanding_step_next() => Assert.Equal(GetDressed, _day.NextStepId);

    [Fact] void should_still_credit_the_step_she_did() =>
        Assert.True(_day.Steps.Single(step => step.StepId == BrushTeeth).IsDone);

    [Fact] void should_count_one_done() => Assert.Equal(1, _day.StepsDone);

    [Fact] void should_leave_the_steps_in_the_plans_own_order() =>
        Assert.Equal([GetDressed, EatBreakfast, BrushTeeth], _day.Steps.Select(step => step.StepId));
}
#endif
