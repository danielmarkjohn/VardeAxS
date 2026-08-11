#if DEBUG
using Varde.Upkeep.Register;

using SeeToUpkeep = Varde.Upkeep.SeeTo.SeeTo;

namespace Varde.Upkeep.SeeTo.when_seeing_to_something;

public class and_the_battery_finally_gets_changed : Specification
{
    static readonly DateOnly _today = new(2026, 8, 11);

    readonly UpkeepId _smokeAlarm = UpkeepId.New();
    readonly CommandScenario<SeeToUpkeep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent).WithToday(_today);

        _scenario.Given.ForEventSource(_smokeAlarm).ReadModel(
            new UpkeepItem(
                _smokeAlarm,
                "Bytte batteri i røykvarsleren",
                new Cadence(12),
                new SeenOn(new DateOnly(2025, 6, 1))));
    }

    async Task Because() => _result = await _scenario.Execute(new SeeToUpkeep(_smokeAlarm));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_day_it_was_done_and_nothing_else() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<UpkeepSeenTo>(
            _smokeAlarm,
            @event => @event.LastSeenOn.Value == _today);

    [Fact] async Task should_append_nothing_besides_the_doing() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
