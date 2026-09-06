using Varde.Household.Members.Listing;
using Varde.Identity;
using Varde.Notifications.Preferences;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox;

/// <summary>
/// One line in somebody's inbox.
/// </summary>
/// <remarks>
/// A shape-only read model, composed at the query edge. Nothing here is stored, because "in my
/// inbox" is not a durable fact about anything — it is true only of a particular notice, a particular
/// reader, and what that reader has already dealt with.
/// <para>
/// It carries no credential and no balance. Everything on it was copied onto the notice when the
/// thing happened, so a line reads the same next year as it did the evening it appeared.
/// </para>
/// </remarks>
/// <param name="Id">The notice.</param>
/// <param name="Kind">What kind of fact it is.</param>
/// <param name="About">The member the fact is about.</param>
/// <param name="AboutName">What that member is shown as.</param>
/// <param name="AboutAvatar">That member's picture.</param>
/// <param name="Title">What the chore or reward was called at the time.</param>
/// <param name="Amount">What it was worth at the time.</param>
/// <param name="SettledAs">How the money moved, on a settlement. <c>None</c> on every other kind, and on a settlement recorded before the household could say.</param>
/// <param name="On">The day the fact belongs to.</param>
[ReadModel]
public record InboxEntry(
    NotificationId Id,
    NotificationKind Kind,
    MemberId About,
    DisplayName AboutName,
    Avatar AboutAvatar,
    NoticeTitle Title,
    RewardAmount Amount,
    SettlementKind SettledAs,
    DateOnly On);

