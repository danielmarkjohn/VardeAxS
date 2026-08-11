#if DEBUG
using Varde.Chores.Catalog;
using Varde.Chores.Complete;
using Varde.Chores.Decline;
using Varde.Chores.Describe;
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Chores.Board.for_BoardEntry.given;

// The board is composed at the query edge out of read models fetched by id, so a spec hands those
// over directly. IReadModels is substituted rather than driven from events because ForMember calls
// GetInstances, which needs a Chronicle silo the in-process harness does not run.
public abstract class a_household_with_two_children : Specification
{
    protected static readonly DateOnly Today = new(2026, 3, 14);

    protected readonly IReadModels ReadModels = Substitute.For<IReadModels>();
    protected readonly MemberId Emily = MemberId.New();
    protected readonly MemberId Oliver = MemberId.New();
    protected readonly ChoreId LayTheTable = ChoreId.New();

    protected void Holding(IEnumerable<ChoreDefinition> chores, params ChoreCompletionLog[] choreHistories)
    {
        ReadModels.GetInstances<ChoreDefinition>().Returns(Task.FromResult(chores));

        // Nothing has been said about any chore, which is the ordinary state of a household: a
        // ChoreDescription document exists only where somebody wrote one. Stubbed explicitly rather
        // than left to the substitute's default, so a spec about descriptions is reading a set this
        // file put there.
        Described();

        Standing(Emily);
        Standing(Oliver);

        foreach (var history in choreHistories)
        {
            ReadModels
                .GetInstanceById<ChoreCompletionLog>(history.Id.Value.ToString())
                .Returns(Task.FromResult(history));
        }
    }

    protected void Described(params ChoreDescription[] descriptions) =>
        ReadModels
            .GetInstances<ChoreDescription>()
            .Returns(Task.FromResult<IEnumerable<ChoreDescription>>(descriptions));

    protected void Preferring(MemberId member, MemberPreferences preferences) =>
        ReadModels
            .GetInstanceById<MemberPreferences>(member.Value.ToString())
            .Returns(Task.FromResult(preferences));

    protected void HavingDone(MemberId member, params CompletionEntry[] completions) =>
        ReadModels
            .GetInstanceById<MemberCompletionLog>(member.Value.ToString())
            .Returns(Task.FromResult(new MemberCompletionLog(member, completions)));

    protected static ChoreDefinition SharedChore(ChoreId id, string title) =>
        Chore(id, title, isSharedWork: true);

    protected static ChoreDefinition OrdinaryChore(ChoreId id, string title) =>
        Chore(id, title, isSharedWork: false);

    protected static CompletionEntry Completed(ChoreId chore, string title) =>
        new(CompletionId.New(), chore, title, Today, new ExperiencePoints(10), RewardAmount.Nothing, Level.Start);

    protected static ChoreCompletionLog CompletedByTheHousehold(ChoreId chore) =>
        new(chore, [new CompletionDay(CompletionId.New(), Today)]);

    protected async Task<IEnumerable<BoardEntry>> BoardFor(MemberId member) =>
        await BoardEntry.ForMember(member, ReadModels, new FakeHouseholdClock(Today));

    static ChoreDefinition Chore(ChoreId id, string title, bool isSharedWork) =>
        new(
            id,
            title,
            ChoreKind.Plikt,
            Level.Start,
            RewardAmount.Nothing,
            new ExperiencePoints(10),
            Weekdays.EveryDay,
            MemberId.NotSet,
            isSharedWork);

    void Standing(MemberId member)
    {
        ReadModels
            .GetInstanceById<MemberStanding>(member.Value.ToString())
            .Returns(Task.FromResult(
                new MemberStanding(
                    member,
                    "Someone",
                    ExperiencePoints.None,
                    RewardAmount.Nothing,
                    RewardAmount.Nothing,
                    RewardAmount.Nothing)));

        ReadModels
            .GetInstanceById<MemberCompletionLog>(member.Value.ToString())
            .Returns(Task.FromResult(new MemberCompletionLog(member, [])));

        ReadModels
            .GetInstanceById<Member>(member.Value.ToString())
            .Returns(Task.FromResult(new Member(member, "Someone", "fox", MemberRole.Child)));

        ReadModels
            .GetInstanceById<MemberPreferences>(member.Value.ToString())
            .Returns(Task.FromResult(Presentation.Default(member, MemberRole.Child)));

        // Nobody has set anything aside, which the query reads as an absent instance rather than an
        // empty one — that is the shape a member who has never declined a chore actually has.
        ReadModels
            .GetInstanceById<MemberSetAside>(member.Value.ToString())
            .Returns(Task.FromResult<MemberSetAside>(null!));
    }
}
#endif
