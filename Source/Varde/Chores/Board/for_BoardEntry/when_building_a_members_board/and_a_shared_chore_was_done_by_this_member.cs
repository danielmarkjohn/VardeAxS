#if DEBUG
namespace Varde.Chores.Board.for_BoardEntry.when_building_a_members_board;

// Emily laid the table, so it is off everybody else's board — and it stays on hers, ticked. Done
// cards sink rather than vanish, and taking hers away would delete the one thing she has to show for
// the morning. The rule that makes the card disappear must not disappear it from the person it is
// evidence for.
public class and_a_shared_chore_was_done_by_this_member : given.a_household_with_two_children
{
    IEnumerable<BoardEntry> _board = [];

    void Establish()
    {
        Holding([SharedChore(LayTheTable, "Dekke bordet")], CompletedByTheHousehold(LayTheTable));
        HavingDone(Emily, Completed(LayTheTable, "Dekke bordet"));
    }

    async Task Because() => _board = await BoardFor(Emily);

    [Fact] void should_keep_her_card() => Assert.Equal(LayTheTable, Assert.Single(_board).ChoreId);

    [Fact] void should_show_it_as_done() => Assert.True(Assert.Single(_board).IsDone);
}
#endif
