#if DEBUG
using Varde.Chores.Catalog;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Progression.Standing;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

public class and_a_child_claims_a_chore_someone_else_did : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herBrother = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_herBrother, MemberRole.Child).WithToday(_today);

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

    async Task Because() => _result = await _scenario.Validate(new CompleteChore(_emily, _washTheCar));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_is_not_his_chore_to_claim() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Complete_MustBeOwnChore);
}
#endif
