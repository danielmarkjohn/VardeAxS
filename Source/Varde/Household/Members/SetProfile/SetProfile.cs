using Varde.Identity;

namespace Varde.Household.Members.SetProfile;

/// <summary>Changes the name and picture a member recognizes as their own.</summary>
/// <param name="MemberId">The member changing their profile.</param>
/// <param name="Name">The name they want the household to use.</param>
/// <param name="Avatar">The picture they want to recognize at sign-in.</param>
/// <remarks>
/// Name and picture move together because both identify the same person on the member picker. The
/// member id remains unchanged, so completions, money, notifications and authority stay on the one
/// life the household already knows.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record SetProfile(MemberId MemberId, DisplayName Name, Avatar Avatar) : ICanProvideEventSourceId
{
    /// <inheritdoc/>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>Records the member's chosen name and picture.</summary>
    /// <returns>The replacement profile fact.</returns>
    public MemberProfileChanged Handle() => new(Name, Avatar);
}

/// <summary>Restricts a profile change to the member it identifies.</summary>
public class SetProfileValidator : CommandValidator<SetProfile>
{
    /// <summary>Initializes a new instance of the <see cref="SetProfileValidator"/> class.</summary>
    /// <param name="session">The signed-in member.</param>
    public SetProfileValidator(IMemberSession session) =>
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId))

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.SetProfile_MustBeOwnProfile);
}

/// <summary>Emitted when a member chooses a new name and picture.</summary>
/// <param name="Name">The name now used on household surfaces.</param>
/// <param name="Avatar">The picture now used on household surfaces.</param>
[EventType]
public record MemberProfileChanged(DisplayName Name, Avatar Avatar);
