#if DEBUG
using Varde.Household.Members.Listing;

namespace Varde.Identity.when_asking_who_is_signed_in;

/// <summary>
/// An empty cookie is answered off the cookie alone, so it keeps being answerable while Chronicle
/// is away.
/// </summary>
/// <remarks>
/// The event store is made to fail here on purpose, and the spec is the discriminating half of
/// <see cref="and_the_event_store_is_reconnecting"/>. Both contexts have a broken read; only one of
/// them is a signed-in member. If the endpoint ever reaches for the read model before consulting
/// the session, this context turns into a <c>503</c> — and a household that genuinely has nobody
/// signed in would meet <i>the house is unreachable</i> instead of the member picker, which is the
/// same defect pointing the other way.
/// </remarks>
public class and_nobody_has_tapped_a_face : given.a_tablet_asking_who_it_is
{
    void Establish()
    {
        GivenNobodyHasSignedIn();
        GivenTheEventStoreIsReconnecting();
    }

    async Task Because() => Result = await Ask();

    [Fact] void should_answer_that_nobody_is_signed_in() =>
        Assert.Equal(StatusCodes.Status200OK, StatusOf(Result));

    [Fact] void should_name_nobody() => Assert.False(NamesAMember(Result));

    [Fact] void should_never_have_asked_the_event_store() =>
        ReadModels.DidNotReceive().GetInstanceById<Member>(
            Arg.Any<ReadModelKey>(),
            Arg.Any<ReadModelSessionId>());
}
#endif
