#if DEBUG
using Varde.Planning.Tasks.Register;

using RescheduleTask = Varde.Planning.Tasks.Reschedule.Reschedule;

namespace Varde.Planning.Tasks.Reschedule.when_moving_a_tasks_day;

/// <summary>
/// Friday went past and the tyre place is booked up, so the household says Tuesday instead.
/// </summary>
/// <remarks>
/// Driven by a child, because that is the caller the role gate had to admit for this ruling to mean
/// anything: <c>Drop</c> is the parent's way off the board, so without this a seven-year-old who
/// wrote something down and did not get to it had no exit at all.
/// </remarks>
public class and_it_moves_to_another_day : Specification
{
    readonly HouseholdTaskId _bookTheTyreChange = HouseholdTaskId.New();
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<RescheduleTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child);

        _scenario.Given.ForEventSource(_bookTheTyreChange).ReadModel(
            new HouseholdTask(
                _bookTheTyreChange,
                "Bestille dekkskift",
                Note.None,
                new DueDate(new DateOnly(2026, 3, 20)),
                MemberId.NotSet));
    }

    async Task Because() =>
        _result = await _scenario.Execute(
            new RescheduleTask(_bookTheTyreChange, new DateOnly(2026, 3, 24)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // On the task's own stream, like every other fact about a task, and carrying only where the day
    // went. The day it left is not on the event on purpose — see the remarks on TaskRescheduled.
    [Fact] async Task should_record_the_new_day_on_the_tasks_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<TaskRescheduled>(
            _bookTheTyreChange,
            @event => @event.Due.Value == new DateOnly(2026, 3, 24));

    [Fact] async Task should_append_nothing_besides_the_move() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
