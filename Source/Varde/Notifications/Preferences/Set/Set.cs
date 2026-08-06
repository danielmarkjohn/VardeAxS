using Varde.Identity;

namespace Varde.Notifications.Preferences.Set;

/// <summary>
/// Says whether a member wants to be told about a kind of thing.
/// </summary>
/// <param name="MemberId">The member expressing the preference.</param>
/// <param name="Kind">The kind of fact.</param>
/// <param name="Enabled">Whether they want to hear about it.</param>
/// <remarks>
/// One kind at a time rather than a whole settings page in one command. A preference is a small,
/// independent fact, and appending the whole page would make two members editing settings on two
/// devices overwrite each other's unrelated choices.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Set(MemberId MemberId, NotificationKind Kind, bool Enabled)
{
    /// <summary>
    /// Records the preference.
    /// </summary>
    /// <returns>The preference event.</returns>
    public NotificationPreferenceSet Handle() => new(Kind, Enabled);
}

/// <summary>
/// Validates that this member may express this preference.
/// </summary>
public class SetValidator : CommandValidator<Set>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="SetValidator"/> class.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    /// <remarks>
    /// A parent may change a child's settings, in line with every other command in this app that a
    /// parent performs on a child's behalf. Turning a child's settlement notice back on is a
    /// legitimate thing for a parent to do when the loop stops closing.
    /// </remarks>
    public SetValidator(IMemberSession session)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => NotificationsMessages.Preferences_MustBeOwnPreferences);

        RuleFor(command => command.Kind)
            .NotEqual(NotificationKind.None)
            .WithMessage(_ => NotificationsMessages.Preferences_KindMustBeChosen);
    }
}

/// <summary>
/// Emitted when a member says whether they want to hear about something.
/// </summary>
/// <remarks>
/// Appended to the member's own stream, and durable rather than a settings row, so the household can
/// answer "since when" — which is the only question anybody asks about a notification that did not
/// arrive.
/// <para>
/// The kind is stored as its enum value, which is why <see cref="NotificationKind"/>'s numbers may be
/// appended to but never reordered: renumbering would silently repoint every preference ever set.
/// </para>
/// </remarks>
/// <param name="Kind">The kind of fact.</param>
/// <param name="Enabled">Whether the member wants to hear about it.</param>
[EventType]
public record NotificationPreferenceSet(NotificationKind Kind, bool Enabled);
