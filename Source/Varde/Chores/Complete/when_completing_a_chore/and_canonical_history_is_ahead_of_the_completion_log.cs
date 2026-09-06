#if DEBUG
using Varde.Chores.Catalog;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

/// <summary>
/// Proves the canonical refusal returned after projected validation becomes the command's named
/// validation result rather than an exception or an appended second payment.
/// </summary>
// pi-lens-ignore: lsp:CS0246
public class and_canonical_history_is_ahead_of_the_completion_log : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);
        _scenario.Services.AddSingleton<IMemberRewardAccount>(
            new FakeMemberRewardAccount
            {
                CompletionFailure = ValidationResult.Error(DuplicateMessage()),
            });

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberStanding(
                _emily,
                "Emily",
                new ExperiencePoints(60),
                new RewardAmount(30),
                RewardAmount.Nothing,
                RewardAmount.Nothing));
        _scenario.Given.ForEventSource(_emily).ReadModel(new MemberCompletionLog(_emily, []));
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

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    [Fact] void should_carry_the_named_canonical_refusal() =>
        _result.ShouldHaveValidationErrorFor(DuplicateMessage());

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_append_nothing() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(EventSequenceNumber.Unavailable);

    // pi-lens-ignore: lsp:CS0103
    static string DuplicateMessage() => ChoresMessages.Complete_AlreadyDoneToday;
}
#endif
