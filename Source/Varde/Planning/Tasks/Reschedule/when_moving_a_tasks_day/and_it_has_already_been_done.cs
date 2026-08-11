#if DEBUG
using Varde.Planning.Tasks.Register;

using RescheduleTask = Varde.Planning.Tasks.Reschedule.Reschedule;

namespace Varde.Planning.Tasks.Reschedule.when_moving_a_tasks_day;

/// <summary>
/// Somebody on a phone gives a new day to a task that was ticked off an hour ago.
/// </summary>
public class and_it_has_already_been_done : Specification
{
    readonly HouseholdTaskId _bookTheTyreChange = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<RescheduleTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent);

        _scenario.Given.ForEventSource(_bookTheTyreChange).ReadModel(
            new HouseholdTask(
                _bookTheTyreChange,
                "Bestille dekkskift",
                Note.None,
                new DueDate(new DateOnly(2026, 3, 20)),
                _mum,
                IsDone: true));
    }

    async Task Because() =>
        _result = await _scenario.Validate(
            new RescheduleTask(_bookTheTyreChange, new DateOnly(2026, 3, 24)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_there_is_no_day_left_to_move() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.Reschedule_MustNotBeDone);
}
#endif
