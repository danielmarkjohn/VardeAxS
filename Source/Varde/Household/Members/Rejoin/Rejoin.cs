using Varde.Household.Members.Listing;

namespace Varde.Household.Members.Rejoin;

/// <summary>
/// Welcomes a member back onto the household's active surfaces.
/// </summary>
/// <param name="MemberId">The member returning.</param>
[Command]
[Roles(nameof(MemberRole.Administrator))]
public record Rejoin(MemberId MemberId)
{
    /// <summary>Checks and enrolls the canonical household transition.</summary>
    /// <param name="administration">The strict shared-stream authority.</param>
    /// <returns>The personal fact, or the canonical rule refusal.</returns>
    public async Task<Result<MemberRejoinedHousehold, ValidationResult>> Provide(
        IHouseholdAdministration administration)
    {
        if (await administration.Rejoining(MemberId) is { } failure)
        {
            return failure;
        }

        return new MemberRejoinedHousehold();
    }

    /// <summary>Records that the member returned.</summary>
    /// <param name="event">The fact prepared with the canonical transition.</param>
    /// <returns>The lifecycle fact.</returns>
    public MemberRejoinedHousehold Handle(MemberRejoinedHousehold @event) => @event;
}

/// <summary>Validates that only a member who stepped back can rejoin.</summary>
public class RejoinValidator : CommandValidator<Rejoin>
{
    /// <summary>Initializes a new instance of the <see cref="RejoinValidator"/> class.</summary>
    /// <param name="member">The target member.</param>
    public RejoinValidator(Member member)
    {
        RuleFor(command => command)
            .Must(_ => !member.IsHere)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.Rejoin_StillHere);
    }
}

/// <summary>Emitted when a member returns to the household's active surfaces.</summary>
[EventType]
public record MemberRejoinedHousehold;
