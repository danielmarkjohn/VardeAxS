#if DEBUG
using Varde.Planning.Tasks.Register;

using RescheduleTask = Varde.Planning.Tasks.Reschedule.Reschedule;

namespace Varde.Planning.Tasks.Reschedule.when_moving_a_tasks_day;

/// <summary>
/// The leak under the sink wants doing, not scheduling, so the day comes off.
/// </summary>
/// <remarks>
/// ⚠ <b>The escape this ruling is really about.</b> Moving a date forward keeps a household on the
/// treadmill it is trying to step off; taking it away says the honest thing, which is that nobody
/// promised a day. <c>Add</c> already names <see cref="DueDate.NotSet"/> as the intended value for
/// an undated task rather than a degenerate one, and this is the same value arriving later.
/// <para>
/// It is also the spec that goes red if somebody "tidies" the command by refusing an unset date —
/// which reads like input validation and would make the one answer that removes a debt unreachable.
/// The same shape has already bitten this project once, on the form that gated Save on typing a PIN.
/// </para>
/// </remarks>
public class and_the_day_is_taken_off_altogether : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<RescheduleTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent);

        _scenario.Given.ForEventSource(_fixTheLeak).ReadModel(
            new HouseholdTask(
                _fixTheLeak,
                "Fikse lekkasjen under vasken",
                Note.None,
                new DueDate(new DateOnly(2026, 3, 20)),
                _mum));
    }

    async Task Because() =>
        _result = await _scenario.Execute(new RescheduleTask(_fixTheLeak, DueDate.NotSet));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_that_it_now_has_no_day() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<TaskRescheduled>(
            _fixTheLeak,
            @event => !@event.Due.IsSet);

    [Fact] async Task should_append_nothing_besides_the_move() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
