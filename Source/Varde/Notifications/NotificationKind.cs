namespace Varde.Notifications;

/// <summary>
/// The kinds of fact this household tells somebody about.
/// </summary>
/// <remarks>
/// Every member of this enum names something that <i>happened</i>. There is deliberately no kind for
/// something that did <b>not</b> happen — no "chore overdue", no "nothing done today", no "you still
/// owe Emily 40 kr for three weeks". A notification in this app reports a fact and stops there; it
/// never chides, never says "you forgot", and never counts what somebody failed to do.
/// <para>
/// That is a product constraint, not a taste. The app has no punishments and no scores, and a
/// notification stream is the easiest place in a codebase to smuggle one in — a nudge feels helpful
/// to whoever writes it and reads as nagging to whoever receives it. A future agent adding "you have
/// 3 overdue chores!" here would be changing what the app <i>is</i>, so it needs a conversation
/// rather than a commit.
/// </para>
/// <para>
/// The numbers are wire values: a notification kind is stored on a durable
/// <c>NotificationPreferenceSet</c> event, so renumbering these would silently repoint every
/// preference a household has ever set. Append, never reorder.
/// </para>
/// </remarks>
public enum NotificationKind
{
    /// <summary>Unset — never a valid kind for a notice that exists.</summary>
    None = 0,

    /// <summary>
    /// Somebody did a chore. Told to the parents, because a completion that carries a reward is the
    /// start of a promise only a parent can keep.
    /// </summary>
    ChoreCompleted = 1,

    /// <summary>
    /// Somebody spent what they had earned on something from the catalogue. Told to the parents,
    /// because claiming filmkveld does not produce a film evening — a parent has to actually grant
    /// it, and nothing in the software can do that for them.
    /// </summary>
    RewardClaimed = 2,

    /// <summary>
    /// A parent recorded having handed money over. Told to the member who was paid, so the ledger
    /// they see and the coins in their hand are known to agree.
    /// </summary>
    RewardSettled = 3,

    /// <summary>
    /// Somebody joined the household. Told to everyone else, because the member picker changing
    /// under a seven-year-old with no explanation is worse than a line saying who arrived.
    /// </summary>
    MemberJoined = 4,

    /// <summary>
    /// Somebody stepped back from the household's active surfaces. Told to everyone else, because a
    /// familiar face disappearing from the picker deserves the same explanation as one arriving.
    /// </summary>
    MemberSteppedBack = 5,

    /// <summary>Somebody returned to the household's active surfaces. Told to everyone else.</summary>
    MemberRejoined = 6,

    /// <summary>
    /// A member's authority changed. Told to that member, because their screens and defaults change
    /// with it and a predictable surface must not change in silence.
    /// </summary>
    MemberRoleChanged = 7,

    /// <summary>
    /// A household task was put on one member's list. Told only to the new owner, and never used for
    /// completion, due-date or productivity reporting.
    /// </summary>
    TaskAssigned = 8,
}

/// <summary>
/// Who a kind of notice is addressed to.
/// </summary>
/// <remarks>
/// Audience is a property of the <i>kind</i>, not of the stored notice, and that is the whole reason
/// the inbox can be composed rather than fanned out. An event lands on one member's stream; deciding
/// at read time who it concerns means a household that gains a parent tomorrow immediately sees
/// everything that happened yesterday, with nothing to backfill.
/// </remarks>
public enum NotificationAudience
{
    /// <summary>Nobody. The kind is not something anybody is told about.</summary>
    None = 0,

    /// <summary>Everyone who can act on it — parents and administrators, except whoever caused it.</summary>
    Parents = 1,

    /// <summary>The member the fact is about, and only them.</summary>
    Subject = 2,

    /// <summary>Everybody in the household except whoever caused it.</summary>
    Household = 3,
}

