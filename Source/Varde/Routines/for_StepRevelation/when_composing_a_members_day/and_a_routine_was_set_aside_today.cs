#if DEBUG
using Varde.Routines.SetAside;
using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// pi-lens-ignore: lsp:CS0246
public class and_a_routine_was_set_aside_today : given.a_members_day
{
    List<RoutineToday> _day = null!;

    void Because() => _day =
    [
        .. StepRevelation.ForDay(
            [TheMorningRoutine(TheThreeSteps())],
            TheLogWith(GetDressed),
            Emily,
            Wednesday,
            null,
            new MemberRoutinesSetAside(
                Emily,
                [new RoutineSetAsideState(Morning, Wednesday, true)]))
    ];

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_leave_the_closed_routine_off_the_day() => Assert.Empty(_day);
}
#endif
