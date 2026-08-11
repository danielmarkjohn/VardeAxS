#if DEBUG
namespace Varde.Identity.when_asking_who_is_signed_in;

/// <summary>
/// A cookie outlives the member it names, and that is genuinely nobody rather than a broken read.
/// </summary>
/// <remarks>
/// The two ways the read model can fail to produce a member are opposite facts and must stay
/// opposite answers. "There is no such member" is settled — the household really has removed them,
/// and the tablet should go back to the picker. "I could not ask" is not settled, and going back to
/// the picker there is the defect. This context is what stops the reconnect fix from being written
/// as <i>any absent member means the house is unreachable</i>.
/// </remarks>
public class and_the_member_has_left_the_household : given.a_tablet_asking_who_it_is
{
    async Task Because() => Result = await Ask();

    [Fact] void should_answer_that_nobody_is_signed_in() =>
        Assert.Equal(StatusCodes.Status200OK, StatusOf(Result));

    [Fact] void should_name_nobody() => Assert.False(NamesAMember(Result));
}
#endif
