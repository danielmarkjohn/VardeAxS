using System.Collections.Concurrent;
using System.Security.Claims;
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

    static async Task<IResult> Me(IMemberSession session, IReadModels readModels)
    {
        if (!session.IsSignedIn)
        {
            return Results.Json(null as CurrentMember, statusCode: StatusCodes.Status200OK);
        }

        var member = await readModels.GetInstanceById<Member>(session.MemberId.Value.ToString());

        // The cookie outlives the member it names if that member is removed from the household.
        return member is null
            ? Results.Json(null as CurrentMember, statusCode: StatusCodes.Status200OK)
            : Results.Ok(ToCurrentMember(member));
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
