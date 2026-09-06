#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Household.Members.Preferences;
using Varde.Household.Members.Preferences.Set;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// Three completions at 20 experience each puts Emily at level 2, and the kino trip opens at level 5.
// She can well afford it — 150 kr saved against a 100 kr trip — so the only thing standing in the
// way is the ladder, which is what this spec is about.
//
// Emily's preferences are stated rather than left to the default, and that is not tidiness. Inside a
// command scenario the harness materializes a shell document for every read model keyed by an event
// source that carries any events at all, subscribed or not — so MemberPreferences resolves to an
// all-zero instance rather than to nothing, MemberPreferences.ForMember never reaches its
// `?? Default(...)` fallback, and ShowLevels arrives as false. Levels would then be switched off for
// a member who never asked for that, and this spec would pass whatever the ladder did. That a member
// who has changed nothing is in the game is pinned next door, on the factory itself, in
// Household/Members/Preferences/for_MemberPreferences/when_a_member_has_never_changed_anything.
public class and_she_has_not_climbed_far_enough_for_it : given.a_child_spending_what_she_has_earned
{
    readonly RewardId _kinoMedEnVenn = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    async Task Establish()
    {
        await Scenario.WithStandingFromEvents(Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Completion(_saturday),
            Completion(_saturday.AddDays(7)),
            Completion(_saturday.AddDays(14)),
            new MemberPresentationSet(
                CelebrationLevel.Quiet,
                MotionPreference.FromSystem,
                Palette.Standard,
                Look.Blueberry,
                TimeDisplay.Anchor,
                StepVisibility.OnTap,
                BoardCap.Default,
                BoardOrder.Household,
                ShowLevels: true,
                ShowStreak: false,
                ShowLockedWork: true,
                ShowMoneyWaiting: true,
                TickSteps: false));

        Scenario.Given.ForEventSource(_kinoMedEnVenn).Events(
            new RewardOffered("Kino med en venn", RewardKind.Experience, new RewardAmount(100), new Level(5), MemberId.NotSet));
    }

    async Task Because() => Result = await Scenario.Validate(new ClaimReward(Emily, _kinoMedEnVenn));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_treat_is_not_open_yet() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Claim_RewardMustBeUnlocked);

    [Fact] void should_not_pretend_she_cannot_afford_it() =>
        Assert.DoesNotContain(
            RewardsMessages.Claim_MustHaveEnoughSaved,
            Result.ValidationResults.Select(validation => validation.Message),
            StringComparer.Ordinal);

    ChoreCompleted Completion(DateOnly on) =>
        new(CompletionId.New(),
            _washTheCar,
            "Vaske bilen",
            ChoreKind.Oppdrag,
            on,
            new ExperiencePoints(20),
            new RewardAmount(50),
            Level.Start);
}
#endif
