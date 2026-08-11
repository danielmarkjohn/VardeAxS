#if DEBUG
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Reschedule;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_task_is_rescheduled;

/// <summary>
/// Moved twice, and the register holds one day.
/// </summary>
/// <remarks>
/// ⚠ <b>Two moves on purpose, and the assertion that matters is the one that cannot be written.</b>
/// There is no property here holding 20 March, and none counting that the day changed twice —
/// <c>SetFrom</c> overwrites, and <c>TaskRescheduled</c> carries no previous day. A tally
/// of postponements is a debt ledger with a gentler name, and this projection is where one would
/// otherwise accumulate.
/// </remarks>
public class and_it_lands_on_the_new_day : Specification
{
    readonly HouseholdTaskId _bookTheTyreChange = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_bookTheTyreChange)
            .Events(
                new TaskAdded("Bestille dekkskift", Note.None, new DateOnly(2026, 3, 20), _mum),
                new TaskRescheduled(new DateOnly(2026, 3, 24)),
                new TaskRescheduled(new DateOnly(2026, 3, 27)));

    [Fact] void should_stand_on_the_tasks_own_id() =>
        Assert.Equal(_bookTheTyreChange, _scenario.Instance!.Id);

    [Fact] void should_be_wanted_on_the_day_it_was_last_moved_to() =>
        Assert.Equal(new DateOnly(2026, 3, 27), _scenario.Instance!.Due.Value);

    [Fact] void should_no_longer_be_overdue_on_the_day_it_first_missed() =>
        Assert.False(_scenario.Instance!.Due.IsOverdueOn(new DateOnly(2026, 3, 21)));

    [Fact] void should_keep_what_needs_doing() =>
        Assert.Equal("Bestille dekkskift", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_whoever_took_it_on() =>
        Assert.Equal(_mum, _scenario.Instance!.Owner);

    [Fact] void should_still_be_open() => Assert.True(_scenario.Instance!.IsOpen());

    [Fact] void should_not_be_done() => Assert.False(_scenario.Instance!.IsDone);

    [Fact] void should_not_be_dropped() => Assert.False(_scenario.Instance!.IsDropped);
}
#endif
