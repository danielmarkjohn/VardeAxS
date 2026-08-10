#if DEBUG
using Varde.Chores;

using DefineRoutine = Varde.Routines.Define.Define;

namespace Varde.Routines.Define.when_defining_a_routine;

public class and_no_day_is_picked_for_it : given.a_parent_defining_a_routine
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineRoutine("Morgenrutinen", Anchor.EtterFrokost, MemberId.New(), Weekdays.None));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_at_least_one_day() =>
        Result.ShouldHaveValidationErrorFor(RoutinesMessages.Define_DaysMustHaveADay);
}
#endif
