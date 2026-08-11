#if DEBUG
using DescribeChore = Varde.Chores.Describe.Describe;

namespace Varde.Chores.Describe.when_describing_a_chore;

public class and_one_of_the_steps_is_blank : given.a_parent_describing_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DescribeChore(
            TheDishwasher,
            FirstMove.NotSet,
            ["åpne luka", "   ", "lukk luka"],
            DoneLooksLike.NotSet,
            WhyItMatters.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => Result.ShouldHaveValidationErrors();

    [Fact] void should_say_a_step_cannot_be_empty() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Describe_StepCannotBeBlank);
}
#endif
