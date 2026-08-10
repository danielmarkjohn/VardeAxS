#if DEBUG
using Varde.Progression;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// Uniqueness is enforced by the kernel at append time rather than by a validator read, so it needs a
// real append: a validator reads before it writes, and two parents adding the same treat at once
// would both pass. The casing differs on purpose — two entries called "Filmkveld" and "filmkveld"
// make the choice ambiguous at exactly the moment a child is deciding what a fortnight of work was
// for.
public class and_the_catalogue_already_holds_something_by_that_name : Specification
{
    readonly EventScenario _scenario = new();
    AppendResult _result;

    async Task Establish() =>
        await _scenario.Given
            .ForEventSource(RewardId.New())
            .Events(new RewardOffered(
                "Filmkveld",
                RewardKind.Experience,
                new RewardAmount(30),
                Level.Start,
                MemberId.NotSet));

    async Task Because() =>
        _result = await _scenario.EventSequence.Append(
            RewardId.New(),
            new RewardOffered(
                "filmkveld",
                RewardKind.Experience,
                new RewardAmount(45),
                new Level(3),
                MemberId.NotSet));

    [Fact] void should_violate_the_unique_reward_title_constraint() =>
        _result.ShouldHaveConstraintViolationFor(UniqueRewardTitleConstraint.Name);
}
#endif
