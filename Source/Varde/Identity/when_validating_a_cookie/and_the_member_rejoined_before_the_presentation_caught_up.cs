#if DEBUG
namespace Varde.Identity.when_validating_a_cookie;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_rejoined_before_the_presentation_caught_up : given.a_member_cookie
{
    IResult _result = null!;

    void Establish()
    {
        GivenProjectedMember(MemberRole.Parent, isHere: false);
        GivenCanonicalMember(MemberRole.Parent, isHere: true);
        GivenCookie(MemberRole.Parent);
    }

    async Task Because()
    {
        await IdentityEndpoints.ValidatePrincipal(Context);
        _result = await IdentityEndpoints.MeFromRequest(
            Context.HttpContext,
            new FakeMemberSession(Member, MemberRole.Parent),
            ReadModels);
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_the_canonical_session_signed_in() => Assert.NotNull(Context.Principal);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_answer_with_the_rejoined_member()
    {
        var current = (CurrentMember)((IValueHttpResult)_result).Value!;
        Assert.Equal(Member.Value, current.MemberId);
        Assert.Equal(MemberRole.Parent, current.Role);
    }
}
#endif
