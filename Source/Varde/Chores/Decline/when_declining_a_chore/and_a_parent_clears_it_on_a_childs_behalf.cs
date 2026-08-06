#if DEBUG
using DeclineChore = Varde.Chores.Decline.Decline;

namespace Varde.Chores.Decline.when_declining_a_chore;

// A parent saying "this one is not happening today" for a child is the app doing its job on a hard
// day: it takes the demand off the board without the child having to pick up a tablet to do it.
public class and_a_parent_clears_it_on_a_childs_behalf : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herFather = MemberId.New();
    readonly ChoreId _theDishwasher = ChoreId.New();
    readonly CommandScenario<DeclineChore> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_herFather, MemberRole.Parent).WithToday(_today);

    async Task Because() => _result = await _scenario.Execute(new DeclineChore(_emily, _theDishwasher));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // On Emily's stream, not her father's. The decline is a fact about whose day it is, not about
    // who tapped it — and nothing on the event records that a parent was the one who did.
    [Fact] async Task should_set_it_aside_on_the_childs_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreSetAsideForToday>(
            _emily,
            @event => @event.ChoreId == _theDishwasher && @event.SetAsideOn == _today);
}
#endif
