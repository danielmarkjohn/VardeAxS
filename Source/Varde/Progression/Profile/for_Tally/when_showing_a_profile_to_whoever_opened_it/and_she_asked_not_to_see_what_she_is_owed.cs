#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_showing_a_profile_to_whoever_opened_it;

/// <summary>
/// Her own screen goes quiet about the money, and gives nothing else up.
/// </summary>
/// <remarks>
/// The figure is not merely hidden — it is not sent, the same standard <c>ShowsLevels</c> and
/// <c>ShowsStreak</c> are held to. A number a member has switched off that still arrives in the
/// payload is one careless component away from being on screen, and is in the browser's memory on a
/// shared kitchen tablet either way.
/// <para>
/// What she has earned and what has been handed over stay exactly as they were. Those are history —
/// settled, and already in her hand — while the dashed figure is the one still pending, and it is the
/// pending one this setting is named for.
/// </para>
/// </remarks>
public class and_she_asked_not_to_see_what_she_is_owed : given.a_profile_with_money_waiting
{
    MemberProfile _seen;

    void Because() => _seen = Tally.AsSeenBy(Profile(showsMoneyWaiting: false), Emily);

    [Fact] void should_send_no_waiting_money_at_all() => Assert.Equal(0, _seen.Owed.Value);

    [Fact] void should_say_the_zero_is_a_silence_rather_than_an_empty_purse() =>
        Assert.False(_seen.ShowsMoneyWaiting);

    [Fact] void should_leave_what_she_has_earned_alone() =>
        Assert.Equal(50, _seen.TotalEarned.Value);

    [Fact] void should_leave_what_has_been_handed_over_alone() =>
        Assert.Equal(20, _seen.TotalPaidOut.Value);

    // Nothing else on the profile is hers to lose by turning one figure off.
    [Fact] void should_leave_the_level_alone() => Assert.Equal(3, _seen.Level.Value);

    [Fact] void should_still_count_what_she_got_done_today() =>
        Assert.Equal(1, _seen.ChoresDoneToday);
}
#endif
