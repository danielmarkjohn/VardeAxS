#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_showing_a_profile_to_whoever_opened_it;

/// <summary>
/// The other side of the switch: with it on, the figure travels.
/// </summary>
/// <remarks>
/// Kept beside its sibling deliberately. A rule that zeroed the money for everybody would satisfy the
/// switched-off spec perfectly, so the pair is what pins the behaviour rather than either one alone.
/// </remarks>
public class and_she_still_wants_to_see_what_she_is_owed : given.a_profile_with_money_waiting
{
    MemberProfile _seen;

    void Because() => _seen = Tally.AsSeenBy(Profile(showsMoneyWaiting: true), Emily);

    [Fact] void should_send_every_krone_she_is_owed() => Assert.Equal(30, _seen.Owed.Value);

    [Fact] void should_say_the_figure_is_a_figure() => Assert.True(_seen.ShowsMoneyWaiting);
}
#endif
