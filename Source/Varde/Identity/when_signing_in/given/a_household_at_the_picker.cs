#if DEBUG
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Varde.Household.Members.Credentials;
using Varde.Household.Members.Listing;

namespace Varde.Identity.when_signing_in.given;

/// <summary>
/// One member standing in front of the tablet, and nothing else.
/// </summary>
/// <remarks>
/// <c>IdentityEndpoints.SignIn</c> is driven directly rather than through Arc, because it is not an
/// Arc command — signing in appends nothing, it only mints a cookie — and because the thing worth
/// specifying is what it does to the process-wide attempt counter.
/// <para>
/// Every context uses a freshly minted <see cref="MemberId"/>. That counter is a static shared by
/// the whole test run, so isolation has to come from the key rather than from clearing it; a spec
/// that reset it globally would race every other spec in this folder.
/// </para>
/// <para>
/// The cookie itself is stubbed. <c>HttpContext.SignInAsync</c> resolves
/// <see cref="IAuthenticationService"/> out of the request's services, so a substitute registered
/// there is all it takes — and what a real cookie handler would write is ASP.NET's business, not
/// this file's.
/// </para>
/// </remarks>
public abstract class a_household_at_the_picker : Specification
{
    protected MemberId Member;
    protected IReadModels ReadModels;
    protected HttpContext Context;
    protected IResult Result;

    void Establish()
    {
        Member = MemberId.New();
        ReadModels = Substitute.For<IReadModels>();

        var services = new ServiceCollection();
        services.AddSingleton(Substitute.For<IAuthenticationService>());
        Context = new DefaultHttpContext { RequestServices = services.BuildServiceProvider() };
    }

    /// <summary>
    /// Puts the member in the household, with or without a code.
    /// </summary>
    /// <param name="role">What they are allowed to do.</param>
    /// <param name="pinHash">Their stored verifier, or <see cref="PinHash.NotSet"/>.</param>
    /// <param name="requiresPin">Whether they are asked for a code at all.</param>
    protected void GivenMember(MemberRole role, PinHash pinHash, bool requiresPin)
    {
        ReadModels
            .GetInstanceById<MemberCredential>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
            .Returns(new MemberCredential(Member, pinHash, requiresPin));

        ReadModels
            .GetInstanceById<Member>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
            .Returns(new Member(Member, "Emily", "fox", role, requiresPin));
    }

    /// <summary>
    /// Taps the member's picture and types whatever is given.
    /// </summary>
    /// <param name="pin">The digits typed, empty for a tap alone.</param>
    /// <returns>What the endpoint answered.</returns>
    protected Task<IResult> SignIn(string pin) =>
        IdentityEndpoints.SignIn(
            new SignInRequest(Member.Value, pin),
            ReadModels,
            new FakePinHasher(),
            TimeProvider.System,
            Context);

    /// <summary>
    /// How many failed attempts stand against the member right now.
    /// </summary>
    /// <returns>The count.</returns>
    protected int FailedAttempts() => IdentityEndpoints.FailedAttemptsFor(Member.Value);

    /// <summary>
    /// The status code the endpoint answered with.
    /// </summary>
    /// <param name="result">The result to read.</param>
    /// <returns>The status code.</returns>
    protected static int StatusOf(IResult result) => ((IStatusCodeHttpResult)result).StatusCode!.Value;
}
#endif
