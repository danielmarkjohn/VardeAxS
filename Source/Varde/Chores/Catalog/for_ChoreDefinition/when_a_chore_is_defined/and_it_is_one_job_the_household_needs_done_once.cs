#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Catalog.for_ChoreDefinition.when_a_chore_is_defined;

// The sibling spec projects a chore nobody shares and asserts IsSharedWork is false, which is worth
// having and proves nothing on its own: false is also what a projection that dropped the property
// altogether would hand back. Only the true case can tell the two apart, so this spec exists purely
// to be the one that goes red if the flag stops making the trip through the event store — and the
// rule that stops a household paying twice for one car reads exactly this property.
public class and_it_is_one_job_the_household_needs_done_once : Specification
{
    readonly ChoreId _layTheTable = ChoreId.New();
    ReadModelScenario<ChoreDefinition> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_layTheTable)
            .Events(new ChoreDefined(
                "Dekke bordet",
                ChoreKind.Plikt,
                Level.Start,
                RewardAmount.Nothing,
                new ExperiencePoints(10),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: true));

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_layTheTable, _scenario.Instance!.Id);

    [Fact] void should_show_that_the_household_needs_it_done_only_once() =>
        Assert.True(_scenario.Instance!.IsSharedWork);
}
#endif
