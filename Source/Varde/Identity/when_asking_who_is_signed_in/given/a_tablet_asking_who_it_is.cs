#if DEBUG
using Grpc.Core;
using Microsoft.AspNetCore.Http;
using NSubstitute.ExceptionExtensions;
using Varde.Household.Members.Listing;

namespace Varde.Identity.when_asking_who_is_signed_in.given;

/// <summary>
/// A tablet waking up and asking <c>/api/identity/me</c> who is looking at it.
/// </summary>
/// <remarks>
/// <c>IdentityEndpoints.Me</c> is driven directly rather than over HTTP, because what is worth
/// specifying is the <i>status code</i> it chooses, and there are three of them for two possible
/// stories about the household. The alternative — reading them off a running server — needs an
/// event store caught mid-reconnect, which is a two-second window nobody can schedule.
/// <para>
/// Both dependencies are substituted, and that is the whole point of the pairing: the session comes
/// from the cookie and the member comes from Chronicle, so a spec can hold one steady while the
/// other fails. That is exactly the state the endpoint has to be able to describe.
/// </para>
/// </remarks>
public abstract class a_tablet_asking_who_it_is : Specification
{
    protected MemberId Member;
    protected IMemberSession Session;
    protected IReadModels ReadModels;
    protected IResult Result;

    void Establish()
    {
        Member = MemberId.New();
        ReadModels = Substitute.For<IReadModels>();
        Session = Substitute.For<IMemberSession>();
        Session.MemberId.Returns(Member);
        Session.IsSignedIn.Returns(true);
    }

    /// <summary>
    /// Nobody has tapped a face — the cookie names no one.
    /// </summary>
    protected void GivenNobodyHasSignedIn()
    {
        Session.IsSignedIn.Returns(false);
        Session.MemberId.Returns(MemberId.NotSet);
    }

    /// <summary>
    /// The household knows this member.
    /// </summary>
    /// <param name="role">What they are allowed to do.</param>
    /// <param name="isHere">Whether they still belong on active household surfaces.</param>
    protected void GivenTheMemberIsInTheHousehold(MemberRole role, bool isHere = true)
    {
        Session.Role.Returns(role);
        ReadModels
            .GetInstanceById<Member>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
            .Returns(new Member(Member, "Pappa", "bear", role, false, isHere));
    }

    /// <summary>
    /// Chronicle is between connections, so the read cannot be carried at all.
    /// </summary>
    /// <remarks>
    /// The exception is the one measured coming out of <c>GetInstanceById</c> on 2026-08-11 while a
    /// Chronicle container was restarting: <c>Cancelled</c>, <i>gRPC call disposed</i>. It is thrown
    /// unwrapped, which is why the endpoint catches <see cref="RpcException"/> and nothing wider.
    /// </remarks>
    protected void GivenTheEventStoreIsReconnecting() =>
        ReadModels
            .GetInstanceById<Member>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
            .Throws(new RpcException(new Status(StatusCode.Cancelled, "gRPC call disposed.")));

    /// <summary>
    /// Asks who is signed in.
    /// </summary>
    /// <returns>What the endpoint answered.</returns>
    protected Task<IResult> Ask() => IdentityEndpoints.Me(Session, ReadModels);

    /// <summary>
    /// The status code the endpoint answered with.
    /// </summary>
    /// <param name="result">The result to read.</param>
    /// <returns>The status code.</returns>
    protected static int StatusOf(IResult result) => ((IStatusCodeHttpResult)result).StatusCode!.Value;

    /// <summary>
    /// Whether the answer carries a body the browser would read as a member.
    /// </summary>
    /// <param name="result">The result to read.</param>
    /// <returns>True when a body is present and is not null.</returns>
    /// <remarks>
    /// A <c>200</c> with a null body is the app's way of saying <i>nobody is signed in</i>, so a
    /// spec asserting the refusal has to check that the refusal is not accidentally wearing that
    /// shape. A result carrying no value at all is not one either.
    /// </remarks>
    protected static bool NamesAMember(IResult result) =>
        result is IValueHttpResult { Value: not null };
}
#endif
