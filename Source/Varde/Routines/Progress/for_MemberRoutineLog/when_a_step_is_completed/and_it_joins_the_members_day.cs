#if DEBUG
using Varde.Household.Members.Add;
using Varde.Routines.CompleteStep;

namespace Varde.Routines.Progress.for_MemberRoutineLog.when_a_step_is_completed;

// The projection-level pin for the children collection on the member's side. As on Routine, there is
// deliberately no root-level [AddFrom] or [Count] fed by RoutineStepCompleted here: one event feeding
// both leaves the collection silently empty while the root value looks correct. See
// Progression/Standing/CompletionLog.cs for the full account of what that cost.
public class and_it_joins_the_members_day : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _clearThePlate = StepId.New();
    readonly StepCompletionId _tick = StepCompletionId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberRoutineLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new RoutineStepCompleted(
                    _tick,
                    _morning,
                    _clearThePlate,
                    "så setter jeg tallerkenen i oppvaskmaskinen.",
                    _saturday));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_record_what_she_did_as_the_plan_read_at_the_time() =>
        Assert.Equal(
            new RoutineStepDone(
                _tick,
                _morning,
                _clearThePlate,
                "så setter jeg tallerkenen i oppvaskmaskinen.",
                _saturday),
            _scenario.Instance!.Steps.Single());

    [Fact] void should_say_the_step_is_done_that_day() =>
        Assert.True(_scenario.Instance!.IsDone(_clearThePlate, _saturday));

    [Fact] void should_not_say_the_step_is_done_on_another_day() =>
        Assert.False(_scenario.Instance!.IsDone(_clearThePlate, _saturday.AddDays(1)));

    [Fact] void should_name_the_tick_so_it_can_be_taken_back() =>
        Assert.Equal(_tick, _scenario.Instance!.CompletionFor(_clearThePlate, _saturday));

    [Fact] void should_count_the_step_towards_that_routines_day() =>
        Assert.Equal([_clearThePlate], _scenario.Instance!.DoneOn(_morning, _saturday));
}
#endif
