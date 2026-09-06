using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Household.Members.Rejoin;
using Varde.Household.Members.SetRole;
using Varde.Household.Members.StepBack;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.Claim;
using Varde.Rewards.PayOut;

namespace Varde.Notifications.Inbox;

/// <summary>
/// One thing that happened to a member, in the words it happened in.
/// </summary>
/// <remarks>
/// Everything here is copied off the event rather than looked up when the inbox is read, exactly the
/// way <c>CompletionEntry</c> copies a chore's terms. A notification is a message that was already
/// sent: re-pricing a chore or renaming a treat next month must not retroactively change what a
/// parent was told last Tuesday.
/// <para>
/// A notice carries no credential and no money. <see cref="Amount"/> is what the event said the
/// thing was worth — the same number already visible on the board and in the payout queue — and
/// nothing in this module can move a krone. The joining event that opens a member's stream carries a
/// PIN verifier; that field is read here and deliberately never copied.
/// </para>
/// <para>
/// <b><see cref="SettledAs"/> is carried so the sentence can be true.</b> A settlement is the one
/// notice addressed to the child it is about, and <c>RewardSettled</c> now says whether the parent
/// handed coins over or put the money somewhere it stays hers. Telling her she was paid when the
/// forty kroner went into the sparegris is the app inventing a fact about her money, which is the
/// whole reason the event is called <i>settled</i> and not <i>paid</i>.
/// </para>
/// <para>
/// ⚠️ <c>SettlementKind.None</c> means two different things here and a reader must keep them apart.
/// On any kind other than a settlement it is simply unset and never read. On a settlement it is the
/// honest state of every row recorded before the household could say how — <c>PayOutValidator</c>
/// refuses it on anything written today. Neither reading may render as coins, and neither may render
/// as an error: nobody asserted anything, so the sentence says only that a settlement was written
/// down.
/// </para>
/// </remarks>
/// <param name="Id">The notice's id — its place in the household's event log.</param>
/// <param name="Kind">What kind of fact it is.</param>
/// <param name="Title">What the chore or reward was called at the time, or nothing when the kind names no thing.</param>
/// <param name="Amount">What it was worth at the time, or nothing when the kind carries no amount.</param>
/// <param name="SettledAs">How the money moved, on a settlement. <c>None</c> on every other kind, and on a settlement recorded before the household could say.</param>
/// <param name="On">The day the fact belongs to, in the household's reckoning.</param>
public record Notice(
    NotificationId Id,
    NotificationKind Kind,
    NoticeTitle Title,
    RewardAmount Amount,
    SettlementKind SettledAs,
    DateOnly On);

/// <summary>
/// Everything one member's stream has produced that somebody may need to be told about.
/// </summary>
/// <remarks>
/// <b>Notifications are a projection, not a table.</b> Nothing in this module ever creates a
/// notification — every fact worth telling somebody about is already an event on somebody's stream,
/// and this read model is that log seen through one lens. The only genuinely new fact the module
/// introduces is whether a member has <i>read</i> something, which lives next door in
/// <see cref="MemberReadReceipts"/> because it is a fact about a different person than the notice is.
/// <para>
/// Keyed on the member the events are <i>about</i>, not on whoever is told. That is the awkward part
/// and it is unavoidable: <c>ChoreCompleted</c> lands on the child's stream while the audience is the
/// parents, so no projection keyed on the recipient can exist without a fan-out step that would have
/// to be re-run every time the household changes shape. Composing the recipient's view at read time
/// instead — see <c>MemberInbox</c> — means a member promoted to parent tomorrow can see everything
/// that happened yesterday, with nothing to backfill and nothing to get out of step.
/// </para>
/// <para>
/// A reducer rather than a model-bound projection, for three reasons that are each on their own
/// sufficient. Two of the four events carry no id of their own — a member can claim the same reward
/// twice and be settled twice — so a <c>[ChildrenFrom]</c> collection has nothing to tell two entries
/// apart and would collapse them into one, losing notices silently. Ordering needs the event's place
/// in the log, which lives on the <see cref="EventContext"/> rather than on any event. And four
/// heterogeneous event types have to fold into one uniform shape, which is a fold, not a field map.
/// The <c>[ChildrenFrom]</c>/<c>[AddFrom]</c> trap documented on <c>MemberCompletionLog</c> does not
/// apply here for the same reason: there are no attributes to get wrong.
/// </para>
/// </remarks>
/// <param name="Id">The member the notices are about. The same key every other per-member read model uses.</param>
/// <param name="Name">What that member is shown as.</param>
/// <param name="Avatar">That member's picture, so an inbox row can be recognised at a glance.</param>
/// <param name="Notices">Everything worth telling somebody about, oldest first.</param>
[ReadModel]
public record MemberNotificationLog(
    MemberId Id,
    DisplayName Name,
    Avatar Avatar,
    IEnumerable<Notice> Notices)
{
    /// <summary>
    /// Every notice on this log, tolerating a log that has never been written to.
    /// </summary>
    /// <returns>The notices, or nothing at all.</returns>
    /// <remarks>
    /// The collection is declared non-nullable and materializes as null anyway — the read model sink
    /// omits an empty collection rather than writing <c>[]</c>, so the declared type is a promise the
    /// deserializer does not keep. Every reader goes through here rather than remembering that.
    /// </remarks>
    public IEnumerable<Notice> All() => Notices ?? [];
}

