#if DEBUG
using Microsoft.AspNetCore.Authentication;

namespace Varde.Identity.when_validating_a_cookie;

// pi-lens-ignore: lsp:CS0246
public class and_the_presentation_has_not_been_rebuilt_yet : given.a_member_cookie
{
    void Establish() => GivenCanonicalMember(MemberRole.Administrator);

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_reject_authority_for_this_request() => Assert.Null(Context.Principal);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_mark_me_as_temporarily_unavailable() =>
        Assert.True(Context.HttpContext.Items.ContainsKey(IdentityEndpoints.AuthorityUnavailableItem));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_keep_the_recoverable_cookie() => Assert.DoesNotContain(
        Authentication.ReceivedCalls(),
        call => call.GetMethodInfo().Name == nameof(IAuthenticationService.SignOutAsync));
}
#endif