/// <summary>
/// Who hears about what, and what they hear about unless they say otherwise.
/// </summary>
/// <remarks>
/// The routing table for the whole module, kept as pure functions over ids and roles rather than
/// over read models, so it can be reasoned about and specified without a projection anywhere near
/// it. Both the inbox (what you can go and look at) and delivery (what reaches your phone) ask these
/// same two questions, which is what stops the two drifting into disagreeing about who was told.
/// </remarks>
public static class Notified
{
    /// <summary>
    /// Who a kind of notice is addressed to.
    /// </summary>
    /// <param name="kind">The kind of fact.</param>
    /// <returns>The audience for that kind.</returns>
    public static NotificationAudience Audience(NotificationKind kind) => kind switch
    {
        NotificationKind.ChoreCompleted => NotificationAudience.Parents,
        NotificationKind.RewardClaimed => NotificationAudience.Parents,
        NotificationKind.RewardSettled => NotificationAudience.Subject,
        NotificationKind.MemberJoined => NotificationAudience.Household,
        NotificationKind.MemberSteppedBack => NotificationAudience.Household,
        NotificationKind.MemberRejoined => NotificationAudience.Household,
        NotificationKind.MemberRoleChanged => NotificationAudience.Subject,
        NotificationKind.TaskAssigned => NotificationAudience.Subject,
        _ => NotificationAudience.None,
    };

    /// <summary>
    /// Whether a notice about one member reaches another member.
    /// </summary>
    /// <param name="kind">The kind of fact.</param>
    /// <param name="about">The member the fact is about — the stream it was appended to.</param>
    /// <param name="recipient">The member who might be told.</param>
    /// <param name="recipientRole">What that member is allowed to do.</param>
    /// <returns>True when the notice concerns the recipient.</returns>
    /// <remarks>
    /// Nobody is ever told about their own action, with the single exception of a settlement — which
    /// is addressed <i>to</i> the member it is about. A parent who does a chore on the family board
    /// is doing a chore, not filing a report to themselves, and an app that pings you about what you
    /// just tapped teaches you to ignore it within a week.
    /// </remarks>
    public static bool Reaches(
        NotificationKind kind,
        MemberId about,
        MemberId recipient,
        MemberRole recipientRole) => Audience(kind) switch
    {
        NotificationAudience.Parents =>
            recipientRole is MemberRole.Parent or MemberRole.Administrator && recipient != about,
        NotificationAudience.Subject => recipient == about,
        NotificationAudience.Household => recipient != about,
        _ => false,
    };

    /// <summary>
    /// Whether a member is told about a kind of fact before they have expressed any preference.
    /// </summary>
    /// <param name="kind">The kind of fact.</param>
    /// <param name="role">What the member is allowed to do.</param>
    /// <returns>True when the kind is on by default for that role.</returns>
    /// <remarks>
    /// Defaults follow who can act. Parents get completions and claims, because those are the two
    /// facts that put something on a parent's follow-up list; children get settlements, because that
    /// is the fact that closes the loop for them. Joining is told to everybody, once, and is the
    /// least intrusive thing in the module.
    /// <para>
    /// A default of "on" is only defensible because the batching in <c>Digest</c> exists. Ten
    /// completions on a Saturday morning arriving as ten separate pings is how a household turns
    /// notifications off wholesale — and a parent who has turned everything off is exactly the
    /// bottleneck this module was built to remove.
    /// </para>
    /// </remarks>
    public static bool ByDefault(NotificationKind kind, MemberRole role) => kind switch
    {
        NotificationKind.ChoreCompleted => role is MemberRole.Parent or MemberRole.Administrator,
        NotificationKind.RewardClaimed => role is MemberRole.Parent or MemberRole.Administrator,
        NotificationKind.RewardSettled => role is not MemberRole.None,
        NotificationKind.MemberJoined => role is not MemberRole.None,
        NotificationKind.MemberSteppedBack => role is not MemberRole.None,
        NotificationKind.MemberRejoined => role is not MemberRole.None,
        NotificationKind.MemberRoleChanged => role is not MemberRole.None,
        NotificationKind.TaskAssigned => role is not MemberRole.None,
        _ => false,
    };
}