/// <summary>
/// Folds a member's stream into the notices it produced.
/// </summary>
/// <remarks>
/// Every handler is a pure function of the event, the context and the log so far. It has to be: this
/// is replayed from the start of the log whenever the read model is rebuilt, and anything it reached
/// out to — a clock, a configuration value, another read model — would make the same history reduce
/// to a different answer on a different day.
/// </remarks>
public class MemberNotificationLogReducer : IReducerFor<MemberNotificationLog>
{
    /// <summary>
    /// Opens the log when a member joins, and records the joining itself as the first notice.
    /// </summary>
    /// <param name="event">The joining event.</param>
    /// <param name="current">The log so far, which for this event is always nothing.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The log with the member's name and picture on it.</returns>
    /// <remarks>
    /// The name and picture are carried on the log rather than on each notice. There is no rename
    /// command in this app, so a single copy cannot drift from the notices it labels; if renaming is
    /// ever added, this is the one line that has to move onto <see cref="Notice"/> to keep a
    /// notification saying what it said when it was sent.
    /// <para>
    /// The joining event also carries a PIN verifier. It is not copied, and must never be: this read
    /// model is composed into a query result and therefore into a TypeScript proxy the browser
    /// receives.
    /// </para>
    /// </remarks>
    public MemberNotificationLog Joined(
        MemberJoinedHousehold @event,
        MemberNotificationLog? current,
        EventContext context) =>
        (current ?? Opened(context)) with
        {
            Name = @event.Name,
            Avatar = @event.Avatar,
            Notices =
            [
                .. current?.All() ?? [],
                new Notice(
                    NotificationId.For(context),
                    NotificationKind.MemberJoined,
                    NoticeTitle.NotSet,
                    RewardAmount.Nothing,
                    SettlementKind.None,
                    DayOf(context)),
            ],
        };

    /// <summary>Records that the member stepped back from the active household surfaces.</summary>
    /// <param name="event">The step-back fact.</param>
    /// <param name="current">The log so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The log with the lifecycle notice on it.</returns>
    public MemberNotificationLog SteppedBack(
        MemberSteppedBack @event,
        MemberNotificationLog? current,
        EventContext context) =>
        Told(
            current,
            context,
            new Notice(
                NotificationId.For(context),
                NotificationKind.MemberSteppedBack,
                NoticeTitle.NotSet,
                RewardAmount.Nothing,
                SettlementKind.None,
                DayOf(context)));

    /// <summary>Records that the member returned to the active household surfaces.</summary>
    /// <param name="event">The return fact.</param>
    /// <param name="current">The log so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The log with the lifecycle notice on it.</returns>
    public MemberNotificationLog Rejoined(
        MemberRejoinedHousehold @event,
        MemberNotificationLog? current,
        EventContext context) =>
        Told(
            current,
            context,
            new Notice(
                NotificationId.For(context),
                NotificationKind.MemberRejoined,
                NoticeTitle.NotSet,
                RewardAmount.Nothing,
                SettlementKind.None,
                DayOf(context)));

    /// <summary>Records that the member's authority changed.</summary>
    /// <param name="event">The role-change fact.</param>
    /// <param name="current">The log so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The log with the new role named in its language-neutral enum form.</returns>
    /// <remarks>
    /// The frontend maps the enum name to localized words. Keeping it as the title avoids adding a
    /// second role field to every notice kind while still saying what changed rather than merely
    /// announcing that something did.
    /// </remarks>
    public MemberNotificationLog RoleChanged(
        MemberRoleChanged @event,
        MemberNotificationLog? current,
        EventContext context) =>
        Told(
            current,
            context,
            new Notice(
                NotificationId.For(context),
                NotificationKind.MemberRoleChanged,
                new NoticeTitle(@event.Role.ToString()),
                RewardAmount.Nothing,
                SettlementKind.None,
                DayOf(context)));

