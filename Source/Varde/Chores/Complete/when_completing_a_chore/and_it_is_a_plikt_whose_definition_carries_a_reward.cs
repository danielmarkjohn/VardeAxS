#if DEBUG
using Varde.Chores.Catalog;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

public class and_it_is_a_plikt_whose_definition_carries_a_reward : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _makeTheBed = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);
        _scenario.Services.AddSingleton<IMemberRewardAccount>(new FakeMemberRewardAccount());

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberStanding(
                _emily,
                "Emily",
                new ExperiencePoints(60),
                RewardAmount.Nothing,
                RewardAmount.Nothing,
                RewardAmount.Nothing));

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberCompletionLog(_emily, []));

        // A reward that should never have reached the definition. The plikt rule holds at the point
        // of payment as well, so a chore defined before that rule existed still pays nothing today.
        _scenario.Given.ForEventSource(_makeTheBed).ReadModel(
            new ChoreDefinition(
                _makeTheBed,
                "Re sengen",
                ChoreKind.Plikt,
                Level.Start,
                new RewardAmount(15),
                new ExperiencePoints(10),
                Weekdays.EveryDay,
                _emily,
                IsSharedWork: false));
    }

    async Task Because() => _result = await _scenario.Execute(new CompleteChore(_emily, _makeTheBed));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_credit_the_member_with_experience_and_no_money() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreCompleted>(
            _emily,
            @event =>
                @event.CompletionId.Value != Guid.Empty &&
                @event.ChoreId == _makeTheBed &&
                @event.Title.Value == "Re sengen" &&
                @event.Kind == ChoreKind.Plikt &&
                @event.CompletedOn == _today &&
                @event.ExperienceAwarded.Value == 10 &&
                @event.RewardAwarded == RewardAmount.Nothing &&
                @event.LevelAtCompletion.Value == 2);

    [Fact] async Task should_append_nothing_besides_the_completion() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
