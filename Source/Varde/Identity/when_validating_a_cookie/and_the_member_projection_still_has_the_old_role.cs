#if DEBUG
using System.Security.Claims;

namespace Varde.Identity.when_validating_a_cookie;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_projection_still_has_the_old_role : given.a_member_cookie
{
    void Establish()
    {
        GivenProjectedMember(MemberRole.Administrator);
        GivenCanonicalMember(MemberRole.Parent);
    }

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_replace_it_with_the_canonical_role() => Assert.Equal(nameof(MemberRole.Parent), Context.Principal!.FindFirstValue(ClaimTypes.Role));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_renew_the_corrected_cookie() => Assert.True(Context.ShouldRenew);
}
#endif
