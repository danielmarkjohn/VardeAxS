#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Complete.for_ChoreCompletionLog.when_a_chore_is_defined;

// The creating event on its own — a chore a parent has just written down and nobody has touched.
// Chronicle does not persist an untouched child collection, so the honest state is no log document
// yet. CompleteValidator treats that absence as nobody having done the chore.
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

    [Fact] void should_not_materialize_an_empty_log() => Assert.Null(_scenario.Instance);
}
#endif
