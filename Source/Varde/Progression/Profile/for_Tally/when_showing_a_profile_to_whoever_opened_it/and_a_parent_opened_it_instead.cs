#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_showing_a_profile_to_whoever_opened_it;

/// <summary>
/// A member's own presentation choice does not hide her balance from anybody else.
/// </summary>
/// <remarks>
/// ⚠️ <b>This spec used to say it was keeping a question open. The question has been answered, and
/// the answer is what was already here.</b> Whether a member may conceal what she is owed from the
/// parent who owes it was a household decision, and it was taken: <b>her preference governs her own
/// screens only.</b> The figure is a debt a parent owes her, and a debt the payer cannot see is a debt
/// that gets forgotten — which costs her the money rather than the setting. So the setting means
/// "quieter on my screens" and nothing wider: a parent reading her profile sees the debt, the
/// household overview keeps showing it, and the payout queue, which reads <c>MemberStanding</c> and
/// never comes through here at all, is untouched.
/// <para>
/// The line against <c>ShowsLevels</c> and <c>ShowsStreak</c> is that those govern <i>the game</i>, so
/// leaving the game leaves it everywhere. <b>Widening this one is a product change</b>, and the
/// argument that it would be "more consistent" is the one to distrust — the two settings are already
/// consistent, about different objects. This spec is the file that has to be edited to make that
/// change, which is the point of it.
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
