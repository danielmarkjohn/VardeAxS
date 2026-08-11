#if DEBUG
using Varde.Upkeep.Register;

using LetUpkeepGo = Varde.Upkeep.LetGo.LetGo;

namespace Varde.Upkeep.LetGo.when_letting_something_go;

public class and_the_bike_was_sold : Specification
{
    readonly UpkeepId _theBike = UpkeepId.New();
    readonly CommandScenario<LetUpkeepGo> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_theBike).ReadModel(
            new UpkeepItem(_theBike, "Service på sykkelen", new Cadence(12), SeenOn.Never));
    }

    async Task Because() => _result = await _scenario.Execute(new LetUpkeepGo(_theBike));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // The predicate is vacuous because the event genuinely has no payload — which thing is the
    // stream, and when is the event context's business. What this asserts is the event type and the
    // stream it landed on, and those are the whole of the fact.
    [Fact] async Task should_record_that_the_household_stopped_looking_after_it() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<UpkeepLetGo>(_theBike, _ => true);

    [Fact] async Task should_append_nothing_besides_letting_it_go() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
