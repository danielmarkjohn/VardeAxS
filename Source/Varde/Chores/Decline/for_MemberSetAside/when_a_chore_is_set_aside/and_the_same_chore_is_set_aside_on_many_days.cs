#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Chores.Decline.for_MemberSetAside.when_a_chore_is_set_aside;

/// <summary>
/// The spec that defends D10, and the reason the children are keyed on the chore.
/// </summary>
/// <remarks>
/// Three declines of one chore across three days leave <b>one</b> entry carrying the latest date —
/// never a row per decline. That is what makes "declined 3 times this week" unrepresentable without
/// somebody deliberately adding a new projection, rather than one <c>GROUP BY</c> away from existing.
/// A stored history of refusals is a compliance metric with a friendly name, and it would be written
/// by somebody with entirely good intentions inside a year.
/// <para>
/// If this goes red because the collection now holds three entries, the storage shape has been
/// relaxed and the decline has stopped being free. Read
/// <c>Planning/Decisions/DECIDED-D10-a-decline-is-free.md</c> before changing it.
/// </para>
/// </remarks>
public class and_the_same_chore_is_set_aside_on_many_days : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _theDishwasher = ChoreId.New();
    readonly DateOnly _thursday = new(2026, 3, 12);
    readonly DateOnly _friday = new(2026, 3, 13);
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberSetAside> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new ChoreSetAsideForToday(_theDishwasher, _thursday),
                new ChoreSetAsideForToday(_theDishwasher, _friday),
                new ChoreSetAsideForToday(_theDishwasher, _saturday));

    [Fact] void should_keep_one_entry_for_the_chore_rather_than_one_per_decline() =>
        Assert.Single(_scenario.Instance!.SetAside);

    [Fact] void should_remember_only_the_latest_day() =>
        Assert.Equal(_saturday, _scenario.Instance!.SetAside.Single().SetAsideOn);

    // And so the earlier days are simply not answerable. Nothing in the model can say the dishwasher
    // was set aside on Thursday, which is the whole design rather than a limitation of it.
    [Fact] void should_have_forgotten_the_earlier_days() =>
        Assert.False(_scenario.Instance!.IsSetAsideOn(_theDishwasher, _thursday));
}
#endif