/// <summary>
/// Everything one member has been told and not yet dealt with.
/// </summary>
/// <remarks>
/// The composition the module is named for: everything that concerns me, minus what I have marked
/// read, newest first. Every part of it is derived — the notices from the household's own event log,
/// the audience from <see cref="Notified"/>, the filtering from the reader's preferences and
/// receipts. Nothing was created to make this list exist.
/// <para>
/// Composed per reader rather than stored per reader, because the alternative is fan-out: writing a
/// copy of every notice into every recipient's table at the moment it happens. Fan-out is what makes
/// a notification system need backfilling — a member promoted to parent would have no history, a
/// preference changed today would leave yesterday's rows behind, and a bug in the fan-out would be
/// unfixable without rewriting what people had already been told. Reading it fresh costs a handful of
/// document reads at household scale and has none of that.
/// </para>
/// <para>
/// Read notices leave the inbox entirely rather than lingering greyed out. There is no un-read
/// command and no archive: an inbox in this app is a list of things still to deal with, and the
/// history behind it is the event log, which never forgets anything.
/// </para>
/// </remarks>
/// <param name="MemberId">The member whose inbox it is.</param>
/// <param name="UnreadCount">How many notices are waiting. What a nav badge renders.</param>
/// <param name="Unread">The notices themselves, newest first.</param>
[ReadModel]
public record MemberInbox(MemberId MemberId, int UnreadCount, IEnumerable<InboxEntry> Unread)
{
    /// <summary>
    /// One member's inbox.
    /// </summary>
    /// <param name="memberId">The member whose inbox to build.</param>
    /// <param name="readModels">Reads the household's notification logs, the member list, and this member's preferences and receipts.</param>
    /// <returns>What that member has been told and not yet dealt with.</returns>
    /// <remarks>
    /// Own inbox, or a parent reading a child's. <paramref name="memberId"/> names <i>whose</i> inbox
    /// is wanted and never who may have it — the same split every command in this module makes, and
    /// the same disjunction <c>MarkReadValidator</c> states: the signed-in member, or a parent. A
    /// sibling is refused. The role gate only keeps the route off the public internet;
    /// <see cref="Notified.Reaches"/> then decides what the reader it admits can see.
    /// <para>
    /// ⚠️ <b>This paragraph asserted that rule for as long as the query has existed, and the rule was
    /// not there.</b> The signature took no <c>IMemberSession</c> at all: the reader was looked
    /// up from <paramref name="memberId"/>, which is the caller's own input, so any signed-in member
    /// could read any other's inbox by asking for it — including one child reading another's, which
    /// is the exact threat the PIN exists for and the one that actually occurs in a family. The
    /// command half of this same slice was guarded and specified all along.
    /// </para>
    /// <para>
    /// The correction is left visible because the wrong version is the instructive part. It named the
    /// right threat, cited the right mechanism, and read as evidence that somebody had thought it
    /// through — which is precisely what stops the next reader checking. <b>A <c>remarks</c> block is
    /// a claim about the code, not a description of it</b>, and this one was worth less than the ten
    /// seconds it would have cost to look at the parameter list underneath it.
    /// </para>
    /// <para>
    /// <b>The rule now lives in <see cref="MemberInboxForMemberValidator"/> rather than in this body.</b>
    /// It was a session check here that threw, which Arc turns into HTTP <b>500</b> with an English
    /// constant — measured — because an exception out of a query body is all Arc offers from in there.
    /// A <c>QueryValidator</c> refuses <b>400</b>, <c>isValid: false</c>, localized per request,
    /// through the same channel a command rejection already travels. Same rule, same words, an answer
    /// the household can read. See that validator for what a refusal must never be mistaken for.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MemberInbox> ForMember(MemberId memberId, IReadModels readModels)
    {
        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household has a handful of members and a few
        // hundred notices, not millions.
        var members = (await readModels.GetInstances<Member>()).ToDictionary(member => member.Id);

        // A reader who is not in the member list has no role, and every audience rule is stated in
        // terms of a role. An empty inbox is the honest answer rather than a crash.
        if (!members.TryGetValue(memberId, out var reader) || !reader.IsHere)
        {
            return new MemberInbox(memberId, 0, []);
        }

        var preferences =
            await readModels.GetInstanceById<MemberNotificationPreferences>(memberId.Value.ToString())
            ?? Answers.Unspoken(memberId);

        var receipts =
            await readModels.GetInstanceById<MemberReadReceipts>(memberId.Value.ToString())
            ?? Receipts.NothingReadYet(memberId);

        var logs = await readModels.GetInstances<MemberNotificationLog>();
        var taskAssignments = await readModels.GetInstances<TaskAssignmentLog>();

        List<InboxEntry> candidates =
        [
            .. logs.SelectMany(log => log.All().Select(notice => new InboxEntry(
                notice.Id,
                notice.Kind,
                log.Id,
                log.Name,
                log.Avatar,
                notice.Title,
                notice.Amount,
                notice.SettledAs,
                notice.On))),
            .. taskAssignments.SelectMany(log => log.All()).Select(assignment =>
            {
                var owner = members.GetValueOrDefault(assignment.Owner);
                return new InboxEntry(
                    assignment.Id,
                    NotificationKind.TaskAssigned,
                    assignment.Owner,
                    owner?.Name ?? DisplayName.NotSet,
                    owner?.Avatar ?? Avatar.NotSet,
                    assignment.Title,
                    RewardAmount.Nothing,
                    SettlementKind.None,
                    assignment.On);
            })
        ];

        List<InboxEntry> unread =
        [
            .. candidates

                // Three separate questions, deliberately in this order: does the fact concern me at
                // all, do I want to hear about that kind, and have I already dealt with it.
                .Where(entry =>
                    Notified.Reaches(entry.Kind, entry.About, memberId, reader.Role) &&
                    preferences.WantsToHearAbout(entry.Kind, reader.Role) &&
                    !receipts.HasRead(entry.Id))

                // Newest first by the event's place in the household-wide log.
                .OrderByDescending(entry => entry.Id.Value)
        ];

        return new MemberInbox(memberId, unread.Count, unread);
    }
}

