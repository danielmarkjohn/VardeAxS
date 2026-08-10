#if DEBUG
using Varde.Chores;

using DefineRoutine = Varde.Routines.Define.Define;

namespace Varde.Routines.Define.when_defining_a_routine;

// An anchorless routine is the failure this module exists to avoid: without a moment in the day to
// hang off, the only thing left to fire it is a clock, and a clock is what a seven-year-old cannot
// use as a budget.
public class and_no_anchor_is_chosen : given.a_parent_defining_a_routine
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineRoutine("Morgenrutinen", Anchor.None, MemberId.New(), Weekdays.EveryDay));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_the_moment_in_the_day_it_starts_at() =>
        Result.ShouldHaveValidationErrorFor(RoutinesMessages.Define_AnchorMustBeChosen);
}
#endif
