#if DEBUG
using DeclineChore = Varde.Chores.Decline.Decline;

namespace Varde.Chores.Decline.when_declining_a_chore;

public class and_a_sibling_tries_to_clear_someone_elses_board : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herBrother = MemberId.New();
    readonly ChoreId _theDishwasher = ChoreId.New();
    readonly CommandScenario<DeclineChore> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_herBrother, MemberRole.Child).WithToday(_today);

    async Task Because() => _result = await _scenario.Validate(new DeclineChore(_emily, _theDishwasher));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();
}
#endif
