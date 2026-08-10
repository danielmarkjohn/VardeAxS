#if DEBUG
using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward.given;

// Only a parent may put something on the catalogue, so that is the backdrop every spec below shares.
// What is being offered, and what is wrong with it, is stated in each of them.
public abstract class a_parent_adding_to_the_catalogue : Specification
{
    protected CommandScenario<OfferReward> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new CommandScenario<OfferReward>().AsRole(MemberRole.Parent);
}
#endif
