#if DEBUG
using Varde.Chores.Catalog;
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Chores.Ceiling.for_WeeklyCeiling.given;

// The ceiling is composed at the query edge out of read models read in bulk, so a spec hands those
// over directly. IReadModels is substituted rather than driven from events because AsPublished calls
// GetInstances, which needs a Chronicle silo the in-process harness does not run.
//
// Who lives here is never a constant backdrop in these specs — the whole question of how many times
// one chore can be earned in a week turns on it — so LivingHere takes the roster and the level each
// member stands at, and every spec states its own.
public abstract class a_household_that_publishes_work : Specification
{
    protected readonly IReadModels ReadModels = Substitute.For<IReadModels>();
    protected readonly MemberId Emily = MemberId.New();
    protected readonly MemberId Oliver = MemberId.New();

    // Everybody a child unless a spec says otherwise. Role only ever changes which defaults apply,
    // and the two that differ by role are about what a member is shown rather than what they may
    // earn — so a spec states a role only when the role is what it is about.
    protected void LivingHere(params (MemberId Member, int Level)[] members) =>
        LivingHere([.. members.Select(entry => (entry.Member, entry.Level, MemberRole.Child))]);

    protected void LivingHere(params (MemberId Member, int Level, MemberRole Role)[] members)
    {
        var roster = members
            .Select(entry => new Member(entry.Member, "Someone", "fox", entry.Role))
            .ToList();

        ReadModels.GetInstances<Member>().Returns(Task.FromResult<IEnumerable<Member>>(roster));

        // The level is expressed as the experience that buys it rather than stored directly, because
        // MemberStanding does not store a level either — it is computed from the total, and a spec
        // that hand-set one would be asserting against a field production does not have.
        var standings = members
            .Select(entry => new MemberStanding(
                entry.Member,
                "Someone",
                Levelling.TotalExperienceForLevel(entry.Level),
                RewardAmount.Nothing,
                RewardAmount.Nothing,
                RewardAmount.Nothing))
            .ToList();

        ReadModels
            .GetInstances<MemberStanding>()
            .Returns(Task.FromResult<IEnumerable<MemberStanding>>(standings));

        foreach (var member in roster)
        {
            ReadModels
                .GetInstanceById<Member>(member.Id.Value.ToString())
                .Returns(Task.FromResult(member));

            // Nobody has changed a setting, which the resolver reads as an absent instance rather
            // than an empty one — that is the shape a member who has never opened settings has.
            ReadModels
                .GetInstanceById<MemberPreferences>(member.Id.Value.ToString())
                .Returns(Task.FromResult<MemberPreferences>(null!));
        }
    }

    protected void WithLevelsSwitchedOff(MemberId member) =>
        ReadModels
            .GetInstanceById<MemberPreferences>(member.Value.ToString())
            .Returns(Task.FromResult(
                Presentation.Default(member, MemberRole.Child) with { ShowLevels = false }));

    protected void Published(params ChoreDefinition[] chores) =>
        ReadModels
            .GetInstances<ChoreDefinition>()
            .Returns(Task.FromResult<IEnumerable<ChoreDefinition>>(chores));

    protected static ChoreDefinition Oppdrag(
        string title,
        int reward,
        Weekdays schedule,
        int unlocksAt = 1,
        MemberId? assignedTo = null,
        bool isSharedWork = false,
        bool isRetired = false) =>
        Chore(title, ChoreKind.Oppdrag, reward, schedule, unlocksAt, assignedTo, isSharedWork, isRetired);

    protected static ChoreDefinition Plikt(string title, int reward, Weekdays schedule) =>
        Chore(title, ChoreKind.Plikt, reward, schedule, 1, null, false, false);

    protected async Task<WeeklyCeiling> WhatTheBoardCanPay() =>
        await WeeklyCeiling.AsPublished(ReadModels);

    static ChoreDefinition Chore(
        string title,
        ChoreKind kind,
        int reward,
        Weekdays schedule,
        int unlocksAt,
        MemberId? assignedTo,
        bool isSharedWork,
        bool isRetired) =>
        new(
            ChoreId.New(),
            title,
            kind,
            unlocksAt,
            reward,
            new ExperiencePoints(10),
            schedule,
            assignedTo ?? MemberId.NotSet,
            isSharedWork,
            isRetired);
}
#endif
