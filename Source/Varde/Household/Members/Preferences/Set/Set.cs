using Varde.Identity;

namespace Varde.Household.Members.Preferences.Set;

/// <summary>
/// Records how one member wants their own app to behave.
/// </summary>
/// <remarks>
/// The whole record at once, never a delta. A preferences screen is submitted as a set; thirteen
/// commands would be thirteen round trips and twelve ways to end up half-applied, and a delta event
/// would make the current value a fold rather than a read. This is the same shape <c>Kitchen/Tag</c>
/// uses, for the same reason.
/// <para>
/// Every field here is presentation. None of it changes what anybody owes anybody, what a chore pays,
/// or what is recorded about what happened — which is what makes it safe for a member to set their
/// own. The one field with reach beyond the screen is <c>ShowLevels</c>, and its reach is to
/// <i>unlock</i> work rather than to withhold it.
/// </para>
/// </remarks>
/// <param name="MemberId">The member whose app this is.</param>
/// <param name="Celebration">How much a completion is allowed to move on screen.</param>
/// <param name="Motion">Whether to reduce motion beyond what the operating system asks for.</param>
/// <param name="Palette">How saturated the colours are.</param>
/// <param name="Look">Which colours the app is drawn in.</param>
/// <param name="TimeDisplay">Whether time reads as a routine anchor, a clock, or both.</param>
/// <param name="Steps">When a chore's steps are on screen.</param>
/// <param name="BoardCap">How many cards the member wants on the board at once.</param>
/// <param name="BoardOrder">Whether the board follows the household's order or the member's own.</param>
/// <param name="ShowLevels">Whether the member is in the levelling game at all. Off unlocks everything.</param>
/// <param name="ShowStreak">Whether the streak is shown.</param>
/// <param name="ShowLockedWork">Whether locked chores appear as teasers.</param>
/// <param name="ShowMoneyWaiting">Whether the money a parent still owes is shown.</param>
/// <param name="TickSteps">Whether steps carry a tick box. The ticks are never stored.</param>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Set(
    MemberId MemberId,
    CelebrationLevel Celebration,
    MotionPreference Motion,
    Palette Palette,
    Look Look,
    TimeDisplay TimeDisplay,
    StepVisibility Steps,
    BoardCap BoardCap,
    BoardOrder BoardOrder,
    bool ShowLevels,
    bool ShowStreak,
    bool ShowLockedWork,
    bool ShowMoneyWaiting,
    bool TickSteps)
{
    /// <summary>
    /// Records the choice.
    /// </summary>
    /// <returns>The presentation event.</returns>
    public MemberPresentationSet Handle() =>
        new(
            Celebration,
            Motion,
            Palette,
            Look,
            TimeDisplay,
            Steps,
            BoardCap,
            BoardOrder,
            ShowLevels,
            ShowStreak,
            ShowLockedWork,
            ShowMoneyWaiting,
            TickSteps);
}

