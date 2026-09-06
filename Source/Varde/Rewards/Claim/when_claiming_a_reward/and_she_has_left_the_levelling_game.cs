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

// The same standing and the same level-5 trip as and_she_has_not_climbed_far_enough_for_it, with
// levels switched off. Off means off: her board already has every chore on it, so gating the prizes
// those chores pay for would hand her half an exit — the work available and the reason for doing it
// withheld. The two specs are a pair, and the only thing that differs between them is this flag.
public class and_she_has_left_the_levelling_game : given.a_child_spending_what_she_has_earned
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
                ShowLevels: false,
                ShowStreak: false,
                ShowLockedWork: true,
                ShowMoneyWaiting: true,
                TickSteps: false));

        Scenario.Given.ForEventSource(_kinoMedEnVenn).Events(
            new RewardOffered("Kino med en venn", RewardKind.Experience, new RewardAmount(100), new Level(5), MemberId.NotSet));
    }

    async Task Because() => Result = await Scenario.Execute(new ClaimReward(Emily, _kinoMedEnVenn));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_let_her_spend_her_savings_on_the_trip() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RewardClaimed>(
            Emily,
            @event =>
                @event.RewardId == _kinoMedEnVenn &&
                @event.Title.Value == "Kino med en venn" &&
                @event.Kind == RewardKind.Experience &&
                @event.Price.Value == 100);

    [Fact] async Task should_append_nothing_besides_the_claim() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);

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