/// <summary>
/// The arguments <see cref="MemberInbox.ForMember"/> is called with over HTTP.
/// </summary>
/// <param name="MemberId">The member whose inbox was asked for.</param>
/// <remarks>
/// <b>The name is a convention, not a choice, and getting it wrong fails silently.</b> Arc looks for
/// <c>{ReadModel}{Query}Parameters</c> first and <c>{Query}Parameters</c> second, and binds whichever
/// it finds only if that type has a public property of matching name <i>and</i> type for every one of
/// the query's own arguments — injected dependencies excluded. When nothing matches, the validation
/// filter quietly falls back to validating each argument on its own, which runs the concept
/// validators and <b>not</b> the rule beside this type. So a rename of the query method, of the read
/// model, or of the one property here unwires the guard without breaking the build.
/// <para>
/// The prefixed form is deliberate: several read models in this tree publish a query called
/// <c>ForMember</c>, so the bare name is ambiguous across the assembly.
/// </para>
/// </remarks>
public record MemberInboxForMemberParameters(MemberId MemberId);

/// <summary>
/// Decides whether the caller may read the inbox they asked for.
/// </summary>
/// <remarks>
/// Own inbox, or a parent reading a child's — the same disjunction <c>MarkReadValidator</c> and
/// <c>MarkAllReadValidator</c> already state on the write side, so the read side asks the question the
/// write side asks, in the same words. A sibling is refused: both children hold
/// <see cref="MemberRole.Child"/>, so the role gate admits them equally and only the session tells
/// them apart.
/// <para>
/// <b>A refusal must stay distinguishable from an empty answer, and that is the whole reason this is
/// a refusal at all.</b> The queries it guards answer an unknown member with an empty inbox — "an
/// empty inbox is the honest answer rather than a crash" — so emptiness is a value they legitimately
/// return. Reusing it for a refusal would make "you may not see this" indistinguishable from "there
/// is nothing to see", and the generated client makes that worse rather than better: a query's
/// <c>defaultValue</c> stands in for a null result, so a refusal returned as <see langword="null"/>
/// reaches the browser as an object shaped exactly like a real one with nothing in it. Nothing that
/// renders an inbox can tell an inbox that is empty from an inbox it was refused.
/// </para>
/// <para>
/// <b>It carries no member id.</b> The id the caller asked for is the caller's own input and telling
/// them back what they already sent proves nothing; the id that matters is the signed-in one, which
/// belongs in the log beside the request rather than in a message that travels to the browser.
/// </para>
/// <para>
/// ⚠️ <b>This replaced a <c>NotificationsBelongToAnotherMember</c> thrown from the query body, and the
/// difference was measured rather than reasoned.</b> Signed in as a child asking for a parent's inbox,
/// the throwing form answered <b>HTTP 500</b>, <c>hasExceptions: true</c>, an English constant in
/// <c>exceptionMessages</c> and <b>a stack trace naming the method</b> — under a
/// <c>Content-Language: nb-NO</c> header, so the response advertised Norwegian and delivered English.
/// Arc routes every query exception through <c>QueryResult.FromException</c> and offers no way to
/// produce an authorization verdict from inside a query body. This form answers <b>400</b>,
/// <c>isValid: false</c>, no data, no stack trace, and the sentence in the language the request asked
/// for.
/// </para>
/// </remarks>
public class MemberInboxForMemberValidator : QueryValidator<MemberInboxForMemberParameters>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MemberInboxForMemberValidator"/> class.
    /// </summary>
    /// <param name="session">Who is asking. The only thing that decides whether they may have it.</param>
    // The whole parameter rather than its .Value, and the concept is never dereferenced in the
    // selector: a request that omits memberId leaves it null, and a selector reaching through it
    // throws out of the validator instead of producing the refusal the caller should have got.
    public MemberInboxForMemberValidator(IMemberSession session) =>
        RuleFor(parameters => parameters.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => NotificationsMessages.Inbox_MustBeOwnInbox);
}

