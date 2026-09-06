#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.Inbox;
using Varde.Notifications.Preferences;
using Varde.Notifications.Preferences.QuietHours;

namespace Varde.Notifications.given;

/// <summary>
/// The read models a composed notification query reads, stood up by hand.
/// </summary>
/// <remarks>
/// The inbox and the digest are composed at the query edge from four different read models, and
/// every one of them is keyed on a different thing. Driving all four through projections to specify
/// one ordering rule would specify the projections instead — so the composition is fed directly, and
/// the projections are specified next door where they belong.
/// <para>
/// Anything not handed over answers as it does in production for a household that has not got there
/// yet: no members, no notices, no receipts, no stated preferences, and the default quiet hours.
/// </para>
/// </remarks>
public class HouseholdReadModels
{
    /// <summary>
    /// Initializes a new instance of the <see cref="HouseholdReadModels"/> class.
    /// </summary>
    public HouseholdReadModels()
    {
        Reading.GetInstances<Member>().Returns(Task.FromResult<IEnumerable<Member>>([]));
        Reading.GetInstances<MemberNotificationLog>()
            .Returns(Task.FromResult<IEnumerable<MemberNotificationLog>>([]));
        Reading.GetInstances<TaskAssignmentLog>()
            .Returns(Task.FromResult<IEnumerable<TaskAssignmentLog>>([]));
    }

    /// <summary>Gets the read models, as production code sees them.</summary>
    public IReadModels Reading { get; } = Substitute.For<IReadModels>();

    /// <summary>
    /// Puts members in the household.
    /// </summary>
    /// <param name="members">The members.</param>
    /// <returns>This, for chaining.</returns>
    public HouseholdReadModels WithMembers(params Member[] members)
    {
        Reading.GetInstances<Member>().Returns(Task.FromResult<IEnumerable<Member>>(members));
        return this;
    }

    /// <summary>
    /// Puts notification logs in the household.
    /// </summary>
    /// <param name="logs">The logs, one per member anything has happened to.</param>
    /// <returns>This, for chaining.</returns>
    public HouseholdReadModels WithNotices(params MemberNotificationLog[] logs)
    {
        Reading.GetInstances<MemberNotificationLog>()
            .Returns(Task.FromResult<IEnumerable<MemberNotificationLog>>(logs));
        return this;
    }

    /// <summary>Puts task-assignment logs in the household.</summary>
    /// <param name="logs">The task logs whose named assignments may reach an inbox.</param>
    /// <returns>This, for chaining.</returns>
    public HouseholdReadModels WithTaskAssignments(params TaskAssignmentLog[] logs)
    {
        Reading.GetInstances<TaskAssignmentLog>()
            .Returns(Task.FromResult<IEnumerable<TaskAssignmentLog>>(logs));
        return this;
    }

    /// <summary>
    /// Gives one member some read receipts.
    /// </summary>
    /// <param name="receipts">What that member has already taken in.</param>
    /// <returns>This, for chaining.</returns>
    public HouseholdReadModels WithReceipts(MemberReadReceipts receipts)
    {
        Reading.GetInstanceById<MemberReadReceipts>(receipts.Id.Value.ToString())
            .Returns(Task.FromResult(receipts));
        return this;
    }

    /// <summary>
    /// Gives one member some stated preferences.
    /// </summary>
    /// <param name="preferences">What that member has chosen to hear about.</param>
    /// <returns>This, for chaining.</returns>
    public HouseholdReadModels WithPreferences(MemberNotificationPreferences preferences)
    {
        Reading.GetInstanceById<MemberNotificationPreferences>(preferences.Id.Value.ToString())
            .Returns(Task.FromResult(preferences));
        return this;
    }

    /// <summary>
    /// Sets the household's quiet hours.
    /// </summary>
    /// <param name="from">The hour quiet starts.</param>
    /// <param name="until">The hour quiet ends.</param>
    /// <returns>This, for chaining.</returns>
    public HouseholdReadModels WithQuietHours(int from, int until)
    {
        Reading.GetInstanceById<HouseholdQuietHours>(HouseholdQuietHours.Stream.Value)
            .Returns(Task.FromResult(new HouseholdQuietHours(HouseholdQuietHours.Stream.Value, from, until)));
        return this;
    }
}

/// <summary>
/// A clock stopped at a fixed instant, reckoned in UTC.
/// </summary>
/// <param name="now">The instant every call returns.</param>
/// <remarks>
/// The local zone is pinned to UTC so a spec that says 23:00 means 23:00 wherever it runs. Quiet
/// hours are the one rule in this module that depends on the time of day, and a spec for it that
/// passes in Oslo and fails in CI would be worse than no spec.
/// </remarks>
public class FakeTimeProvider(DateTimeOffset now) : TimeProvider
{
    /// <inheritdoc/>
    public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;

    /// <inheritdoc/>
    public override DateTimeOffset GetUtcNow() => now;

    /// <summary>
    /// A clock stopped at a given hour of a day nothing else depends on.
    /// </summary>
    /// <param name="hour">The hour of the day, from 0 to 23.</param>
    /// <returns>The stopped clock.</returns>
    public static FakeTimeProvider At(int hour) =>
        new(new DateTimeOffset(2026, 3, 14, hour, 0, 0, TimeSpan.Zero));
}
#endif
