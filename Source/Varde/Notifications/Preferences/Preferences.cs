using Varde.Household.Members.Listing;
using Varde.Identity;
using Varde.Notifications.Preferences.Set;

namespace Varde.Notifications.Preferences;

/// <summary>
/// One member's answer about one kind of fact.
/// </summary>
/// <param name="Kind">The kind of fact.</param>
/// <param name="Enabled">Whether they want to hear about it.</param>
public record NotificationPreference(NotificationKind Kind, bool Enabled);

/// <summary>
/// What a member has chosen to hear about.
/// </summary>
/// <remarks>
/// Only what was actually chosen is stored. A kind nobody has said anything about is absent rather
/// than written out with its default, so changing a default in <see cref="Notified.ByDefault"/> takes
/// effect for everyone who never expressed an opinion — which is what a default means. Materializing
/// defaults into the read model would freeze them at whatever they were on the day each member
/// joined, and the household would have no way to tell a deliberate "no" from a stale one.
/// <para>
/// A preference never reaches the inbox. Turning a kind off means it does not <i>arrive</i> — the
/// phone stays quiet, the badge stays down — while the record of what happened is unaffected, because
/// it was never a notification in the first place: it is the household's log, and it is still there
/// to go and look at. Silencing a message must not be able to erase the fact behind it.
/// </para>
/// </remarks>
/// <param name="Id">The member. The same key every other per-member read model uses.</param>
/// <param name="Choices">The answers this member has actually given.</param>
[ReadModel]
public record MemberNotificationPreferences(MemberId Id, IEnumerable<NotificationPreference> Choices)
{
    /// <summary>
    /// Whether this member wants to hear about a kind of fact.
    /// </summary>
    /// <param name="kind">The kind of fact.</param>
    /// <param name="role">What the member is allowed to do, which decides the default.</param>
    /// <returns>True when they want to hear about it.</returns>
    public bool WantsToHearAbout(NotificationKind kind, MemberRole role) =>
        (Choices ?? []).FirstOrDefault(choice => choice.Kind == kind) is { } choice
            ? choice.Enabled
            : Notified.ByDefault(kind, role);

    /// <summary>
    /// One member's notification settings, defaults filled in.
    /// </summary>
    /// <param name="memberId">The member whose settings to read.</param>
    /// <param name="readModels">Reads the member and their stored choices.</param>
    /// <returns>Every kind, with the answer that currently applies.</returns>
    /// <remarks>
    /// Returns every kind rather than only the stored ones, because a settings screen has to render a
    /// row per kind whether or not anybody has touched it — and the row has to show the answer that
    /// is actually in force, not an empty toggle.
    /// <para>
    /// Own settings, or a parent reading a child's. A member's notification settings say nothing
    /// about anybody else and carry no balance, but they are still a personal choice rather than a
    /// household noticeboard.
    /// </para>
    /// <para>
    /// ⚠️ <b>That paragraph stood here with no <c>IMemberSession</c> in the signature</b>, found
    /// beside the identical claim on <c>MemberInbox.ForMember</c> and corrected in the same change.
    /// Two independent queries in one module asserting the same absent rule is not two oversights: a
    /// sentence about who may read something reads as a decision that was made, so the second one was
    /// written by somebody who had read the first and had no reason to doubt it. The rule is the
    /// disjunction <c>SetValidator</c> next door already enforces on the write side — the settings a
    /// member cannot change were, until then, settings anybody could read.
    /// </para>
    /// <para>
    /// <b>The rule now lives in <see cref="MemberNotificationPreferencesForMemberValidator"/> rather
    /// than in this body</b>, refusing 400 and localized where the session check here threw and Arc
    /// turned it into 500 with an English constant. Same rule, same words as the write side, an answer
    /// the household can read.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MemberNotificationPreferences> ForMember(
        MemberId memberId,
        IReadModels readModels)
    {
        var member = await readModels.GetInstanceById<Member>(memberId.Value.ToString());
        var stored = await readModels.GetInstanceById<MemberNotificationPreferences>(memberId.Value.ToString())
            ?? Answers.Unspoken(memberId);
        var role = member?.Role ?? MemberRole.None;

        return new MemberNotificationPreferences(
            memberId,
            [
                .. Enum.GetValues<NotificationKind>()
                    .Where(kind => kind != NotificationKind.None)
                    .Select(kind => new NotificationPreference(kind, stored.WantsToHearAbout(kind, role)))
            ]);
    }
}

/// <summary>
/// The arguments <see cref="MemberNotificationPreferences.ForMember"/> is called with over HTTP.
/// </summary>
/// <param name="MemberId">The member whose settings were asked for.</param>
/// <remarks>
/// Named <c>{ReadModel}{Query}Parameters</c> because that is what Arc goes looking for, and a
/// mismatch unwires the guard beside it in silence rather than failing the build — see
/// <c>MemberInboxForMemberParameters</c> for the full mechanism.
/// </remarks>
public record MemberNotificationPreferencesForMemberParameters(MemberId MemberId);

