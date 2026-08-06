#if DEBUG
using Varde.Household.Members.Add;
using Varde.Routines.CompleteStep;
using Varde.Routines.UndoStep;

namespace Varde.Routines.Progress.for_MemberRoutineLog.when_a_step_is_undone;

// The tick leaves without a trace, on purpose. A "was undone" mark would be a small accusation kept
// about a child, and this module does not keep those — the step simply goes back to not being done.
public class and_the_day_reads_as_though_it_never_happened : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _clearThePlate = StepId.New();
    readonly StepId _brushTeeth = StepId.New();
    readonly StepCompletionId _plateTick = StepCompletionId.New();
    readonly StepCompletionId _teethTick = StepCompletionId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberRoutineLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new RoutineStepCompleted(_plateTick, _morning, _clearThePlate, "så rydder jeg tallerkenen.", _saturday),
                new RoutineStepCompleted(_teethTick, _morning, _brushTeeth, "så pusser jeg tenner.", _saturday),
                new RoutineStepUndone(_plateTick, _morning, _clearThePlate));

    [Fact] void should_drop_the_tick_that_was_taken_back() =>
        Assert.False(_scenario.Instance!.IsDone(_clearThePlate, _saturday));

    [Fact] void should_leave_the_other_tick_standing() =>
        Assert.True(_scenario.Instance!.IsDone(_brushTeeth, _saturday));

    [Fact] void should_leave_no_trace_of_the_tick_in_the_days_record() =>
        Assert.Equal([_brushTeeth], _scenario.Instance!.DoneOn(_morning, _saturday));

    [Fact] void should_let_the_step_be_ticked_again() =>
        Assert.Null(_scenario.Instance!.CompletionFor(_clearThePlate, _saturday));
}
#endif
