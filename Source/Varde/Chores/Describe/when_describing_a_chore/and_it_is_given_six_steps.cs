#if DEBUG
using DescribeChore = Varde.Chores.Describe.Describe;

namespace Varde.Chores.Describe.when_describing_a_chore;

public class and_it_is_given_six_steps : given.a_parent_describing_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DescribeChore(
            TheDishwasher,
            FirstMove.NotSet,
            ["åpne luka", "ta ut glass", "ta ut tallerkener", "ta ut bestikk", "lukk luka", "si ifra"],
            DoneLooksLike.NotSet,
            WhyItMatters.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => Result.ShouldHaveValidationErrors();

    // Formatted the same way the validator formats it, so the assertion follows a translation rather
    // than pinning one: the raw template still carries its {0} and would never match the filled message.
    [Fact] void should_name_the_most_steps_a_chore_may_hold() =>
        Result.ShouldHaveValidationErrorFor(
            LocalizedMessage.With(ChoresMessages.Describe_TooManySteps, ChoreSteps.Most));
}
#endif
