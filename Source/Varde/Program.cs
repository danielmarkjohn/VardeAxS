using System.Globalization;
using Cratis.Arc;
using Cratis.Arc.MongoDB;
using Cratis.Chronicle;
using Cratis.Chronicle.AspNetCore;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Varde.Development;
using Varde.Health;
using Varde.Household.Bootstrap;
using Varde.Identity;
using Varde.Notifications.Delivery;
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
    });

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
app.UseCratis();

// Anonymous for the same reason the static files above are: this returns the SPA shell, and a
// household that cannot load the shell cannot reach the member picker, which is the only way anyone
// signs in. UseDefaultFiles rewrites `/` but not a deep route, so `/house/today` typed into a
// browser or restored from a tab arrives here and would otherwise meet the fallback policy.
// Authorization for everything the shell then asks for is enforced per command and per query.
app.MapFallbackToFile("/index.html").AllowAnonymous();

await app.RunAsync();
