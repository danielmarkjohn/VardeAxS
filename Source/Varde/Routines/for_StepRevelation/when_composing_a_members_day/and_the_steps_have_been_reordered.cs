#if DEBUG
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// Socks before shoes. The steps arrive from the projection in no guaranteed order, so this pins that
// the composed day sorts by the plan's own positions rather than by whatever the collection happened
// to hand over — and that "next" follows the reordered plan, not the order the steps were typed in.
public class and_the_steps_have_been_reordered : given.a_members_day
{
    RoutineToday _day = null!;

    void Because() => _day = StepRevelation
        .ForDay(
            [
                TheMorningRoutine(
                    Step(GetDressed, "Når jeg har spist,", "så tar jeg på meg klær.", 2),
                    Step(EatBreakfast, "Når jeg står opp,", "så spiser jeg frokost.", 0),
                    Step(BrushTeeth, "Når jeg har spist,", "så pusser jeg tenner.", 1))
            ],
            TheLogWith(),
            Emily,
            Wednesday,
            period: null)
        .Single();

    [Fact] void should_read_out_in_the_plans_order() =>
        Assert.Equal([EatBreakfast, BrushTeeth, GetDressed], _day.Steps.Select(step => step.StepId));

    [Fact] void should_put_the_step_that_now_comes_first_next() => Assert.Equal(EatBreakfast, _day.NextStepId);

    [Fact] void should_carry_each_steps_place_so_a_screen_can_say_how_far_along_she_is() =>
        Assert.Equal([0, 1, 2], _day.Steps.Select(step => step.Position));
}
#endif
