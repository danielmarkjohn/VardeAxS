#if DEBUG
namespace Varde.Identity.when_asking_who_is_signed_in;

// pi-lens-ignore: lsp:CS0246
public class and_the_projection_still_has_the_old_role : given.a_tablet_asking_who_it_is
{
    void Establish()
    {
        GivenTheMemberIsInTheHousehold(MemberRole.Administrator);
        Session.Role.Returns(MemberRole.Parent);
    }

    async Task Because() => Result = await Ask();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_answer_with_the_validated_cookie_role()
    {
        var current = (CurrentMember)((IValueHttpResult)Result).Value!;
        Assert.Equal(MemberRole.Parent, current.Role);
    }
}
#endif
