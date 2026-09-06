#if DEBUG
using Varde.Chores.Catalog;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

public class and_it_is_an_oppdrag_the_member_has_not_done_today : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);
        _scenario.Services.AddSingleton<IMemberRewardAccount>(new FakeMemberRewardAccount());

        // 120 experience puts Emily at level 3, which is what the completion has to stamp on itself.
        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberStanding(
                _emily,
                "Emily",
                new ExperiencePoints(120),
                new RewardAmount(60),
                new RewardAmount(20),
                RewardAmount.Nothing));

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberCompletionLog(_emily, []));

        _scenario.Given.ForEventSource(_washTheCar).ReadModel(
            new ChoreDefinition(
                _washTheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: false));
    }

    async Task Because() => _result = await _scenario.Execute(new CompleteChore(_emily, _washTheCar));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_credit_the_member_with_what_the_chore_was_worth_that_day() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreCompleted>(
            _emily,
            @event =>
                @event.CompletionId.Value != Guid.Empty &&
                @event.ChoreId == _washTheCar &&
                @event.Title.Value == "Vaske bilen" &&
                @event.Kind == ChoreKind.Oppdrag &&
                @event.CompletedOn == _today &&
                @event.ExperienceAwarded.Value == 35 &&
                @event.RewardAwarded.Value == 15 &&
                @event.LevelAtCompletion.Value == 3);

    [Fact] async Task should_append_nothing_besides_the_completion() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
