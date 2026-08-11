#if DEBUG
using Varde.Upkeep.LetGo;
using Varde.Upkeep.Register;
using Varde.Upkeep.TakeOn;

namespace Varde.Upkeep.Register.for_UpkeepItem.when_something_is_let_go;

public class and_the_household_stops_looking_after_it : Specification
{
    readonly UpkeepId _theBike = UpkeepId.New();
    ReadModelScenario<UpkeepItem> _scenario;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_theBike).Events(
            new UpkeepTakenOn("Service på sykkelen", new Cadence(12), SeenOn.Never),
            new UpkeepLetGo());

    [Fact] void should_be_let_go() => Assert.True(_scenario.Instance!.IsLetGo);

    [Fact] void should_no_longer_count_as_live() => Assert.False(_scenario.Instance!.IsLive());

    [Fact] void should_keep_what_it_was_called() =>
        Assert.Equal("Service på sykkelen", _scenario.Instance!.Title.Value);
}
#endif
