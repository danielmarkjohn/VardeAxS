#if DEBUG
using Varde.Chores.Catalog;
using Varde.Progression;
using Varde.Progression.Standing;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

public class and_the_member_already_did_it_today : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberCompletionLog(
                _emily,
                [
                    new CompletionEntry(
                        CompletionId.New(),
                        _washTheCar,
                        "Vaske bilen",
                        _today,
                        new ExperiencePoints(35),
                        new RewardAmount(15),
                        new Level(2))
                ]));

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

    [Fact] void should_say_she_has_already_done_it_today() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Complete_AlreadyDoneToday);
}
#endif
