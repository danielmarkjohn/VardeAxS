#if DEBUG
namespace Varde.Identity.when_asking_who_is_signed_in;

/// <summary>
/// The ordinary answer, which the third status code must not have disturbed.
/// </summary>
/// <remarks>
/// Here so that the refusal cannot be made to pass by refusing everything. A catch placed around
/// too much, or a status code returned unconditionally, still satisfies
/// <see cref="and_the_event_store_is_reconnecting"/>; it fails this.
/// </remarks>
public class and_the_cookie_names_a_member_who_is_there : given.a_tablet_asking_who_it_is
{
    void Establish() => GivenTheMemberIsInTheHousehold(MemberRole.Parent);

    async Task Because() => Result = await Ask();

    [Fact] void should_let_them_in() => Assert.Equal(StatusCodes.Status200OK, StatusOf(Result));

    [Fact] void should_name_them() => Assert.True(NamesAMember(Result));

    [Fact] void should_hand_over_what_the_household_knows_about_them()
    {
        var current = (CurrentMember)((IValueHttpResult)Result).Value!;
        Assert.Equal(Member.Value, current.MemberId);
        Assert.Equal("Pappa", current.Name);
        Assert.Equal("bear", current.Avatar);
        Assert.Equal(MemberRole.Parent, current.Role);
    }
}
#endif
