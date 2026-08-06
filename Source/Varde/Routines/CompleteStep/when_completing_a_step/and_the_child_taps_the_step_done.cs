#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;

using TickStep = Varde.Routines.CompleteStep.CompleteStep;

namespace Varde.Routines.CompleteStep.when_completing_a_step;

public class and_the_child_taps_the_step_done : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _clearThePlate = StepId.New();
    readonly CommandScenario<TickStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_emily).ReadModel(new MemberRoutineLog(_emily, []));

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.EtterFrokost,
                _emily,
                Weekdays.SchoolDays,
                [
                    new RoutineStep(
                        _clearThePlate,
                        "Når jeg er ferdig med frokost,",
                        "så setter jeg tallerkenen i oppvaskmaskinen.",
                        ChoreId.NotSet,
                        0)
                ]));
    }

    async Task Because() => _result = await _scenario.Execute(new TickStep(_emily, _morning, _clearThePlate));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // On the member's stream, not the routine's: doing a step is a fact about a person's day. The
    // action is copied onto the event so rewording the plan later cannot rewrite what she did.
    [Fact] async Task should_record_the_tick_in_the_members_own_day() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepCompleted>(
            _emily,
            @event =>
                @event.StepCompletionId.Value != Guid.Empty &&
                @event.RoutineId == _morning &&
                @event.StepId == _clearThePlate &&
                @event.Then.Value == "så setter jeg tallerkenen i oppvaskmaskinen." &&
                @event.DoneOn == _today);

    [Fact] async Task should_append_nothing_besides_the_tick() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
