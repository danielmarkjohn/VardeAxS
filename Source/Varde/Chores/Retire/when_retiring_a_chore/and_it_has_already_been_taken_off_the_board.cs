#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

using RetireChore = Varde.Chores.Retire.Retire;

namespace Varde.Chores.Retire.when_retiring_a_chore;

public class and_it_has_already_been_taken_off_the_board : Specification
{
    readonly ChoreId _oldPaperRound = ChoreId.New();
    readonly CommandScenario<RetireChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_oldPaperRound).Events(
            new ChoreDefined(
                "Avisrunden",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(20),
                new ExperiencePoints(25),
                Weekdays.Weekend,
                MemberId.NotSet,
                IsSharedWork: true),
            new ChoreRetired());
    }

    async Task Because() => _result = await _scenario.Validate(new RetireChore(_oldPaperRound));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_chore_is_already_off_the_board() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Retire_AlreadyRetired);
}
#endif
