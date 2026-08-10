#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Complete.for_ChoreCompletionLog.when_a_chore_is_defined;

// The creating event on its own — a chore a parent has just written down and nobody has touched.
// This is the state every shared chore is in each morning, and it is the one where an absent
// collection materializing as null rather than empty would take the whole rule down with a
// NullReferenceException swallowed into a generic refusal, so every card would refuse every tap.
public class and_nobody_has_done_it_yet : Specification
{
    readonly ChoreId _layTheTable = ChoreId.New();
    ReadModelScenario<ChoreCompletionLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_layTheTable).Events(
            new ChoreDefined(
                "Dekke bordet",
                ChoreKind.Plikt,
                Level.Start,
                RewardAmount.Nothing,
                new ExperiencePoints(10),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: true));

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_layTheTable, _scenario.Instance!.Id);

    [Fact] void should_hold_no_completions() => Assert.Empty(_scenario.Instance!.Completions);

    [Fact] void should_answer_that_the_household_has_not_done_it_today() =>
        Assert.False(_scenario.Instance!.WasCompletedOn(new DateOnly(2026, 3, 14)));
}
#endif
