using Varde.Household.Members.Listing;

namespace Varde.Household.Members.StepBack;

/// <summary>
/// Takes a member off the household's active surfaces without deleting their history.
/// </summary>
/// <param name="MemberId">The member stepping back.</param>
/// <remarks>
/// Administrator-only and reversible. This is household administration, never a punishment: the
/// member keeps every completion, notice and krone, and may be welcomed back later on the same stream.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Administrator))]
public record StepBack(MemberId MemberId)
{
    /// <summary>Checks and enrolls the canonical household transition.</summary>
    /// <param name="administration">The strict shared-stream authority.</param>
    /// <returns>The personal fact, or the canonical rule refusal.</returns>
    public async Task<Result<MemberSteppedBack, ValidationResult>> Provide(
        IHouseholdAdministration administration)
    {
        if (await administration.SteppingBack(MemberId) is { } failure)
        {
            return failure;
        }

        return new MemberSteppedBack();
    }

    /// <summary>Records that the member stepped back.</summary>
    /// <param name="event">The fact prepared with the canonical transition.</param>
    /// <returns>The lifecycle fact.</returns>
    public MemberSteppedBack Handle(MemberSteppedBack @event) => @event;
}

/// <summary>Validates that a member can step back without closing the household.</summary>
public class StepBackValidator : CommandValidator<StepBack>
{
    /// <summary>Initializes a new instance of the <see cref="StepBackValidator"/> class.</summary>
    /// <param name="member">The target member.</param>
    /// <param name="roster">Reads the other administrators.</param>
    public StepBackValidator(Member member, IHouseholdRoster roster)
    {
        RuleFor(command => command)
            .Must(_ => member.IsHere)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.StepBack_AlreadySteppedBack);

        RuleFor(command => command)
            .MustAsync(async (_, _) =>
            {
                if (member.Role != MemberRole.Administrator)
                {
                    return true;
                }

                return !Administration.WouldLeaveNobody(
                    await roster.All(),
                    member.Id);
            })

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.StepBack_LastAdministratorMustStay);
    }
}

/// <summary>Emitted when a member leaves the household's active surfaces.</summary>
[EventType]
public record MemberSteppedBack;
