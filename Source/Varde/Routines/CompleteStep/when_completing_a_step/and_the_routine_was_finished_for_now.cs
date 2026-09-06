#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;
using Varde.Routines.SetAside;
using TickStep = Varde.Routines.CompleteStep.CompleteStep;

namespace Varde.Routines.CompleteStep.when_completing_a_step;

// pi-lens-ignore: lsp:CS0246
public class and_the_routine_was_finished_for_now : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _first = StepId.New();
    readonly StepId _second = StepId.New();
    readonly CommandScenario<TickStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);
        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberRoutineLog(
                _emily,
                [new RoutineStepDone(StepCompletionId.New(), _morning, _first, "first", _today)]));
        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberRoutinesSetAside(
                _emily,
                [new RoutineSetAsideState(_morning, _today, true)]));
        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.NårJegVåkner,
                _emily,
                Weekdays.EveryDay,
                [
                    new RoutineStep(_first, "first", "done", ChoreId.NotSet, 0),
                    new RoutineStep(_second, "second", "done", ChoreId.NotSet, 1)
                ]));
    }

    async Task Because() => _result = await _scenario.Execute(new TickStep(_emily, _morning, _second));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_record_the_tick() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepCompleted>(
            _emily,
            @event => @event.StepId == _second && @event.DoneOn == _today);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_bring_the_routine_back() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineResumedForToday>(
            _emily,
            @event => @event.RoutineId == _morning && @event.ResumedOn == _today);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_append_only_the_tick_and_the_return() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(1);
}
#endif
