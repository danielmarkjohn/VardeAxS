using System.Collections.Concurrent;
using System.Security.Claims;
using Home.Household.Members.Credentials;
using Home.Household.Members.Listing;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Claim = System.Security.Claims.Claim;

namespace Home.Identity;

/// <summary>
/// The request body for signing in.
/// </summary>
/// <param name="MemberId">The member tapped on the picker.</param>
/// <param name="Pin">The PIN typed on the keypad.</param>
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

    static async Task<IResult> SignIn(
        SignInRequest request,
        IReadModels readModels,
        IPinHasher hasher,
        TimeProvider timeProvider,
        HttpContext context)
    {
        var now = timeProvider.GetUtcNow();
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

        var memberId = new MemberId(request.MemberId);
        var credential = await readModels.GetInstanceById<MemberCredential>(memberId.Value.ToString());
        var member = await readModels.GetInstanceById<Member>(memberId.Value.ToString());

        // An unknown member and a wrong PIN answer identically. Distinguishing them would let
        // anyone enumerate the household from outside it.
        if (credential is null || member is null || !hasher.Verify(new Pin(request.Pin), credential.PinHash))
        {
            RecordFailure(request.MemberId, now);
            return Results.Json(
                new { message = IdentityMessages.SignIn_PinDidNotMatch },
                statusCode: StatusCodes.Status401Unauthorized);
        }

        _attempts.TryRemove(request.MemberId, out _);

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
