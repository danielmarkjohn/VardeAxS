#if DEBUG
namespace Varde.Chores.Board.for_BoardEntry.when_building_a_members_board;

// The ordinary case, and the one almost every chore is in: a ChoreDescription document exists only
// where somebody actually wrote something, so most boards are built without one anywhere.
//
// The four fields arrive as their own sentinels rather than as nulls. An absent description and an
// empty one are the same fact about a chore nobody has described, and a null would make every reader
// — the card, the disclosure under it, the accessible name — branch on a state that never existed.
public class and_nobody_has_said_anything_about_a_chore : given.a_household_with_two_children
{
    BoardEntry _card = null!;

    void Establish() => Holding([OrdinaryChore(LayTheTable, "Dekke bordet")]);

    async Task Because() => _card = Assert.Single(await BoardFor(Emily));

    [Fact] void should_leave_the_first_move_unset() =>
        Assert.Equal(FirstMove.NotSet, _card.FirstMove);

    [Fact] void should_carry_no_steps() => Assert.Empty(_card.Steps);

    [Fact] void should_leave_what_finished_looks_like_unset() =>
        Assert.Equal(DoneLooksLike.NotSet, _card.DoneLooksLike);

    [Fact] void should_leave_the_reason_unset() =>
        Assert.Equal(WhyItMatters.NotSet, _card.WhyItMatters);
}
#endif
