using System.Globalization;
using Cratis.Arc;
using Cratis.Arc.MongoDB;
using Cratis.Chronicle;
using Cratis.Chronicle.AspNetCore;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Varde.Calendar.Ics;
using Varde.Development;
using Varde.Health;
using Varde.Household.Bootstrap;
using Varde.Household.Members;
using Varde.Identity;
using Varde.Notifications.Delivery;
using Varde.Rewards;
using Varde.Serialization;

// The backend speaks invariant culture end to end; anything user-facing is localized at the edge.
CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
CultureInfo.DefaultThreadCurrentUICulture = CultureInfo.InvariantCulture;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
CultureInfo.CurrentUICulture = CultureInfo.InvariantCulture;

var builder = WebApplication.CreateBuilder(args);

// Routes are generated from the slice namespace, with the leading "Varde." segment dropped and the
// command name left out — so Varde.Chores.Complete.Complete serves POST /api/chores/complete rather
// than /api/chores/complete/complete.
// Both option sets get WithFlagsEnums() — Arc for command bodies and query results, Chronicle for
// event payloads — because Cratis keeps a separate JsonSerializerOptions for each and neither
// inherits from the other. Without it a [Flags] enum carrying a combination nobody declared, which
// is most of them, writes fine and then throws on the way back out. Serialization/FlagsEnums.cs has
// the whole story; the third copy, the process-wide one the specs run through, is installed from a
// module initializer there.
builder.AddCratis(
    configureArcOptions: options =>
    {
        options.GeneratedApis.RoutePrefix = "api";
        options.GeneratedApis.IncludeCommandNameInRoute = false;
        options.GeneratedApis.SegmentsToSkipForRoute = 1;
        options.JsonSerializerOptions.WithFlagsEnums();
    },
    configureArcBuilder: arc => arc.WithMongoDB(
        configureMongoDB: mongo => mongo.WithCamelCaseNamingPolicy(pluralizeReadModels: true)),
    configureChronicleOptions: options =>
    {
        options.EventStore = "Varde";
        options.JsonSerializerOptions.WithFlagsEnums();
    },
    configureChronicleBuilder: chronicle => chronicle.WithCamelCaseNamingPolicy());

builder.Services.Configure<ChronicleOptions>(options => options.ProgramIdentifier = "Varde");

// Varde runs on the household LAN with no identity provider in front of it, so the app owns
// authentication itself: a member taps their avatar and types a PIN, and that exchange mints the
// cookie every later request is authorized from. Household-scale means one cookie scheme is enough
// — there is no second audience to federate with.
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = HouseholdCookie.Name;
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;

        // The wall tablet in the kitchen is signed in permanently; a phone should not have to
        // re-authenticate every day either. Sliding expiration keeps an active member signed in.
        options.ExpireTimeSpan = TimeSpan.FromDays(30);
        options.SlidingExpiration = true;

        // There is no login *page* to redirect to — the SPA renders the member picker itself, so an
        // unauthenticated API call must answer 401 rather than 302 to an HTML document.
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
        options.Events.OnValidatePrincipal = IdentityEndpoints.ValidatePrincipal;
    });

