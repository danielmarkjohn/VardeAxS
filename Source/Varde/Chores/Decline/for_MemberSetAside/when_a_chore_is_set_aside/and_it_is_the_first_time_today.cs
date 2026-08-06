#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Chores.Decline.for_MemberSetAside.when_a_chore_is_set_aside;

// Driven from real events rather than a hand-seeded read model, because the thing worth pinning here
// is that the projection populates at all. A [ChildrenFrom] collection that silently stays empty is
// not theoretical in this tree — it is what broke MemberCompletionLog, and the symptom was a rule
// that could never fire while everything around it looked correct.
public class and_it_is_the_first_time_today : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _theDishwasher = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberSetAside> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new ChoreSetAsideForToday(_theDishwasher, _saturday));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_hold_the_chore_and_the_day_it_was_set_aside_for() =>
        Assert.Equal(
            new SetAsideEntry(_theDishwasher, _saturday),
            _scenario.Instance!.SetAside.Single());

    [Fact] void should_take_the_chore_off_that_days_board() =>
        Assert.True(_scenario.Instance!.IsSetAsideOn(_theDishwasher, _saturday));
}
#endif
