#if DEBUG
using Varde.Chores.Catalog;
using Varde.Progression;

using DescribeChore = Varde.Chores.Describe.Describe;

namespace Varde.Chores.Describe.when_describing_a_chore.given;

// A chore that is on the board and has never been described — the state every chore in the household
// is in today. The definition has to be seeded because the validator takes it as a constructor
// parameter, resolved by the command's event source id.
public abstract class a_parent_describing_a_chore : Specification
{
    protected readonly ChoreId TheDishwasher = ChoreId.New();
    protected CommandScenario<DescribeChore> Scenario;
    protected CommandResult Result;

    void Establish()
    {
        Scenario = new CommandScenario<DescribeChore>().AsRole(MemberRole.Parent);

        Scenario.Given.ForEventSource(TheDishwasher).ReadModel(
            new ChoreDefinition(
                TheDishwasher,
                "Oppvaskmaskinen",
                ChoreKind.Plikt,
                Level.Start,
                RewardAmount.Nothing,
                new ExperiencePoints(10),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: true));
    }
}
#endif