    /// <summary>
    /// Records that a chore was done.
    /// </summary>
    /// <param name="event">The completion event.</param>
    /// <param name="current">The log so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The log with the completion on it.</returns>
    /// <remarks>
    /// The day comes off the event rather than off the context. <c>CompletedOn</c> is the household's
    /// own reckoning of the day, decided by <c>IHouseholdClock</c> when the chore was tapped — a
    /// chore finished at 23:30 in Oslo belongs to that evening, and the digest has to group it there.
    /// </remarks>
    public MemberNotificationLog Completed(
        ChoreCompleted @event,
        MemberNotificationLog? current,
        EventContext context) =>
        Told(
            current,
            context,
            new Notice(
                NotificationId.For(context),
                NotificationKind.ChoreCompleted,
                new NoticeTitle(@event.Title.Value),
                @event.RewardAwarded,
                SettlementKind.None,
                @event.CompletedOn));

    /// <summary>
    /// Records that a member spent what they had earned.
    /// </summary>
    /// <param name="event">The claim event.</param>
    /// <param name="current">The log so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The log with the claim on it.</returns>
    /// <remarks>
    /// This is the notice the whole module exists for. A claim is a request, not a settlement — the
    /// film evening happens because a parent makes it happen — so a claim that nobody is told about
    /// is a promise to a child that breaks quietly, which the research is blunt about being worse for
    /// trust than never having promised.
    /// </remarks>
    public MemberNotificationLog Claimed(
        RewardClaimed @event,
        MemberNotificationLog? current,
        EventContext context) =>
        Told(
            current,
            context,
            new Notice(
                NotificationId.For(context),
                NotificationKind.RewardClaimed,
                new NoticeTitle(@event.Title.Value),
                @event.Price,
                SettlementKind.None,
                DayOf(context)));

    /// <summary>
    /// Records that a parent settled up, and how they say they did it.
    /// </summary>
    /// <param name="event">The settlement event.</param>
    /// <param name="current">The log so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The log with the settlement on it.</returns>
    /// <remarks>
    /// The one kind addressed to the member it is about. Which parent settled is on the event and
    /// deliberately not copied here — the fact that closes the loop for a child is that the debt was
    /// discharged, and naming who paid invites a comparison between two parents that helps nobody.
    /// <para>
    /// <c>Kind</c> <i>is</i> copied, and it is the only field on this event that changes what the
    /// child is told. Coins in her hand and money put away are two different answers to the one
    /// question she will ask tomorrow — where are my forty kroner — and a notice that flattens them
    /// into "you were paid" is wrong half the time, to the reader least able to check it.
    /// </para>
    /// </remarks>
    public MemberNotificationLog Settled(
        RewardSettled @event,
        MemberNotificationLog? current,
        EventContext context) =>
        Told(
            current,
            context,
            new Notice(
                NotificationId.For(context),
                NotificationKind.RewardSettled,
                NoticeTitle.NotSet,
                @event.Amount,
                @event.Kind,
                DayOf(context)));

    /// <summary>
    /// The day an event belongs to, for events that do not state one themselves.
    /// </summary>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The local date the event occurred on.</returns>
    /// <remarks>
    /// The process's local date, not <c>IHouseholdClock</c>'s. The clock answers "what is today",
    /// which is a different question from "which day was this instant", and a reducer must not reach
    /// for configuration anyway — replaying the same history under a changed setting would produce a
    /// different past. The host runs in the household's time zone, and the worst case if it does not
    /// is a notice near midnight grouping under the adjacent day in the digest. That is a display
    /// concern; no money and no chore schedule is decided here.
    /// </remarks>
    static DateOnly DayOf(EventContext context) => DateOnly.FromDateTime(context.Occurred.LocalDateTime);

    static MemberNotificationLog Opened(EventContext context) =>
        new(new MemberId(Guid.Parse(context.EventSourceId.Value)), DisplayName.NotSet, Avatar.NotSet, []);

    static MemberNotificationLog Told(MemberNotificationLog? current, EventContext context, Notice notice) =>
        (current ?? Opened(context)) with { Notices = [.. current?.All() ?? [], notice] };
}
