#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// A payload that omits the price leaves the concept null. The rule null-checks inside Must instead
// of selecting command.Price.Value, and this is the spec that says so: the readable-looking
// alternative dereferences the concept before any rule runs, so the request throws out of the
// validator and the parent gets a server error where a plain rejection was owed. That failure still
// leaves the command unsuccessful, so only the reason and the absence of an exception tell the two
// apart.
//
// What comes back is measured rather than assumed, and it is not this module's message. The missing
// value is caught ahead of OfferValidator's price rule and answered with the framework's own "The
// value is required.", which is English in both languages and outside the reach of
// Resources/for_messageParity. So the message is deliberately not asserted here — pinning a string
// this repository does not own would break on a package bump and would still not be the sentence a
// Norwegian household ought to read.
public class and_no_price_is_entered_at_all : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Validate(
        new OfferReward(
            "Filmkveld",
            RewardKind.Experience,
            null!,
            Level.Start,
            MemberId.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_reject_it_rather_than_fall_over_on_the_missing_value() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_have_thrown_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
