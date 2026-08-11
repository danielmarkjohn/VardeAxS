#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_showing_a_profile_to_whoever_opened_it;

/// <summary>
/// A member's own presentation choice does not hide her balance from anybody else.
/// </summary>
/// <remarks>
/// ⚠️ <b>This is the spec that keeps a question open rather than one that closes a rule.</b> Whether a
/// member may conceal what she is owed from the parent who owes it is a household decision, and it
/// has not been taken. Until it is, the setting means "quieter on my screens" and nothing wider — so a
/// parent reading her profile sees the debt, and the payout queue, which reads <c>MemberStanding</c>
/// and never comes through here at all, is untouched.
/// <para>
/// If that decision is ever taken the other way, this spec is the one that has to change, and the
/// change should be deliberate enough to have to edit a file that says so.
/// </para>
/// </remarks>
public class and_a_parent_opened_it_instead : given.a_profile_with_money_waiting
{
    MemberProfile _seen;

    void Because() => _seen = Tally.AsSeenBy(Profile(showsMoneyWaiting: false), Dad);

    [Fact] void should_send_every_krone_the_household_still_owes_her() =>
        Assert.Equal(30, _seen.Owed.Value);

    // Her answer still travels, so a screen that decides to honour it later has it to hand.
    [Fact] void should_still_carry_her_own_answer_about_it() =>
        Assert.False(_seen.ShowsMoneyWaiting);
}
#endif
