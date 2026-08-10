#if DEBUG
namespace Varde.Chores.Board.for_BoardEntry.when_building_a_members_board;

// Emily made her bed. Oliver's is still unmade, and his board has to keep saying so.
//
// The regression guard on the other two: without it, filtering every open chore somebody had touched
// would satisfy both of them and quietly empty half the household's board every morning. The pair
// differ only in IsSharedWork, which is the whole point of the flag being asked rather than inferred
// from the chore being open to anyone.
public class and_an_ordinary_chore_was_done_by_somebody_else : given.a_household_with_two_children
{
    IEnumerable<BoardEntry> _board = [];

    void Establish() =>
        Holding([OrdinaryChore(LayTheTable, "Re sengen")], CompletedByTheHousehold(LayTheTable));

    async Task Because() => _board = await BoardFor(Oliver);

    [Fact] void should_still_ask_him_to_make_his_own_bed() =>
        Assert.Equal(LayTheTable, Assert.Single(_board).ChoreId);

    [Fact] void should_not_pretend_he_has_done_it() => Assert.False(Assert.Single(_board).IsDone);
}
#endif
