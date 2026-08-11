#if DEBUG
namespace Varde.Identity.when_asking_who_is_signed_in;

/// <summary>
/// A parent stays signed in through a reconnect, because the endpoint says it cannot tell rather
/// than saying nobody is there.
/// </summary>
/// <remarks>
/// The costly version of this bug is not the status code, it is the sentence it produces. A
/// <c>500</c> here reaches a browser that reads every non-2xx as "nobody signed in", so the wall
/// tablet draws the member picker — and the members query is down in the same window, so the picker
/// reads <i>nobody lives here yet</i>. That is this project's documented signature for having
/// connected to a different project's database, produced by a two-second blip in this one.
/// <para>
/// So the assertion is a pair, and the second half is the one that matters: a refusal must not be
/// wearing the shape of an answer. <c>200</c> with a null body already means <i>nobody</i>, and
/// silently becoming that is exactly the collapse this endpoint exists to prevent.
/// </para>
/// </remarks>
public class and_the_event_store_is_reconnecting : given.a_tablet_asking_who_it_is
{
    void Establish() => GivenTheEventStoreIsReconnecting();

    async Task Because() => Result = await Ask();

    [Fact] void should_say_it_cannot_answer_right_now() =>
        Assert.Equal(StatusCodes.Status503ServiceUnavailable, StatusOf(Result));

    [Fact] void should_not_say_anybody_is_signed_in() =>
        Assert.False(NamesAMember(Result));

    [Fact] void should_not_answer_the_way_it_answers_for_an_empty_household() =>
        Assert.NotEqual(StatusCodes.Status200OK, StatusOf(Result));
}
#endif
