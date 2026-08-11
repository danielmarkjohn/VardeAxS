#if DEBUG
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Reschedule;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_task_is_rescheduled;

/// <summary>
/// A dated task becomes an undated one, and stops being late from then on.
/// </summary>
/// <remarks>
/// The whole point of the move, seen from the board: a task with no date is never overdue, because
/// nothing was promised and so nothing was missed. This is what turns a red row back into an
/// ordinary one without the household having to lie that the leak was fixed.
/// </remarks>
public class and_its_day_is_taken_off : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_fixTheLeak)
            .Events(
                new TaskAdded(
                    "Fikse lekkasjen under vasken",
                    Note.None,
                    new DateOnly(2026, 3, 20),
                    _mum),
                new TaskRescheduled(DueDate.NotSet));

    [Fact] void should_have_no_day_at_all() => Assert.False(_scenario.Instance!.Due.IsSet);

    [Fact] void should_never_be_overdue_again() =>
        Assert.False(_scenario.Instance!.Due.IsOverdueOn(new DateOnly(2027, 1, 1)));

    [Fact] void should_not_be_due_today_either() =>
        Assert.False(_scenario.Instance!.Due.IsDueOn(new DateOnly(2026, 3, 20)));

    [Fact] void should_keep_what_needs_doing() =>
        Assert.Equal("Fikse lekkasjen under vasken", _scenario.Instance!.Title.Value);

    [Fact] void should_still_be_open() => Assert.True(_scenario.Instance!.IsOpen());
}
#endif
