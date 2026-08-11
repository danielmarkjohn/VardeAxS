using System.Collections.Concurrent;
using System.Security.Claims;
using Grpc.Core;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Varde.Household.Members.Credentials;
using Varde.Household.Members.Listing;
using Claim = System.Security.Claims.Claim;

namespace Varde.Identity;

/// <summary>
/// The request body for signing in.
/// </summary>
/// <param name="MemberId">The member tapped on the picker.</param>
/// <param name="Pin">The PIN typed on the keypad, or empty for a member who has none.</param>
public record SignInRequest(Guid MemberId, string Pin);

/// <summary>
/// Who is currently signed in, as the frontend sees it.
/// </summary>
/// <param name="MemberId">The signed-in member's id.</param>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The member's picture.</param>
/// <param name="Role">What the member is allowed to do.</param>
public record CurrentMember(Guid MemberId, string Name, string Avatar, MemberRole Role);

/// <summary>
/// Sign-in, sign-out and "who am I", as plain endpoints.
/// </summary>
/// <remarks>
/// Not Arc commands. A command runs inside the authorization pipeline these endpoints exist to
/// establish, and its result is an event — but signing in appends nothing to the event store. It
/// only mints a cookie. Modelling it as a command would put a credential in a command payload and
/// a non-fact in the log.
/// </remarks>
public static class IdentityEndpoints
{
    /// <summary>How many wrong PINs a member may enter before being locked out for a while.</summary>
    public const int MaxAttempts = 5;

    /// <summary>How long a lockout lasts.</summary>
    public static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(5);

    /// <summary>
    /// Failed sign-in attempts per member.
    /// </summary>
    /// <remarks>
    /// A four-digit PIN is trivially brute-forceable — ten thousand guesses — so the only thing
    /// standing between a curious sibling and someone else's account is this rate limit. In-memory
    /// is the right scope: one process serves one household, and a restart clearing the counters is
    /// not a threat worth a datastore.
    /// </remarks>
    static readonly ConcurrentDictionary<Guid, FailedAttempts> _attempts = new();

    /// <summary>
    /// Maps the identity endpoints onto the application.
    /// </summary>
    /// <param name="app">The application to map onto.</param>
    /// <returns>The application, for chaining.</returns>
    public static WebApplication MapIdentityEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/identity").ExcludeFromDescription();

        group.MapPost("/sign-in", SignIn).AllowAnonymous();
        group.MapPost("/sign-out", (Delegate)SignOutMember).AllowAnonymous();
        group.MapGet("/me", Me).AllowAnonymous();

