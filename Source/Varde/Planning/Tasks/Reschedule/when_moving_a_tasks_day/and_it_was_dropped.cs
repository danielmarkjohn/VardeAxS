#if DEBUG
using Varde.Planning.Tasks.Register;

using RescheduleTask = Varde.Planning.Tasks.Reschedule.Reschedule;

namespace Varde.Planning.Tasks.Reschedule.when_moving_a_tasks_day;

/// <summary>
/// The neighbour's leak, not ours — and giving it a new day would put it back on the board sideways.
/// </summary>
/// <remarks>
/// Refused rather than quietly reopening it. <c>Tasks/Reopen</c> is the way back, and the refusal
/// names it, so the household is told the route rather than left with a move that appeared to work
/// and changed nothing anybody could see.
/// </remarks>
public class and_it_was_dropped : Specification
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
                _mum,
                IsDropped: true));
    }

    async Task Because() =>
        _result = await _scenario.Validate(
            new RescheduleTask(_fixTheLeak, new DateOnly(2026, 3, 24)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_has_to_be_reopened_first() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.Reschedule_MustNotBeDropped);
}
#endif
