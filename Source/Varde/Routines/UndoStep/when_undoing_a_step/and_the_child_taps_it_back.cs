#if DEBUG
using Varde.Routines.CompleteStep;
using Varde.Routines.Progress;

using UndoRoutineStep = Varde.Routines.UndoStep.UndoStep;

namespace Varde.Routines.UndoStep.when_undoing_a_step;

// The tap that makes the whole surface safe to use. Nothing in this app is one-way, and a
// seven-year-old tapping a list in a hallway will get one wrong.
public class and_the_child_taps_it_back : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _clearThePlate = StepId.New();
    readonly StepCompletionId _todaysTick = StepCompletionId.New();
    readonly CommandScenario<UndoRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

        // Yesterday's tick of the same step is seeded on purpose: the un-tick has to name one entry,
        // and naming only the step would leave a day in the past quietly losing its record.
        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberRoutineLog(
                _emily,
                [
                    new RoutineStepDone(
                        StepCompletionId.New(),
                        _morning,
                        _clearThePlate,
                        "så setter jeg tallerkenen i oppvaskmaskinen.",
                        _today.AddDays(-1)),
                    new RoutineStepDone(
                        _todaysTick,
                        _morning,
                        _clearThePlate,
                        "så setter jeg tallerkenen i oppvaskmaskinen.",
                        _today)
                ]));
    }

    async Task Because() => _result = await _scenario.Execute(new UndoRoutineStep(_emily, _morning, _clearThePlate));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_take_back_todays_tick_and_not_yesterdays() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepUndone>(
            _emily,
            @event =>
                @event.StepCompletionId == _todaysTick &&
                @event.RoutineId == _morning &&
                @event.StepId == _clearThePlate);

    [Fact] async Task should_append_nothing_besides_the_undo() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
