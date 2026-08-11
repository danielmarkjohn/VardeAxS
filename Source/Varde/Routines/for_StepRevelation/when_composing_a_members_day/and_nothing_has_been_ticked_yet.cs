#if DEBUG
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// The surface a seven-year-old actually meets. A twelve-item list is a demand; one sentence is a
// plan. Everything here exists so a screen can render exactly one step without doing any thinking of
// its own.
public class and_nothing_has_been_ticked_yet : given.a_members_day
{
    RoutineToday _day = null!;

    void Because() => _day = StepRevelation
        .ForDay([TheMorningRoutine(TheThreeSteps())], TheLogWith(), Emily, Wednesday, period: null)
        .Single();

    [Fact] void should_put_the_first_step_next() => Assert.Equal(GetDressed, _day.NextStepId);

    // The whole if-then sentence, not a bare imperative. That phrasing is the mechanic, and a surface
    // that renders only the action has quietly stopped doing the thing the evidence is about.
    [Fact] void should_hand_over_the_whole_if_then_sentence_ready_to_render() =>
        Assert.Equal("Når jeg står opp, så tar jeg på meg klær.", _day.NextPlan);

    [Fact] void should_hand_over_both_halves_apart_as_well() =>
        Assert.Equal(
            ("Når jeg står opp,", "så tar jeg på meg klær."),
            (_day.NextWhen.Value, _day.NextThen.Value));

    [Fact] void should_mark_exactly_one_step_as_next() =>
        Assert.Single(_day.Steps, step => step.IsNext);

    [Fact] void should_count_nothing_done_yet() => Assert.Equal(0, _day.StepsDone);

    // Phrased as what is left, never as what is behind. There is no missed count on this type and
    // there must never be one.
    [Fact] void should_say_how_many_are_still_ahead_of_her() => Assert.Equal(3, _day.StepsRemaining);

    [Fact] void should_not_call_the_routine_finished() => Assert.False(_day.IsFinished);

    [Fact] void should_still_carry_every_step_so_the_chain_can_be_shown() => Assert.Equal(3, _day.StepCount);
}
#endif
