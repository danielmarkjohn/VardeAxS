#if DEBUG
using DescribeChore = Varde.Chores.Describe.Describe;

namespace Varde.Chores.Describe.when_describing_a_chore;

// The cap is not enforced by a ConceptValidator<StepText>, because a concept validator fires on a
// concept sitting on a command as a property of its own and this one only ever arrives inside a
// collection — so this spec is the only thing standing between the rule and never running at all.
public class and_a_step_runs_past_one_line : given.a_parent_describing_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DescribeChore(
            TheDishwasher,
            FirstMove.NotSet,
            [new string('å', StepText.MaximumLength + 1)],
            DoneLooksLike.NotSet,
            WhyItMatters.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => Result.ShouldHaveValidationErrors();

    [Fact] void should_name_the_longest_a_step_may_be() =>
        Result.ShouldHaveValidationErrorFor(
            LocalizedMessage.With(ChoresMessages.Describe_StepTooLong, StepText.MaximumLength));
}
#endif
