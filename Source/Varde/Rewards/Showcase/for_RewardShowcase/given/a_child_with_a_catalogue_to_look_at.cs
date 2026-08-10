#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Household.Members.Listing;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Catalog;

namespace Varde.Rewards.Showcase.for_RewardShowcase.given;

// The showcase is composed at the query edge, so the composition is what these specs drive. The
// standing underneath it is deliberately not handed over: it is projected from the events that
// actually happened, because every number on this screen is money, and a hand-built standing would
// prove the arithmetic against a world no sequence of events could ever produce. The catalogue is
// handed over, because it is keyed on the reward rather than on the member and the projection that
// builds it is specified where it lives.
public abstract class a_child_with_a_catalogue_to_look_at : Specification
{
    // A hundred kroner is a real LEGO-sized number, and it divides cleanly enough that a bar at
    // four tenths is recognisable in an assertion rather than a rounding argument.
    protected const int LegoPrice = 100;

    // Small enough to stay affordable on a balance the LEGO set is still out of reach on, which is
    // what lets one spec show the two lists disagreeing about the same wallet.
    protected const int FilmNightPrice = 30;

    protected readonly MemberId Emily = MemberId.New();
    protected readonly MemberId Mum = MemberId.New();
    protected readonly ChoreId TheCar = ChoreId.New();
    protected readonly RewardId TheLegoSetId = RewardId.New();
    protected readonly RewardId TheFilmNightId = RewardId.New();
    protected readonly DateOnly Saturday = new(2026, 3, 14);

    // Both unlock at the very first level, so nothing here is about the ladder. Everything these
    // specs assert is about money.
    protected RewardOffering TheLegoSet => new(
        TheLegoSetId,
        "LEGO-sett",
        RewardKind.SavingsGoal,
        new RewardAmount(LegoPrice),
        Level.Start,
        MemberId.NotSet);

    protected RewardOffering TheFilmNight => new(
        TheFilmNightId,
        "Filmkveld",
        RewardKind.Experience,
        new RewardAmount(FilmNightPrice),
        Level.Start,
        MemberId.NotSet);

    protected object EmilyJoined => new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234");

    protected object TheCarWasWashedFor(int kroner) => new ChoreCompleted(
        CompletionId.New(),
        TheCar,
        "Vaske bilen",
        ChoreKind.Oppdrag,
        Saturday,
        new ExperiencePoints(35),
        new RewardAmount(kroner),
        Level.Start);

    protected async Task<RewardShowcase> ShowcaseOver(IEnumerable<RewardOffering> catalogue, params object[] history)
    {
        var standing = new ReadModelScenario<MemberStanding>();
        await standing.Given.ForEventSource(Emily).Events(history);

        var readModels = Substitute.For<IReadModels>();
        readModels.GetInstanceById<MemberStanding>(Emily.Value.ToString())
            .Returns(Task.FromResult(standing.Instance!));
        readModels.GetInstanceById<Member>(Emily.Value.ToString())
            .Returns(Task.FromResult(new Member(Emily, "Emily", "fox", MemberRole.Child)));
        readModels.GetInstances<RewardOffering>().Returns(Task.FromResult(catalogue));

        return await RewardShowcase.ForMember(Emily, readModels);
    }
}
#endif
