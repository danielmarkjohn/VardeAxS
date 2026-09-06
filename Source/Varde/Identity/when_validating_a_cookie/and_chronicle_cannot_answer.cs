#if DEBUG
namespace Varde.Identity.when_validating_a_cookie;

public class and_chronicle_cannot_answer : given.a_member_cookie
{
    void Establish() => GivenChronicleCannotAnswer();

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_reject_authority_for_this_request() => Assert.Null(Context.Principal);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_mark_me_as_temporarily_unavailable() => Assert.True(Context.HttpContext.Items.ContainsKey(IdentityEndpoints.AuthorityUnavailableItem));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_renew_an_unverified_copy() => Assert.False(Context.ShouldRenew);
}
#endif
