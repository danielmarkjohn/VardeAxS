#if DEBUG
using Varde.Chores.Describe;
using Varde.Household.Members.Preferences;

namespace Varde.Chores.Board.for_BoardEntry.when_building_a_members_board;

// StepVisibility.Never exists because for some members five lines are five demands where there was
// one. Honouring it here rather than in the browser is the same call the board already makes for
// ShowLevels and ShowLockedWork: a step dropped client-side is a step that was still sent, and is
// still sitting in the payload for the next screen to find.
//
// It is a setting about steps and nothing else. The reason the chore exists and the description of
// the finished state are one sentence each, written for the person doing the work, and nobody asked
// for those to stop.
public class and_the_member_has_switched_the_steps_off : given.a_household_with_two_children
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
        Preferring(
            Emily,
            Presentation.Default(Emily, MemberRole.Child) with { Steps = StepVisibility.Never });
    }

    async Task Because() => _card = Assert.Single(await BoardFor(Emily));

    [Fact] void should_send_her_no_steps_at_all() => Assert.Empty(_card.Steps);

    [Fact] void should_still_send_the_first_move() =>
        Assert.Equal(new FirstMove("åpne skuffen"), _card.FirstMove);

    [Fact] void should_still_send_what_finished_looks_like() =>
        Assert.Equal(new DoneLooksLike("ingen tomme plasser ved bordet"), _card.DoneLooksLike);

    [Fact] void should_still_send_the_reason_the_chore_exists() =>
        Assert.Equal(new WhyItMatters("Så vi kan spise sammen ved bordet"), _card.WhyItMatters);
}
#endif