// Where the key ring that encrypts the cookie above is kept, so that a container recreate cannot
// take it with it.
//
// Unconfigured, ASP.NET writes the ring to $HOME/.aspnet/DataProtection-Keys and logs a warning that
// the keys are not persisted. That directory is in the container's writable layer, so every deploy
// and every restart mints a fresh ring and invalidates every cookie in the house at once — and the
// wall tablet, deliberately kept signed in for 30 days by the options above, drops back to the
// member picker. To the household it reads as "it logged us out again", on the evening somebody
// deployed. deploy/docker-compose.yml already gives the Chronicle kernel a volume for exactly this
// failure; the app is the half of the lesson that was never applied.
//
// Both arguments are stated rather than inferred, and both are load-bearing:
//
//   The application name is the discriminator every protected payload's purpose chain is derived
//   from. Left implicit it is the entry assembly's name, so renaming or repackaging the assembly
//   signs the whole household out while the key ring on disk is perfectly intact.
//
//   The path is absolute rather than $HOME-relative, because $HOME is a property of the base image
//   and of whether a USER line exists. Source/Varde/Dockerfile sets no USER today, so $HOME is
//   /root; adding one tomorrow would move the ring with no other visible change and no error.
//   Household:DataProtectionKeysPath overrides it for a host that keeps its state somewhere else.
//   The volume is mounted on exactly this path in deploy/docker-compose.yml — the two move together.
//
// Development stays on the ephemeral default on purpose. There is no volume to mount there, the
// alternative is a key directory written into somebody's checkout, and a rebuild signing the
// developer out of a seeded family whose PIN is 1234 costs one tap.
//
// THE DIRECTORY IS PROVED WRITABLE BEFORE THE REPOSITORY IS WIRED UP, and that guard is the whole
// difference between two very different bad evenings. Handing PersistKeysToFileSystem a path the
// process cannot write does not fail at startup — DataProtectionHostedService catches the load
// failure and lets the host come up — so the container reports healthy, /health/ready answers 204,
// the shell renders, and then every attempt to mint or read a cookie throws. Measured: with the
// directory unwritable the app started, answered 204 on /health/live and 200 on /api/identity/me,
// and logged `An error occurred while reading the key ring` once. Nobody in the house can sign in,
// and the only evidence is one line that scrolled past during boot.
//
// So a mis-mounted volume degrades to exactly today's behaviour — an ephemeral ring, everyone
// signed out by the next restart — instead of locking the household out of its own app. That is the
// same trade Bootstrap and HouseholdClock make: a home server that is up and wrong is recoverable
// by somebody reading a log, and one that is up and unusable is not.
if (!builder.Environment.IsDevelopment())
{
    var keyRingPath = builder.Configuration["Household:DataProtectionKeysPath"] is { Length: > 0 } configured
        ? configured
        : "/var/lib/varde/data-protection-keys";

    var dataProtection = builder.Services.AddDataProtection().SetApplicationName("Varde");

    try
    {
        // Creating the directory is not enough on its own: an existing read-only bind mount creates
        // nothing and throws nothing, and the first failure would then be the first key rollover.
        // A file written and removed is the cheapest question that has the right answer.
        var keyRing = Directory.CreateDirectory(keyRingPath);
        var writeProbe = Path.Combine(keyRing.FullName, ".write-probe");
        await File.WriteAllTextAsync(writeProbe, string.Empty);
        File.Delete(writeProbe);

        dataProtection.PersistKeysToFileSystem(keyRing);
    }
    catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
    {
        // Standard error rather than ILogger, because nothing has been built yet — there is no
        // logging pipeline to write to at this point in the composition root, and the alternative
        // is deferring the message past builder.Build() and splitting one decision across the file.
        // Docker collects stderr into `docker compose logs home` either way, which is where
        // deploy/README.md sends the operator first.
        await Console.Error.WriteLineAsync(
            $"Varde: cannot persist the Data Protection key ring to '{keyRingPath}' ({exception.Message}). " +
            "Falling back to an ephemeral key ring - the household is signed out on every restart. " +
            "Check the volume mounted there in deploy/docker-compose.yml, or set " +
            "Household__DataProtectionKeysPath to a writable path.");
    }
}

// Secure by default: a command or query that forgets its [Roles]/[AllowAnonymous] attribute is
// denied rather than silently public. Development keeps the fallback off so the API is explorable.
if (!builder.Environment.IsDevelopment())
{
    builder.Services.AddAuthorizationBuilder()
        .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
}

builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<IHouseholdClock, HouseholdClock>();
builder.Services.AddSingleton<IPinHasher, PinHasher>();
builder.Services.AddScoped<IMemberSession, MemberSession>();
builder.Services.AddScoped<IHouseholdRoster, HouseholdRoster>();
builder.Services.AddScoped<IHouseholdAdministration, HouseholdAdministration>();
builder.Services.AddScoped<IMemberRewardAccount, MemberRewardAccount>();

// Notifications are pull only — D15. Nothing is delivered to a device; a notice lands in the
// household's inbox and waits until somebody comes and looks. The log channel stays as a
// diagnostic, because it makes the audience, preference and quiet-hour rules observable on an
// install where nothing has been set up, and it cannot fail for reasons outside the house.
//
// There is deliberately no second channel here. A push transport was refused rather than deferred:
// see Planning/Decisions/DECIDED-D15-notifications-are-pull-only.md. Do not add one back without
// overturning that decision — a delivery seam sitting empty is an invitation, which is exactly why
// the Web Push stub was deleted rather than left registered and inert.
builder.Services.AddSingleton<INotificationChannel, LogNotificationChannel>();
builder.Services.AddScoped<INotificationDispatcher, NotificationDispatcher>();

// The production way into a brand new household. Adding a member requires an administrator, and a
// fresh event store has none — so without this the first thing a real deployment does is boot into a
// house nobody can enter. Two configuration values create exactly one administrator, through the
// real Add command, and only while the member list is empty. No route and no anonymous surface are
// added; see Household/Bootstrap/HouseholdBootstrapping.cs and deploy/README.md.
builder.AddHouseholdBootstrapping();

// A brand new event store means a household with no members, which means nobody can sign in and
// nothing can be exercised. This fills an empty store with a plausible Norwegian family, driving
// every fact through the command pipeline so the seed cannot produce a state the domain would
// reject. Called unconditionally on purpose: the environment gate lives inside, so a composition
// root cannot forget it, and outside Development this registers nothing at all. See
// Development/README.md.
builder.AddDevelopmentSeeding();

