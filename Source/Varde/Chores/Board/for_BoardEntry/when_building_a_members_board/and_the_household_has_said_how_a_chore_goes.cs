#if DEBUG
using Varde.Chores.Describe;

namespace Varde.Chores.Board.for_BoardEntry.when_building_a_members_board;

// A parent wrote down where the job starts, the order it goes in, what finished looks like and why
// the household bothers. All four were reachable by the parent who typed them and by nobody else:
// the board is the surface they were written for, and until the entry carried them the whole of
// Chores/Describe was invisible to the seven-year-old it addresses.
public class and_the_household_has_said_how_a_chore_goes : given.a_household_with_two_children
{
    BoardEntry _card = null!;

    void Establish()
    {
        Holding([OrdinaryChore(LayTheTable, "Dekke bordet")]);
        Described(new ChoreDescription(
            LayTheTable,
            "åpne skuffen",
            ["tallerkener", "glass", "bestikk"],
            "ingen tomme plasser ved bordet",
            "Så vi kan spise sammen ved bordet"));
    }

    async Task Because() => _card = Assert.Single(await BoardFor(Emily));

    [Fact] void should_carry_the_first_move() =>
        Assert.Equal(new FirstMove("åpne skuffen"), _card.FirstMove);

    [Fact] void should_carry_the_steps_in_the_order_they_were_written() =>
        Assert.Equal(["tallerkener", "glass", "bestikk"], _card.Steps.Select(step => step.Value));

    [Fact] void should_carry_what_finished_looks_like() =>
        Assert.Equal(new DoneLooksLike("ingen tomme plasser ved bordet"), _card.DoneLooksLike);

    [Fact] void should_carry_the_reason_the_chore_exists() =>
        Assert.Equal(new WhyItMatters("Så vi kan spise sammen ved bordet"), _card.WhyItMatters);
}
#endif
