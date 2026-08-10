#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using Varde.Routines.Today;

namespace Varde.Routines.for_StepRevelation.when_composing_a_members_day;

// Anchor order is the order the day happens — that is what the Anchor enum's numbering is for. This
// also pins the three things that keep a day off the screen: somebody else's routine, a routine
// retired, and a routine whose days do not include today.
public class and_the_household_has_written_several_routines : given.a_members_day
{
    readonly RoutineId _bedtime = RoutineId.New();
    readonly RoutineId _saturdayOnly = RoutineId.New();
    readonly RoutineId _retired = RoutineId.New();
    readonly RoutineId _herBrothersMorning = RoutineId.New();
    readonly MemberId _herBrother = MemberId.New();
    List<RoutineToday> _day = null!;

    void Because() => _day =
        [
            .. StepRevelation.ForDay(
                [
                    new Routine(
                        _bedtime,
                        "Leggetid",
                        Anchor.FørLeggetid,
                        Emily,
                        Weekdays.EveryDay,
                        [Step(StepId.New(), "Når klokken er lagt,", "så pusser jeg tenner.", 0)]),
                    TheMorningRoutine(TheThreeSteps()),
                    new Routine(
                        _saturdayOnly,
                        "Lørdagsrutinen",
                        Anchor.EtterFrokost,
                        Emily,
                        Weekdays.Weekend,
                        [Step(StepId.New(), "Når jeg har spist,", "så vanner jeg plantene.", 0)]),
                    new Routine(
                        _retired,
                        "Etter skolen",
                        Anchor.EtterSkolen,
                        Emily,
                        Weekdays.SchoolDays,
                        [Step(StepId.New(), "Når jeg kommer hjem,", "så henger jeg opp jakken.", 0)],
                        IsRetired: true),
                    new Routine(
                        _herBrothersMorning,
                        "Morgenrutinen",
                        Anchor.NårJegVåkner,
                        _herBrother,
                        Weekdays.EveryDay,
                        [Step(StepId.New(), "Når jeg står opp,", "så rer jeg sengen.", 0)])
                ],
                TheLogWith(),
                Emily,
                Wednesday,
                period: null)
        ];

    [Fact] void should_show_only_the_routines_that_run_today() => Assert.Equal(2, _day.Count);

    [Fact] void should_put_them_in_the_order_the_day_happens() =>
        Assert.Equal([Morning, _bedtime], _day.Select(routine => routine.RoutineId));

    [Fact] void should_leave_out_a_routine_whose_days_do_not_include_today() =>
        Assert.DoesNotContain(_day, routine => routine.RoutineId == _saturdayOnly);

    [Fact] void should_leave_out_a_retired_routine() =>
        Assert.DoesNotContain(_day, routine => routine.RoutineId == _retired);

    [Fact] void should_leave_out_someone_elses_routine() =>
        Assert.DoesNotContain(_day, routine => routine.RoutineId == _herBrothersMorning);

    [Fact] void should_say_of_each_whether_the_plan_has_ever_been_rehearsed() =>
        Assert.All(_day, routine => Assert.False(routine.HasBeenRehearsed));
}
#endif