/// <summary>
/// Decides whether the caller may read the notification settings they asked for.
/// </summary>
/// <remarks>
/// <b>The same rule as <c>SetValidator</c> next door, in the same words</b> — deliberately, and it
/// reuses that rule's message rather than minting a second one. The settings a member cannot change
/// were, until a guard existed, settings anybody could read, and a household is entitled to one
/// answer to "whose are these" rather than two that happen to agree.
/// <para>
/// ⚠️ <b>Empty and <see langword="null"/> were both unavailable as refusals, and not for the reason
/// they look unavailable.</b> Empty is a value this query legitimately returns — a member who has
/// never chosen anything gets the defaults filled in. And <see langword="null"/> only looks
/// distinguishable in C#: the generated proxy stands a default value in for a null result, and that
/// default is an empty object literal, so a refusal returned as nothing at all reaches the browser
/// shaped like a real answer with nothing in it.
/// </para>
/// <para>
/// ⚠️ <b>This replaced a throw from the query body, measured at HTTP 500 with an English constant and
/// a stack trace</b> under a <c>Content-Language: nb-NO</c> header. Arc routes every query exception
/// through <c>QueryResult.FromException</c>, so a body check cannot produce anything better from in
/// there.
/// </para>
/// </remarks>
public class MemberNotificationPreferencesForMemberValidator
    : QueryValidator<MemberNotificationPreferencesForMemberParameters>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MemberNotificationPreferencesForMemberValidator"/> class.
    /// </summary>
    /// <param name="session">Who is asking. The only thing that decides whether they may have it.</param>
    public MemberNotificationPreferencesForMemberValidator(IMemberSession session) =>
        RuleFor(parameters => parameters.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => NotificationsMessages.Preferences_MustBeOwnPreferences);
}

/// <summary>
/// Folds a member's stated preferences into what they have chosen to hear about.
/// </summary>
public class MemberNotificationPreferencesReducer : IReducerFor<MemberNotificationPreferences>
{
    /// <summary>
    /// Records an answer, replacing any earlier answer about the same kind.
    /// </summary>
    /// <param name="event">The preference event.</param>
    /// <param name="current">The preferences so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The preferences with this answer in force.</returns>
    /// <remarks>
    /// Last answer wins, which is the only reading of a toggle that matches what the person tapping
    /// it expects. The log still holds every earlier answer, so "since when" remains answerable
    /// without the read model carrying a history nobody renders.
    /// </remarks>
    public MemberNotificationPreferences Chose(
        NotificationPreferenceSet @event,
        MemberNotificationPreferences? current,
        EventContext context)
    {
        var preferences = current ??
            Answers.Unspoken(new MemberId(Guid.Parse(context.EventSourceId.Value)));

        return preferences with
        {
            Choices =
            [
                .. (preferences.Choices ?? []).Where(choice => choice.Kind != @event.Kind),
                new NotificationPreference(@event.Kind, @event.Enabled),
            ],
        };
    }
}

/// <summary>
/// Makes a member's notification answers when they have given none.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a static factory on
/// <see cref="MemberNotificationPreferences"/>, and the reason is authorization rather than taste.</b>
/// Arc discovers a static method on a read model by its return shape and publishes it as an HTTP
/// query. This one was <see langword="public"/>, so it was <b>a real registered endpoint</b>:
/// <c>/api/notifications/preferences/unspoken</c>, with an <b>empty roles array</b>, measured
/// answering 401 under Production only because the fallback authorization policy catches everything
/// that named no roles. An empty roles array is not a role check — it is the absence of one.
/// <para>
/// ⚠️ <b>Do not "fix" a factory like this by annotating it with <c>[Roles]</c>.</b> That registers it
/// as a real query endpoint and breaks the DI container for the whole host — every command fails with
/// <c>Unable to resolve service for type 'Cratis.Chronicle.EventStoreName'</c> and roughly 280 specs
/// go with it. Moving it off the read-model type is the fix that works.
/// <c>Notifications/Inbox</c>'s <c>Receipts</c> and <c>Household/Members/Preferences</c>'s
/// <c>Presentation</c> are the same move for the same reason.
/// </para>
/// </remarks>
public static class Answers
{
    /// <summary>
    /// A member who has never expressed a preference.
    /// </summary>
    /// <param name="memberId">The member.</param>
    /// <returns>Empty preferences, which is to say the defaults.</returns>
    public static MemberNotificationPreferences Unspoken(MemberId memberId) => new(memberId, []);
}
