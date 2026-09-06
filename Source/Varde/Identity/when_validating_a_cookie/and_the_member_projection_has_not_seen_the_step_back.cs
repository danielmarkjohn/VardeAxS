#if DEBUG
namespace Varde.Identity.when_validating_a_cookie;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_projection_has_not_seen_the_step_back : given.a_member_cookie
{
    void Establish()
    {
        GivenProjectedMember(MemberRole.Administrator, true);
        GivenCanonicalMember(MemberRole.Administrator, false);
    }

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_reject_the_stale_principal() => Assert.Null(Context.Principal);
}
#endif
