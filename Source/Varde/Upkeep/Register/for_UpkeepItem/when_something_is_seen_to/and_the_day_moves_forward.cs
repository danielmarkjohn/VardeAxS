#if DEBUG
using Varde.Upkeep.Register;
using Varde.Upkeep.SeeTo;
using Varde.Upkeep.TakeOn;

namespace Varde.Upkeep.Register.for_UpkeepItem.when_something_is_seen_to;

// Two doings, and the register keeps only the later one. That is the deliberate shape: a list of
// every time the smoke alarm was seen to is a record with gaps in it, and the gaps are how many
// cycles were skipped. Nothing in this app counts what was not done, so the model does not keep the
// material such a count would be made from.
public class and_the_day_moves_forward : Specification
{
    readonly UpkeepId _smokeAlarm = UpkeepId.New();
    ReadModelScenario<UpkeepItem> _scenario;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_smokeAlarm).Events(
            new UpkeepTakenOn("Bytte batteri i røykvarsleren", new Cadence(12), new SeenOn(new DateOnly(2024, 9, 1))),
            new UpkeepSeenTo(new SeenOn(new DateOnly(2025, 11, 2))),
            new UpkeepSeenTo(new SeenOn(new DateOnly(2026, 8, 11))));

    [Fact] void should_remember_only_the_latest_doing() =>
        Assert.Equal(new DateOnly(2026, 8, 11), _scenario.Instance!.LastSeenOn.Value);

    [Fact] void should_leave_what_it_is_called_alone() =>
        Assert.Equal("Bytte batteri i røykvarsleren", _scenario.Instance!.Title.Value);

    [Fact] void should_leave_the_cadence_alone() =>
        Assert.Equal(12, _scenario.Instance!.Cadence.Value);

    [Fact] void should_still_be_looked_after() =>
        Assert.False(_scenario.Instance!.IsLetGo);
}
#endif
