#if DEBUG
using Varde.Chores;

using DefineRoutine = Varde.Routines.Define.Define;

namespace Varde.Routines.Define.when_defining_a_routine;

public class and_it_hangs_off_an_event_in_the_day : given.a_parent_defining_a_routine
{
    readonly MemberId _emily = MemberId.New();

    async Task Because() => Result = await Scenario.Execute(
        new DefineRoutine("Morgenrutinen", Anchor.EtterFrokost, _emily, Weekdays.SchoolDays));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_plan_against_the_moment_it_starts_at() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RoutineDefined>(
            @event =>
                @event.Title.Value == "Morgenrutinen" &&
                @event.Anchor == Anchor.EtterFrokost &&
                @event.BelongsTo == _emily &&
                @event.Days == Weekdays.SchoolDays);

    [Fact] async Task should_append_nothing_besides_the_definition() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
