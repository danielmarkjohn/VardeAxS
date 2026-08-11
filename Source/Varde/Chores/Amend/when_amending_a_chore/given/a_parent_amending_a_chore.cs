#if DEBUG
using Varde.Chores.Catalog;
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore.given;

// A paid job that is on the board on the days the household actually wants it, priced where the seed
// ladder puts it. The definition has to be seeded because both the validator and Handle take it as a
// parameter, resolved by the command's event source id.
//
// An Oppdrag rather than a Plikt, because it is the kind that can carry money and therefore the kind
// almost every rule here is about. The two specs that need a Plikt seed their own.
public abstract class a_parent_amending_a_chore : Specification
{
    protected readonly ChoreId TheCar = ChoreId.New();
    protected readonly MemberId Emily = MemberId.New();
    protected CommandScenario<AmendChore> Scenario;
    protected CommandResult Result;

    void Establish()
    {
        Scenario = new CommandScenario<AmendChore>().AsRole(MemberRole.Parent);

        Scenario.Given.ForEventSource(TheCar).ReadModel(
            new ChoreDefinition(
                TheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                new Level(10),
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.Weekend,
                MemberId.NotSet,
                IsSharedWork: true));
    }
}
#endif