/// <summary>
/// Validates that this member may set these preferences.
/// </summary>
public class SetValidator : CommandValidator<Set>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="SetValidator"/> class.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    /// <remarks>
    /// Own settings, or a parent setting a child's — the same rule <c>Chores/Complete</c> and
    /// <c>Notifications/Preferences/Set</c> use. Turning a young child's celebration down after
    /// watching her flinch at it is a legitimate thing for a parent to do, and none of these fields
    /// can take anything away from her.
    /// <para>
    /// ⚠ <b>That justification does <i>not</i> carry to <see cref="Varde.Household.Members.Preferences.Look"/>,
    /// and no screen may be built for a parent choosing a child's look.</b> A look is taste. A parent
    /// picking her daughter's taste for her is the one shape that turns this feature into the
    /// opposite of what it is for — the whole point is that it is hers.
    /// </para>
    /// <para>
    /// <b>The validator stays wide, so this absence is remembered rather than structural</b>, and the
    /// standing reachability audit is blind to it by its own method: <c>Set</c> already has a
    /// <c>.tsx</c> caller, so it is recorded as closed while one of its two admitted shapes has no
    /// screen. This note is the only thing standing between that and somebody finding a "gap" and
    /// helpfully filling it. It is deliberate. Leave it unbuilt.
    /// </para>
    /// </remarks>
    public SetValidator(IMemberSession session)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => HouseholdMessages.Preferences_MustBeOwnPreferences);

        // The enums select directly: an enum is not a reference, so there is nothing here for a
        // missing payload field to dereference. The BoardCap rule below cannot do the same.
        RuleFor(command => command.Celebration)
            .NotEqual(CelebrationLevel.None)
            .WithMessage(_ => HouseholdMessages.Preferences_CelebrationMustBeChosen);

        RuleFor(command => command.Motion)
            .NotEqual(MotionPreference.None)
            .WithMessage(_ => HouseholdMessages.Preferences_MotionMustBeChosen);

        RuleFor(command => command.Palette)
            .NotEqual(Palette.None)
            .WithMessage(_ => HouseholdMessages.Preferences_PaletteMustBeChosen);

        // ⚠ This rule is only safe because MemberPreferences.Look normalises None away on the way
        // out. Every MemberPresentationSet already in the store predates the field and carries no
        // look, so without that accessor the panel would read None, send None back — Set replaces
        // the whole record — and this rule would refuse every member who has ever saved a
        // preference, over a field she never touched. Read that accessor before touching either.
        RuleFor(command => command.Look)
            .NotEqual(Look.None)
            .WithMessage(_ => HouseholdMessages.Preferences_LookMustBeChosen);

        RuleFor(command => command.TimeDisplay)
            .NotEqual(TimeDisplay.None)
            .WithMessage(_ => HouseholdMessages.Preferences_TimeDisplayMustBeChosen);

        RuleFor(command => command.Steps)
            .NotEqual(StepVisibility.None)
            .WithMessage(_ => HouseholdMessages.Preferences_StepsMustBeChosen);

        RuleFor(command => command.BoardOrder)
            .NotEqual(BoardOrder.None)
            .WithMessage(_ => HouseholdMessages.Preferences_BoardOrderMustBeChosen);

        // Selects the whole command and null-checks inside Must, rather than the more readable
        // RuleFor(c => c.BoardCap.Value). A payload that omits the field leaves the concept null, and
        // the selector would dereference it — directly, or through the concept's implicit conversion
        // to int — throwing out of the validator instead of producing the validation error the caller
        // should have received.
        RuleFor(command => command)
            .Must(command => command.BoardCap?.Value >= 0)
            .WithMessage(_ => HouseholdMessages.Preferences_BoardCapCannotBeNegative);
    }
}

/// <summary>
/// Emitted when a member says how they want their own app to behave.
/// </summary>
/// <remarks>
/// Appended to the member's own stream, and durable rather than a settings row, because "Emily turned
/// the streak off in September" is a fact the household may want to explain later — and a preference
/// that quietly changes with no record is exactly the kind of unexplained change that costs most in a
/// household where surprise is the expensive part. The read model holds the current value; the log
/// holds why it is that value.
/// <para>
/// Replaces every dimension at once. The enums' numbers may be appended to but never reordered:
/// renumbering would silently repoint every preference ever set.
/// </para>
/// </remarks>
/// <param name="Celebration">How much a completion is allowed to move on screen.</param>
/// <param name="Motion">Whether to reduce motion beyond what the operating system asks for.</param>
/// <param name="Palette">How saturated the colours are.</param>
/// <param name="Look">Which colours the app is drawn in.</param>
/// <param name="TimeDisplay">Whether time reads as a routine anchor, a clock, or both.</param>
/// <param name="Steps">When a chore's steps are on screen.</param>
/// <param name="BoardCap">How many cards the member wants on the board at once.</param>
/// <param name="BoardOrder">Whether the board follows the household's order or the member's own.</param>
/// <param name="ShowLevels">Whether the member is in the levelling game at all.</param>
/// <param name="ShowStreak">Whether the streak is shown.</param>
/// <param name="ShowLockedWork">Whether locked chores appear as teasers.</param>
/// <param name="ShowMoneyWaiting">Whether the money a parent still owes is shown.</param>
/// <param name="TickSteps">Whether steps carry a tick box.</param>
[EventType]
public record MemberPresentationSet(
    CelebrationLevel Celebration,
    MotionPreference Motion,
    Palette Palette,
    Look Look,
    TimeDisplay TimeDisplay,
    StepVisibility Steps,
    BoardCap BoardCap,
    BoardOrder BoardOrder,
    bool ShowLevels,
    bool ShowStreak,
    bool ShowLockedWork,
    bool ShowMoneyWaiting,
    bool TickSteps);
