#if DEBUG
using Varde.Upkeep.Register;
using Varde.Upkeep.TakeOn;

namespace Varde.Upkeep.Register.for_UpkeepItem.when_something_is_taken_on;

// The creating event alone — the state a brand-new item is in on its first read, and the one case
// where a normalising default is either right or a crash.
public class and_it_is_the_first_thing_on_the_register : Specification
{
    readonly UpkeepId _smokeAlarm = UpkeepId.New();
    ReadModelScenario<UpkeepItem> _scenario;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_smokeAlarm).Events(
            new UpkeepTakenOn("Bytte batteri i røykvarsleren", new Cadence(12), new SeenOn(new DateOnly(2025, 11, 2))));

    [Fact] void should_stand_on_the_things_own_id() =>
        Assert.Equal(_smokeAlarm, _scenario.Instance!.Id);

    [Fact] void should_carry_what_it_is_called() =>
        Assert.Equal("Bytte batteri i røykvarsleren", _scenario.Instance!.Title.Value);

    [Fact] void should_carry_roughly_how_often_it_wants_doing() =>
        Assert.Equal(12, _scenario.Instance!.Cadence.Value);

    [Fact] void should_carry_the_day_the_household_remembers() =>
        Assert.Equal(new DateOnly(2025, 11, 2), _scenario.Instance!.LastSeenOn.Value);

    [Fact] void should_still_be_looked_after() =>
        Assert.False(_scenario.Instance!.IsLetGo);
}
#endif
