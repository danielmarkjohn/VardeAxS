#if DEBUG
using System.Security.Claims;

namespace Varde.Identity.when_validating_a_cookie;

public class and_the_members_role_changed : given.a_member_cookie
{
    void Establish() => GivenMember(MemberRole.Parent);

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246
    [Fact] void should_replace_the_old_role() =>

        // pi-lens-ignore: lsp:CS0103
        Assert.Equal(nameof(MemberRole.Parent), Context.Principal!.FindFirstValue(ClaimTypes.Role));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS0103
    [Fact] void should_renew_the_cookie() => Assert.True(Context.ShouldRenew);
}
#endif
