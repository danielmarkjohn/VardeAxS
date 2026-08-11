using Varde.Calendar.Events.Detail;
using Varde.Household.Members.Listing;

namespace Varde.Calendar.Ics;

/// <summary>
/// The read-only iCalendar feeds, as plain endpoints.
/// </summary>
/// <remarks>
/// Not Arc queries, and the reason is the wire rather than the domain. A generated query endpoint
/// answers JSON inside Arc's envelope; a calendar subscription is a <c>GET</c> that has to return
/// <c>text/calendar</c> and nothing else, to a client that will never send a cookie and cannot be
/// told to. Modelling it as a query would produce a URL Google and Apple both refuse.
/// <para>
/// <b>Subscribe-in is the high-value half.</b> Export means the household writes an appointment once,
/// on the tablet, and it appears on every phone in the family with no app installed and no account —
/// which is the single largest reduction in typing this module can offer, and typing is the documented
/// reason family calendars get abandoned. Import is deliberately not built; see
/// <c>Planning/design/CALENDAR.md</c> §5 for what blocks it.
/// </para>
/// <para>
/// <b>These endpoints are mapped.</b> <c>Program.cs</c> calls
/// <c>app.MapCalendarFeedEndpoints();</c> unconditionally, beside <c>app.MapIdentityEndpoints();</c>
/// and before <c>UseCratis</c>, for the wire reason above. Mounting them is safe because the feed is
/// off by default: with no <c>Household:CalendarFeedKey</c> configured the check fails before a read
/// model is touched and both routes answer 404.
/// </para>
/// <para>
/// ⚠️ This paragraph said <i>"these endpoints are not mapped yet"</i>, and was written when that was
/// true — <c>Program.cs</c> was outside the scope this module was built under. It stayed after the
/// line was added, because the commit that mounted them documented the decision in <c>Program.cs</c>
/// and never came back here. The consequence was not cosmetic: it is the premise
/// <see cref="IcsWriter.UidDomain"/> rested on for still being safe to change, and that is no longer
/// true — a subscriber now holds UIDs under it.
/// </para>
/// </remarks>
public static class IcsEndpoints
{
    /// <summary>
    /// The configuration key holding the shared secret a subscriber must present.
    /// </summary>
    /// <remarks>
    /// A subscription client cannot carry the household's authentication cookie — it is a background
    /// fetcher with no session and no way to be given one — so the feed cannot sit behind the
    /// ordinary role check. A shared secret in the URL is the mechanism every calendar provider
    /// actually uses for this, and it is honest about what it is: a bearer token in a query string,
    /// as strong as the secret and no stronger.
    /// <para>
    /// With no secret configured the feeds answer 404 rather than serving the household's calendar to
    /// the network. Off by default is the only safe default for a surface authentication cannot
    /// reach.
    /// </para>
    /// </remarks>
    public const string FeedKeyConfigurationKey = "Household:CalendarFeedKey";

    /// <summary>The query-string parameter carrying the secret.</summary>
    public const string FeedKeyParameter = "key";

    /// <summary>What the household's own feed is called in a subscriber's client.</summary>
    public const string HouseholdCalendarName = "Hjemme";

    /// <summary>
    /// Maps the calendar feed endpoints onto the application.
    /// </summary>
    /// <param name="app">The application to map onto.</param>
    /// <returns>The application, for chaining.</returns>
    public static WebApplication MapCalendarFeedEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/calendar/feed").ExcludeFromDescription();

        group.MapGet("/household.ics", Household).AllowAnonymous();
        group.MapGet("/member/{memberId:guid}.ics", ForMember).AllowAnonymous();

        return app;
    }

    static async Task<IResult> Household(
        HttpContext context,
        IConfiguration configuration,
        IReadModels readModels,
        TimeProvider timeProvider)
    {
        if (!IsAuthorised(context, configuration))
        {
            return Results.NotFound();
        }

        var events = await readModels.GetInstances<CalendarEventDetail>();
        return Feed(HouseholdCalendarName, events, timeProvider);
    }

    static async Task<IResult> ForMember(
        Guid memberId,
        HttpContext context,
        IConfiguration configuration,
        IReadModels readModels,
        TimeProvider timeProvider)
    {
        if (!IsAuthorised(context, configuration))
        {
            return Results.NotFound();
        }

        var member = await readModels.GetInstanceById<Member>(memberId.ToString());
        if (member is null)
        {
            return Results.NotFound();
        }

        var owner = new MemberId(memberId);

        // Household entries — the ones with no owner — are in every member's feed rather than in
        // nobody's. A parent subscribing to her own feed and not seeing the family trip would
        // reasonably conclude the feed was broken, and the same call is already made by every other
        // per-member surface in the app.
        var events = (await readModels.GetInstances<CalendarEventDetail>())
            .Where(calendarEvent => calendarEvent.Concerns(owner));

        return Feed(member.Name.Value, events, timeProvider);
    }

    static IResult Feed(string name, IEnumerable<CalendarEventDetail> events, TimeProvider timeProvider) =>
        Results.Text(
            IcsWriter.Write(name, events, timeProvider.GetUtcNow()),
            IcsWriter.ContentType);

    /// <summary>
    /// Whether the request carries the configured feed secret.
    /// </summary>
    /// <param name="context">The request.</param>
    /// <param name="configuration">Supplies the configured secret.</param>
    /// <returns>True when a secret is configured and the request matches it.</returns>
    /// <remarks>
    /// Compared ordinally and in full. There is no timing-safe comparison here and there does not
    /// need to be: the endpoint is on a household LAN, an attacker who can time it can already read
    /// the calendar off the tablet on the kitchen wall.
    /// </remarks>
    static bool IsAuthorised(HttpContext context, IConfiguration configuration)
    {
        var expected = configuration[FeedKeyConfigurationKey];
        return !string.IsNullOrWhiteSpace(expected) &&
               string.Equals(context.Request.Query[FeedKeyParameter], expected, StringComparison.Ordinal);
    }
}
