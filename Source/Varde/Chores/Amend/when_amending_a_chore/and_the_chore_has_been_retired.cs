#if DEBUG
using Varde.Chores.Catalog;
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore;

// Its own backdrop rather than the shared one, because the retirement is the thing this spec is
// about. A retired chore never appears on anybody's board again, so re-pricing one changes nothing a
// person can see — and a parent who is trying to bring it back needs to be told that retirement,
// rather than the price, is what is in their way.
public class and_the_chore_has_been_retired : Specification
{
    readonly ChoreId _theOldPaperRound = ChoreId.New();
    readonly CommandScenario<AmendChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_theOldPaperRound).ReadModel(
            new ChoreDefinition(
                _theOldPaperRound,
                "Avisrunden",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(20),
                new ExperiencePoints(25),
                Weekdays.Weekend,
                MemberId.NotSet,
                IsSharedWork: false,
                IsRetired: true));
    }

    async Task Because() => _result = await _scenario.Validate(
        new AmendChore(
            _theOldPaperRound,
            "Avisrunden",
            Level.Start,
            new RewardAmount(30),
            new ExperiencePoints(25),
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();

    [Fact] void should_say_the_chore_is_off_the_board() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Amend_ChoreMustBeOnTheBoard);
}
#endif
