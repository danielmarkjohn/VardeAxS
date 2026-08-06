#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

namespace Varde.Routines.Rehearsal.when_rehearsing_a_routine;

// The one thing the evidence says a plan needs before it works, and the one thing no competitor
// models. Everything else in this module is machinery around this fact being true.
public class and_the_child_walks_through_it_once : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly RoutineId _morning = RoutineId.New();
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<Rehearse> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.EtterFrokost,
                _emily,
                Weekdays.SchoolDays,
                [new RoutineStep(StepId.New(), "Når jeg er ferdig,", "så rydder jeg tallerkenen.", ChoreId.NotSet, 0)]));
    }

    async Task Because() => _result = await _scenario.Execute(new Rehearse(_morning));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // The rehearser is the routine's owner, not whoever was holding the tablet — a parent tapping
    // through it beside her is exactly what rehearsing means here.
    [Fact] async Task should_record_that_the_plan_has_been_said_out_loud_by_the_child_it_belongs_to() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineRehearsed>(
            _morning,
            @event => @event.RehearsedBy == _emily && @event.RehearsedOn == _today);

    [Fact] async Task should_append_nothing_besides_the_rehearsal() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
