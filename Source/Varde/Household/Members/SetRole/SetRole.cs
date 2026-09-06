using Varde.Household.Members.Credentials;
using Varde.Household.Members.Listing;

namespace Varde.Household.Members.SetRole;

/// <summary>
/// Changes what a member is allowed to do in the household.
/// </summary>
/// <param name="MemberId">The member whose role is changing.</param>
/// <param name="Role">The authority the household is giving them.</param>
/// <remarks>
/// The member id is the target, never the authorization. Only the signed-in Administrator role may
/// reach this command, enforced by Arc before the validator runs. The fact lands on the target
/// member's stream so their existing history, balance and identity remain one life.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Administrator))]
public record SetRole(MemberId MemberId, MemberRole Role)
{
    /// <summary>Checks and enrolls the canonical household transition.</summary>
    /// <param name="administration">The strict shared-stream authority.</param>
    /// <returns>The personal fact, or the canonical rule refusal.</returns>
    public async Task<Result<MemberRoleChanged, ValidationResult>> Provide(
        IHouseholdAdministration administration)
    {
        if (await administration.ChangingRole(MemberId, Role) is { } failure)
        {
            return failure;
        }

        return new MemberRoleChanged(Role);
    }

    /// <summary>Records the role the household chose.</summary>
    /// <param name="event">The fact prepared with the canonical transition.</param>
    /// <returns>The role-change fact.</returns>
    public MemberRoleChanged Handle(MemberRoleChanged @event) => @event;
}

/// <summary>
/// Keeps role changes real, credentialled where required, and short of removing the last administrator.
/// </summary>
public class SetRoleValidator : CommandValidator<SetRole>
{
    /// <summary>Initializes a new instance of the <see cref="SetRoleValidator"/> class.</summary>
    /// <param name="member">The target member, resolved by the command's event source id.</param>
    /// <param name="credential">The target member's credential state.</param>
    /// <param name="roster">Reads the other administrators.</param>
    public SetRoleValidator(Member member, MemberCredential credential, IHouseholdRoster roster)
    {
        RuleFor(command => command.Role)
            .NotEqual(MemberRole.None)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.SetRole_RoleMustBeChosen);

        RuleFor(command => command)
            .Must(_ => member.IsHere)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.SetRole_MemberMustBeHere);

        RuleFor(command => command)
            .Must(command => command.Role != member.Role)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.SetRole_AlreadyThatRole);

        RuleFor(command => command)
            .Must(command => command.Role == MemberRole.Child || credential.RequiresPin)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.SetRole_ParentMustHaveAPin);

        RuleFor(command => command)
            .MustAsync(async (command, _) =>
            {
                if (member.Role != MemberRole.Administrator || command.Role == MemberRole.Administrator)
                {
                    return true;
                }

                return !Administration.WouldLeaveNobody(
                    await roster.All(),
                    member.Id);
            })

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.SetRole_LastAdministratorMustStay);
    }
}

/// <summary>
/// Emitted when the household changes what a member is allowed to do.
/// </summary>
/// <param name="Role">The member's new role.</param>
[EventType]
public record MemberRoleChanged(MemberRole Role);
