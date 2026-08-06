#if DEBUG
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Reassign;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_task_is_reassigned;

public class and_it_moves_to_the_new_owner : Specification
{
    readonly HouseholdTaskId _bookTheTyreChange = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_bookTheTyreChange)
            .Events(
                new TaskAdded("Bestille dekkskift", Note.None, new DateOnly(2026, 3, 20), _mum),
                new TaskReassigned(_dad),
                new TaskReassigned(MemberId.NotSet));

    // The last word wins, and the last word here is nobody. A task handed back is genuinely
    // unassigned rather than quietly still the first owner's problem.
    [Fact] void should_end_up_with_whoever_gets_to_it() =>
        Assert.Equal(MemberId.NotSet, _scenario.Instance!.Owner);

    [Fact] void should_count_as_unassigned() => Assert.True(_scenario.Instance!.IsUnassigned());

    [Fact] void should_still_be_open() => Assert.True(_scenario.Instance!.IsOpen());

    [Fact] void should_keep_what_needs_doing() =>
        Assert.Equal("Bestille dekkskift", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_the_day_it_is_wanted_by() =>
        Assert.Equal(new DateOnly(2026, 3, 20), _scenario.Instance!.Due.Value);
}
#endif
