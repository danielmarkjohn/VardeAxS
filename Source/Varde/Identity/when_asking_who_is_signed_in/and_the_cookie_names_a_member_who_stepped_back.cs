#if DEBUG
namespace Varde.Identity.when_asking_who_is_signed_in;

public class and_the_cookie_names_a_member_who_stepped_back : given.a_tablet_asking_who_it_is
{
    void Establish() => GivenTheMemberIsInTheHousehold(MemberRole.Parent, isHere: false);

    async Task Because() => Result = await Ask();

    [Fact] void should_answer_that_nobody_is_signed_in() =>
        Assert.Equal(StatusCodes.Status200OK, StatusOf(Result));

    [Fact] void should_name_nobody() => Assert.False(NamesAMember(Result));
}
#endif