        return app;
    }

    /// <summary>
    /// How many failed sign-ins currently stand against a member.
    /// </summary>
    /// <param name="memberId">The member to count for.</param>
    /// <returns>The number of consecutive failures, zero when there are none.</returns>
    /// <remarks>
    /// Internal, and it exists so the specs can assert on the counter rather than on a lockout five
    /// attempts later. The rule that matters most in this file — that a member with no PIN never
    /// touches this counter — is otherwise unobservable from outside: the success path clears the
    /// counter, so a defect that incremented it on the way in would leave no trace to test for, and
    /// a seven-year-old would find it by being locked out of her own board.
    /// </remarks>
    internal static int FailedAttemptsFor(Guid memberId) =>
        _attempts.TryGetValue(memberId, out var attempts) ? attempts.Count : 0;

    /// <summary>
    /// Signs a member in, either on the tap alone or against their PIN.
    /// </summary>
    /// <param name="request">The member tapped, and whatever was typed.</param>
    /// <param name="readModels">Reads the member and their stored verifier.</param>
    /// <param name="hasher">Checks a submitted PIN against the verifier.</param>
    /// <param name="timeProvider">Supplies now, for the lockout window.</param>
    /// <param name="context">The request, which the cookie is minted onto.</param>
    /// <returns>The signed-in member, or a refusal.</returns>
    /// <remarks>
    /// Internal rather than private so the specs can drive it directly. There is no other way in:
    /// the lockout counter is process state, and the rules worth pinning here are about what does
    /// <i>not</i> happen to it.
    /// <para>
    /// <b>The credential-less path is checked first, before the lockout, and touches nothing.</b>
    /// A member with no PIN (<c>D12</c>) is signed in on the strength of having been tapped. That
    /// order is the point, not an optimisation: if she fell through to the verify path she would
    /// fail it — there is no verifier to match — and every tap on her own face would count towards
    /// a five-strike lockout. A seven-year-old would lock herself out of her own chore board in
    /// five taps, having typed nothing. She is also deliberately exempt from the lockout check
    /// itself, so a counter left over from a code she used to have cannot leave her at a closed
    /// door with no keypad to open it.
    /// </para>
    /// <para>
    /// It is equally deliberate that this path does not <i>clear</i> the counter either. Clearing
    /// is what a proven credential earns; an unauthenticated tap must not be able to wipe the rate
    /// limit standing against somebody else's account.
    /// </para>
    /// </remarks>
    internal static async Task<IResult> SignIn(
        SignInRequest request,
        IReadModels readModels,
        IPinHasher hasher,
        TimeProvider timeProvider,
        HttpContext context)
    {
        var now = timeProvider.GetUtcNow();
        var memberId = new MemberId(request.MemberId);
        var credential = await readModels.GetInstanceById<MemberCredential>(memberId.Value.ToString());
        var member = await readModels.GetInstanceById<Member>(memberId.Value.ToString());

        // MemberCredential is the authority on this, never Member.RequiresPin: the latter is a copy
        // the browser is handed to decide whether to draw a keypad, and a decision about who gets
        // in may not depend on a value that has crossed the wire.
        if (credential is not null && member is not null && !credential.RequiresPin)
        {
            return await IssueCookie(context, member);
        }

        if (IsLockedOut(request.MemberId, now, out var retryAfter))
        {
            // Read inside the request, not into a static: the message is looked up under this
            // request's UI culture (see Resources/HomeRequestLocalization.cs), so the same running
            // process answers the tablet in Norwegian and the developer's browser in English.
            var minutes = Math.Round(retryAfter.TotalMinutes, MidpointRounding.AwayFromZero);
            return Results.Json(
                new { message = LocalizedMessage.With(IdentityMessages.SignIn_TooManyAttempts, minutes) },
                statusCode: StatusCodes.Status429TooManyRequests);
        }

        // An unknown member and a wrong PIN answer identically. Distinguishing them would let
        // anyone enumerate the household from outside it. A parent who submits no PIN at all lands
        // here too, and counts: "I did not type anything" is not a weaker guess than a wrong guess.
        if (credential is null || member is null || !hasher.Verify(new Pin(request.Pin), credential.PinHash))
        {
            RecordFailure(request.MemberId, now);
            return Results.Json(
                new { message = IdentityMessages.SignIn_PinDidNotMatch },
                statusCode: StatusCodes.Status401Unauthorized);
        }

        _attempts.TryRemove(request.MemberId, out _);

        return await IssueCookie(context, member);
    }

    /// <summary>
    /// Answers who the cookie names.
    /// </summary>
    /// <param name="session">Who is calling — the cookie's answer, never a payload's.</param>
    /// <param name="readModels">Reads the member that cookie names.</param>
    /// <returns>The member, nobody, or a refusal to guess.</returns>
    /// <remarks>
    /// Internal rather than private so the specs can drive it directly, for the same reason
    /// <see cref="SignIn"/> is. The rule worth pinning here is a status code, and the only other way
    /// to observe it is a running event store caught halfway through a reconnect.
    /// <para>
    /// <b>Three answers, not two, and the third one is why this method is worth reading.</b>
    /// <c>200</c> with a member and <c>200</c> with a null body are both things this endpoint can
    /// state from the cookie and the read model together. <c>503</c> is the third:
    /// <i>somebody is signed in and I cannot tell you who, right now.</i> The caller cannot invent
    /// that state — the note beside <c>readCurrentMemberOutcome</c> in <c>identityApi.ts</c> is its
    /// other half — and it must exist, because "nobody is signed in" and "I cannot tell" are
    /// opposite instructions to a wall tablet. The first says draw the member picker. The second
    /// must never say that.
    /// </para>
    /// <para>
    /// <b>What breaks if somebody collapses it back to two.</b> Letting the exception escape answers
    /// <c>500</c>; a browser that reads every non-2xx as "nobody" then drops a signed-in parent onto
    /// the member picker, which in this exact window also reads <i>nobody lives here yet</i>,
    /// because the members query is down beside it. That sentence is this project's documented
    /// signature for having connected to another project's database — so the failure hands both the
    /// household and the next person debugging it a diagnosis that is false. An event store
    /// reconnecting is normal operation on a home LAN, not an error condition.
    /// </para>
    /// <para>
    /// <b>Only <see cref="RpcException"/> is caught, and the narrowness is the decision.</b> That is
    /// the transport saying it could not carry the question, measured here as
    /// <c>Status(StatusCode="Cancelled", Detail="gRPC call disposed.")</c> thrown out of
    /// <c>GetInstanceById</c> while the connection was being re-established. Catching anything wider
    /// would turn a real defect — a read model that cannot be deserialized, say — into a permanent
    /// and very polite "the house is unreachable", and the household would sit waiting for a
    /// reconnection that already happened.
    /// </para>
    /// <para>
    /// <b>The cookie is deliberately not used as the answer</b>, although it carries the member's
    /// id, name and role and could produce one without asking Chronicle at all. A cookie is a copy:
    /// it names a member who may since have left the household, been renamed or had their role
    /// changed, and it carries no avatar, so the member built from it would be both stale and
    /// incomplete. Declining to answer is honest about a question that cannot currently be checked;
    /// answering from a copy is how a removed member stays signed in.
    /// </para>
    /// </remarks>
    internal static async Task<IResult> Me(IMemberSession session, IReadModels readModels)
    {
        if (!session.IsSignedIn)
        {
            // Read straight off the cookie, so it is still the truth while Chronicle is away.
            return Results.Json(null as CurrentMember, statusCode: StatusCodes.Status200OK);
        }

        Member? member;
        try
        {
            member = await readModels.GetInstanceById<Member>(session.MemberId.Value.ToString());
        }
        catch (RpcException)
        {
            return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
        }

        // The cookie outlives the member it names if that member is removed from the household.
        return member is null
            ? Results.Json(null as CurrentMember, statusCode: StatusCodes.Status200OK)
            : Results.Ok(ToCurrentMember(member));
    }

    static async Task<IResult> IssueCookie(HttpContext context, Member member)
    {
        var identity = new ClaimsIdentity(
            [
                new Claim(MemberClaims.MemberId, member.Id.Value.ToString()),
                new Claim(ClaimTypes.NameIdentifier, member.Id.Value.ToString()),
                new Claim(ClaimTypes.Name, member.Name.Value),
                new Claim(ClaimTypes.Role, member.Role.ToString()),
            ],
            CookieAuthenticationDefaults.AuthenticationScheme);

        await context.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            new AuthenticationProperties { IsPersistent = true });

        return Results.Ok(ToCurrentMember(member));
    }

    static async Task<IResult> SignOutMember(HttpContext context)
    {
        await context.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Results.NoContent();
    }

    static CurrentMember ToCurrentMember(Member member) =>
        new(member.Id.Value, member.Name.Value, member.Avatar.Value, member.Role);

    static bool IsLockedOut(Guid memberId, DateTimeOffset now, out TimeSpan retryAfter)
    {
        retryAfter = TimeSpan.Zero;
        if (!_attempts.TryGetValue(memberId, out var attempts) || attempts.Count < MaxAttempts)
        {
            return false;
        }

        var unlocksAt = attempts.LastAttempt + LockoutDuration;
        if (now >= unlocksAt)
        {
            _attempts.TryRemove(memberId, out _);
            return false;
        }

        retryAfter = unlocksAt - now;
        return true;
    }

    static void RecordFailure(Guid memberId, DateTimeOffset now) =>
        _attempts.AddOrUpdate(
            memberId,
            static (_, attemptedAt) => new FailedAttempts(1, attemptedAt),
            static (_, existing, attemptedAt) => new FailedAttempts(existing.Count + 1, attemptedAt),
            now);

    sealed record FailedAttempts(int Count, DateTimeOffset LastAttempt);
}
