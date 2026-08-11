#if DEBUG
using Varde.Chores.Catalog;
using Varde.Progression;

using DescribeChore = Varde.Chores.Describe.Describe;

namespace Varde.Chores.Describe.when_describing_a_chore;

// Its own backdrop rather than the shared one, because the retirement is the thing this spec is
// about. A retired chore is never on anybody's board again, so a description written for it could
// not be read by anyone — refused with the reason rather than accepted and lost.
public class and_the_chore_has_been_retired : Specification
{
    readonly ChoreId _theOldPaperRound = ChoreId.New();
    readonly CommandScenario<DescribeChore> _scenario = new();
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
        new DescribeChore(
            _theOldPaperRound,
            "hent sekken",
            [],
            DoneLooksLike.NotSet,
            WhyItMatters.NotSet));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();

    [Fact] void should_say_the_chore_is_off_the_board() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Describe_ChoreMustBeOnTheBoard);
}
#endif
