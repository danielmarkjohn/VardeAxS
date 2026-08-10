#if DEBUG
namespace Varde.Chores.Board.for_BoardEntry.when_building_a_members_board;

// There is one table and it has been laid. Oliver's board must not still be offering to lay it: the
// completion rule is going to refuse that tap, and a card that says no when a child presses it reads
// as the app being broken rather than as the job being finished.
//
// This is the half of the fix that a passing CompleteValidator spec does not give you. The rule and
// the board are two separate reads of the same fact, and they can disagree silently — the rule
// holding while the board still shows the card is exactly the state that produces a refusal a
// seven-year-old cannot account for.
public class and_a_shared_chore_was_done_by_somebody_else : given.a_household_with_two_children
{
    IEnumerable<BoardEntry> _board = [];

    void Establish() =>
        Holding([SharedChore(LayTheTable, "Dekke bordet")], CompletedByTheHousehold(LayTheTable));

    async Task Because() => _board = await BoardFor(Oliver);

    [Fact] void should_take_the_finished_job_off_his_board() => Assert.Empty(_board);
}
#endif
