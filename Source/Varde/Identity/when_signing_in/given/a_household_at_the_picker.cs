#if DEBUG
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Varde.Household.Members;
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
    protected IHouseholdAdministration Administration;
    protected IAuthenticationService Authentication;
    protected HttpContext Context;
    protected IResult Result;

    void Establish()
    {
        Member = MemberId.New();
        ReadModels = Substitute.For<IReadModels>();
        Administration = Substitute.For<IHouseholdAdministration>();

        Authentication = Substitute.For<IAuthenticationService>();
        var services = new ServiceCollection();
        services.AddSingleton(Authentication);
        Context = new DefaultHttpContext { RequestServices = services.BuildServiceProvider() };
    }

    /// <summary>
    /// Puts the member in the household, with or without a code.
    /// </summary>
    /// <param name="role">What they are allowed to do.</param>
    /// <param name="pinHash">Their stored verifier, or <see cref="PinHash.NotSet"/>.</param>
    /// <param name="requiresPin">Whether they are asked for a code at all.</param>
    /// <param name="isHere">Whether they still belong on the active household surfaces.</param>
    /// <param name="credentialVersion">The canonical credential generation.</param>
    protected void GivenMember(
        MemberRole role,
        PinHash pinHash,
        bool requiresPin,
        bool isHere = true,
        int credentialVersion = 1)
    {
        ReadModels
            .GetInstanceById<MemberCredential>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
            .Returns(new MemberCredential(Member, pinHash, requiresPin, credentialVersion));

        ReadModels
            .GetInstanceById<Member>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
            .Returns(new Member(Member, "Emily", "fox", role, requiresPin, isHere));

        Administration
            .Current(Arg.Any<MemberId>())
            .Returns(new AdministrationMember(
                Member,
                role,
                isHere,
                requiresPin,
                credentialVersion));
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
            Administration,
            TimeProvider.System,
            Context);

    /// <summary>
    /// How many failed attempts stand against the member right now.
    /// </summary>
    /// <returns>The count.</returns>
    protected int FailedAttempts() => IdentityEndpoints.FailedAttemptsFor(Member.Value);

    /// <summary>Gets the principal passed to the successful cookie sign-in.</summary>
    /// <returns>The principal written by the endpoint.</returns>
    protected ClaimsPrincipal IssuedPrincipal()
    {
        var call = Assert.Single(
            Authentication.ReceivedCalls(),
            candidate => candidate.GetMethodInfo().Name == nameof(IAuthenticationService.SignInAsync));
        return (ClaimsPrincipal)call.GetArguments()[2]!;
    }

    /// <summary>
    /// The status code the endpoint answered with.
    /// </summary>
    /// <param name="result">The result to read.</param>
    /// <returns>The status code.</returns>
    protected static int StatusOf(IResult result) => ((IStatusCodeHttpResult)result).StatusCode!.Value;
}
#endif