var app = builder.Build();

// Varde is mounted below the household's existing AxSphere site in production. PathBase keeps
// that prefix out of the route table while preserving it for generated links and static files.
// The frontend image is built with the same prefix; both settings move together in deploy.
var pathBase = app.Configuration["Varde:PathBase"];
if (!string.IsNullOrWhiteSpace(pathBase))
{
    app.UsePathBase(pathBase);
}

// Two cultures, and they are not the same thing.
//
//   CurrentCulture   — how numbers and dates are parsed and formatted. Stays InvariantCulture on
//                      every request (pinned above, and pinned again here by a SupportedCultures
//                      list with exactly one entry). The backend speaks invariant end to end;
//                      letting a decimal separator follow the caller's browser is how a reward of
//                      12.50 becomes 1250 and nobody notices until pocket money is wrong.
//
//   CurrentUICulture — which .resx a message is read from. This one DOES follow the request, from
//                      the Accept-Language header the frontend sends on every call. It is what
//                      makes .WithMessage(_ => <Module>Messages.<Key>) answer in Norwegian for the
//                      family and English for the developer, from one running process.
//
// Placed before the endpoints so the UI culture is already set when a validator, or an identity
// endpoint, reaches for a message. See Resources/HomeRequestLocalization.cs.
app.UseRequestLocalization(HomeRequestLocalization.Create());

// Resolve the clock now rather than on the first query. It is a singleton whose constructor is the
// only place a misconfigured Household:TimeZone is detected, and it fails soft to UTC on purpose —
// so if it is built lazily the complaint arrives whenever somebody first opens a board, long after
// the operator stopped reading the log. Booting it here puts the error on screen during the deploy,
// which is the moment the runbook tells them to look.
_ = app.Services.GetRequiredService<IHouseholdClock>();

// The built frontend is served BEFORE routing, and that ordering is load-bearing rather than
// stylistic. Outside Development the fallback authorization policy demands an authenticated user of
// any endpoint that did not opt out — and of any request that matched no endpoint at all. With these
// two below UseRouting, a signed-out browser asking for `/`, `/favicon.png` or the JavaScript bundle
// was answered `401` with an empty body, so a production Varde served a blank page and there was no
// way to sign in. Health said 204 and the containers said Up throughout.
//
// It survived every gate because the fallback policy is installed only outside Development, and
// every live run this project had ever done was Development. Serving static files above the
// authorization middleware costs nothing: index.html is a shell carrying no household data, and
// every command and query behind it keeps its own [Roles].
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

app.UseWebSockets();

// Before UseCratis, so the probes are plain routes that never touch the command or query pipeline —
// whatever is supervising this process must be able to ask whether it is alive without the answer
// depending on the machinery it is asking about.
app.MapHealthEndpoints();

app.MapIdentityEndpoints();

// The read-only iCalendar feeds — /api/calendar/feed/household.ics and .../member/{id}.ics. Written
// with the Calendar module and left unmapped because Program.cs was outside that scope, so until now
// the whole export path was code nobody could reach. It is the only sanctioned way a phone in this
// house rings about anything: the household types an appointment once on the tablet, every
// subscribed phone shows it, and the reminder comes from a calendar the family chose rather than
// from a push this app refuses to send (D15).
//
// BOTH ROUTES ARE [AllowAnonymous], AND THAT IS NOT AN OVERSIGHT. A calendar subscription is a
// background fetcher with no session and no way to be given one, so it cannot carry the household
// cookie; the guard is a shared secret in the query string, checked by IcsEndpoints.IsAuthorised
// against Household:CalendarFeedKey. Off by default is what makes mounting them safe: with no key
// configured — which is every Development boot and any deployment that has not set one — the check
// fails before a single read model is touched and both routes answer 404. A wrong key gets the same
// 404, so the response does not distinguish "no feed here" from "wrong secret".
//
// Placed beside the identity endpoints rather than behind UseCratis for the same reason they are:
// this must return text/calendar, not JSON inside Arc's envelope. See Calendar/Ics/IcsEndpoints.cs
// and Planning/design/CALENDAR.md §5.1.
app.MapCalendarFeedEndpoints();

app.UseCratis();

// Anonymous for the same reason the static files above are: this returns the SPA shell, and a
// household that cannot load the shell cannot reach the member picker, which is the only way anyone
// signs in. UseDefaultFiles rewrites `/` but not a deep route, so `/house/today` typed into a
// browser or restored from a tab arrives here and would otherwise meet the fallback policy.
// Authorization for everything the shell then asks for is enforced per command and per query.
app.MapFallbackToFile("/index.html").AllowAnonymous();

await app.RunAsync();
