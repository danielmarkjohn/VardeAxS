#if DEBUG
using Varde.Chores;

using DefineRoutine = Varde.Routines.Define.Define;

namespace Varde.Routines.Define.when_defining_a_routine;

// There is no household routine. Two children in the same house have different mornings, and a plan
// belonging to everybody is a plan nobody rehearsed.
public class and_it_belongs_to_nobody : given.a_parent_defining_a_routine
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineRoutine("Morgenrutinen", Anchor.EtterFrokost, MemberId.NotSet, Weekdays.EveryDay));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_whose_routine_it_is() =>
        Result.ShouldHaveValidationErrorFor(RoutinesMessages.Define_MustBelongToSomeone);
}
#endif
