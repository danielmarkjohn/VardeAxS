#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

// What holds the awkward selector in DefineValidator in place. A payload that omits the field leaves
// the concept null — not RewardAmount.Nothing, which is a number somebody chose — and the readable
// RuleFor(c => c.Reward.Value) would dereference it before any rule ran, throwing out of the
// validator instead of producing the rejection the caller is owed (analyzer ARC0013).
//
// Only the reason is pinned here, deliberately. Which rule answers an absent reward is a product
// question nobody has settled: `command.Reward?.Value <= MaximumReward` is false for null, so today
// the parent is told the reward is too high, about a field they left blank. Asserting that sentence
// would freeze a message that is arguably wrong; asserting the reason pins the part that is not in
// question — an omitted concept comes back as a rule's answer, not as the validator falling over.
public class and_no_reward_is_sent_at_all : given.a_parent_defining_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineChore(
            "Vaske bilen",
            ChoreKind.Oppdrag,
            Level.Start,
            null!,
            new ExperiencePoints(35),
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
