#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_composing_a_members_profile;

/// <summary>
/// The composition carries her answer about the money and keeps the figure.
/// </summary>
/// <remarks>
/// The deliberate difference from <c>ShowLevels</c> and <c>ShowStreak</c>, which this method does
/// zero on the way out. What a member is owed is not the game — it is money a parent still has to
/// hand over — and whether her own choice may hide that from the person who owes it has not been
/// decided by the household. So the composition stays truthful and <c>Tally.AsSeenBy</c> applies the
/// silence to the one reader it is unambiguously about: her.
/// <para>
/// The pair with <c>and_a_parent_opened_it_instead</c> is what pins this. A method that silenced the
/// figure here would satisfy every spec about her own screen and quietly answer a question nobody
/// asked.
/// </para>
/// </remarks>
public class and_she_has_turned_the_money_off : given.a_member_with_something_to_show
{
    MemberProfile _profile;

    void Because() => _profile = Tally.For(
        Member,
        Standing,
        CompletionLog,
        Preferences(showLevels: true, showStreak: false, showMoneyWaiting: false),
        Today);

    [Fact] void should_carry_her_answer_about_the_money() =>
        Assert.False(_profile.ShowsMoneyWaiting);

    [Fact] void should_still_compose_every_krone_she_is_owed() =>
        Assert.Equal(30, _profile.Owed.Value);

    [Fact] void should_leave_what_she_has_earned_alone() =>
        Assert.Equal(50, _profile.TotalEarned.Value);

    [Fact] void should_leave_what_has_been_handed_over_alone() =>
        Assert.Equal(20, _profile.TotalPaidOut.Value);
}
#endif
