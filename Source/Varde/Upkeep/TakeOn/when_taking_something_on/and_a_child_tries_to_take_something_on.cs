#if DEBUG
using TakeOnUpkeep = Varde.Upkeep.TakeOn.TakeOn;

namespace Varde.Upkeep.TakeOn.when_taking_something_on;

// Every command in this module is parent-and-administrator, and nothing in TakeOnValidator checks who
// is asking, so the role gate is the whole of that and is worth a spec of its own.
//
// The gate is deliberately not an oversight to be widened later. A child tick on an upkeep item would
// be a job that appears on no board, gives no experience and pays nothing - a worse offer than no
// offer - and a role declared on a command with no control a person of that role can reach is this
// project's signature defect.
//
// It does not inherit the parent backdrop below, for the obvious reason.
public class and_a_child_tries_to_take_something_on : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<TakeOnUpkeep> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child);

    async Task Because() => _result = await _scenario.Execute(
        new TakeOnUpkeep("Bytte batteri i røykvarsleren", new Cadence(12), SeenOn.Never));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_not_let_a_child_through() => _result.ShouldNotBeAuthorized();

    [Fact] async Task should_take_nothing_on() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(EventSequenceNumber.Unavailable);
}
#endif