/// <summary>
/// How many notices are waiting for one member.
/// </summary>
/// <remarks>
/// The badge on the nav, and nothing else. It exists as its own read model with its own route so the
/// one number that is on screen all the time does not drag a whole inbox across the wire on every
/// poll — and so a future frontend can watch it without ever fetching the list.
/// <para>
/// It is counted by composing the inbox and taking its length, not by a cheaper count of its own.
/// A badge saying four beside a list holding three is how a parent learns to trust neither, and at
/// household scale the composition is a handful of document reads.
/// </para>
/// </remarks>
/// <param name="MemberId">The member.</param>
/// <param name="Count">How many notices are waiting.</param>
[ReadModel]
public record UnreadNotifications(MemberId MemberId, int Count)
{
    /// <summary>
    /// How many notices are waiting for one member.
    /// </summary>
    /// <param name="memberId">The member.</param>
    /// <param name="readModels">Reads everything the composition needs.</param>
    /// <returns>The count.</returns>
    /// <remarks>
    /// Named <c>CountForMember</c> rather than the more natural <c>ForMember</c> because
    /// <see cref="MemberInbox"/> in this same namespace already has one. The proxy generator emits
    /// every query as a top-level class named after its method, so two same-named queries under one
    /// namespace land in the same <c>.ts</c> file as two classes with the same name — a duplicate
    /// identifier that fails the frontend compile while the backend builds perfectly happily.
    /// <para>
    /// Counted by composing the inbox rather than by a cheaper count of its own, which is what keeps a
    /// badge saying four from standing beside a list holding three — and it is what kept this query
    /// from being a second hole to find: while <see cref="MemberInbox.ForMember"/> read a member id it
    /// was handed, so did the number on every nav badge.
    /// </para>
    /// <para>
    /// ⚠️ <b>The ownership rule is <i>not</i> inherited from that composition any more, and this is the
    /// one place in the module where that matters.</b> It used to be: the session was forwarded, the
    /// check happened once where the lines are assembled, and every publishing query got it by
    /// construction. A <c>QueryValidator</c> cannot work that way — Arc binds it to the arguments of
    /// <b>one published route</b> by name, so each route needs its own. <see cref="MemberInboxForMemberValidator"/>
    /// does not guard this one; <see cref="UnreadNotificationsCountForMemberValidator"/> does, and it
    /// exists because deleting it would reopen the badge while the inbox stayed shut.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<UnreadNotifications> CountForMember(
        MemberId memberId,
        IReadModels readModels) =>
        new(memberId, (await MemberInbox.ForMember(memberId, readModels)).UnreadCount);
}

/// <summary>
/// The arguments <see cref="UnreadNotifications.CountForMember"/> is called with over HTTP.
/// </summary>
/// <param name="MemberId">The member whose unread count was asked for.</param>
/// <remarks>
/// Named <c>{ReadModel}{Query}Parameters</c> because that is what Arc goes looking for, and a
/// mismatch unwires the guard beside it in silence rather than failing the build — see
/// <see cref="MemberInboxForMemberParameters"/> for the full mechanism.
/// </remarks>
public record UnreadNotificationsCountForMemberParameters(MemberId MemberId);

/// <summary>
/// Decides whether the caller may count the inbox they asked about.
/// </summary>
/// <remarks>
/// The same rule as <see cref="MemberInboxForMemberValidator"/>, reusing its message rather than
/// minting a second one: a household is entitled to one answer to "whose notices are these" rather
/// than three that happen to agree.
/// <para>
/// <b>A count is not a lesser thing to leak than the list.</b> The badge is the one number on screen
/// all the time, so an unguarded count answers "how many things is your father dealing with" on every
/// poll — and while the inbox read a member id it was handed, so did this. Guarding the list and not
/// the count would leave the cheapest surface open.
/// </para>
/// </remarks>
public class UnreadNotificationsCountForMemberValidator : QueryValidator<UnreadNotificationsCountForMemberParameters>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="UnreadNotificationsCountForMemberValidator"/> class.
    /// </summary>
    /// <param name="session">Who is asking. The only thing that decides whether they may have it.</param>
    public UnreadNotificationsCountForMemberValidator(IMemberSession session) =>
        RuleFor(parameters => parameters.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => NotificationsMessages.Inbox_MustBeOwnInbox);
}
