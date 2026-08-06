#if DEBUG
using DeclineChore = Varde.Chores.Decline.Decline;

namespace Varde.Chores.Decline.when_declining_a_chore;

public class and_it_is_the_members_own_board : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _theDishwasher = ChoreId.New();
    readonly CommandScenario<DeclineChore> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

    async Task Because() => _result = await _scenario.Execute(new DeclineChore(_emily, _theDishwasher));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_chore_as_set_aside_for_today() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreSetAsideForToday>(
            _emily,
            @event =>
                @event.ChoreId == _theDishwasher &&
                @event.SetAsideOn == _today);

    // The whole point of «ikke i dag» is that it is free, so the assertion that matters most is the
    // one about what did NOT happen. A single event on the member's stream and nothing else means no
    // total moved, no experience was withdrawn, no penalty was appended and nothing was recorded as a
    // failure. If somebody later adds a compensating event here, this goes red.
    [Fact] async Task should_append_nothing_besides_the_decline() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
