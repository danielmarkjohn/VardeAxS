using Varde.Household.Members.Listing;
using Varde.Identity;

namespace Varde.Household.Members.SetPin;

/// <summary>
/// Gives a member a sign-in code, or takes theirs away.
/// </summary>
/// <param name="MemberId">The member whose code this is.</param>
/// <param name="Pin">
/// The new four-digit code, or <see cref="Pin.NotSet"/> to leave the member signing in by tapping
/// their own picture.
/// </param>
/// <remarks>
/// Whether a member needs a code is a fact about that member, not about their role, so it has to be
/// changeable after they join. <c>D4</c> settles that a child signs in by avatar tap and adds
/// "we can give her a PIN if a second child makes it necessary" — this command is what makes that a
/// two-tap change rather than a migration, and it is why <c>RequiresPin</c> was modelled per member
/// instead of being inferred from <see cref="MemberRole"/>.
/// <para>
/// Administrator only, matching <see cref="MemberRole.Administrator"/>'s own definition. Setting
/// somebody else's credential is the single most powerful thing the household screen can do; a
/// parent can settle money, but changing a code is how one member becomes another.
/// </para>
/// <para>
/// Clearing a code is a real, supported outcome and not a degenerate case — see <c>D12</c> for the
/// trade it makes. A member with no code has <b>no credential at all</b>, so anyone who can reach
/// the app is that member. That is acceptable for a child on a household LAN behind Tailscale,
/// where the network is the boundary; it is not acceptable for a parent, which
/// <see cref="SetPinValidator"/> enforces.
/// </para>
/// <para>
/// ⚠ <b>The PIN is declared <c>Pin?</c> and that nullability is what makes clearing reachable from a
/// screen</b> — exactly the correction <c>Household/Members/Add</c> already carries, for exactly the
/// same reason. The proxy generator emits each property's <c>PropertyDescriptor(…, isOptional)</c>
/// straight off the C# nullability, and <c>CommandForm</c> derives whether Save is enabled from the
/// same required-property check the client runs before fetching. While this said <c>Pin</c>, the
/// descriptor said "required", and the only way to take a code away — submitting no code — was the
/// one input the form refused to accept. The command was reachable in principle and dead in
/// practice, which is the shape <c>D12</c> exists to rule out. Nothing else changes:
/// <see cref="Identity.Pin.WasGiven(Pin?)"/> already collapses the two absences, the sentinel a form
/// sends when the box was offered and left empty, and <see langword="null"/> when the key never
/// arrived at all.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Administrator))]
public record SetPin(MemberId MemberId, Pin? Pin)
{
    /// <summary>
    /// Hashes the new code before it reaches the event stream, exactly as joining does.
    /// </summary>
    /// <param name="hasher">Hashes the PIN.</param>
    /// <returns>The hashed PIN, or <see cref="PinHash.NotSet"/> when the code is being cleared.</returns>
    public PinHash Provide(IPinHasher hasher) =>
        Identity.Pin.WasGiven(Pin) ? hasher.Hash(Pin) : PinHash.NotSet;

    /// <summary>
    /// Records either the new code or the removal of the old one.
    /// </summary>
    /// <param name="pinHash">The hashed PIN, or <see cref="PinHash.NotSet"/>.</param>
    /// <returns>The one event that says which of the two happened.</returns>
    /// <remarks>
    /// Two events rather than one carrying a "cleared" flag, because they are two different facts
    /// about the household — "Emily was given a code" and "Emily's code was taken off" — and a
    /// projection can only be told to blank a field by an event that means blanking. Returning
    /// <c>IEnumerable&lt;object&gt;</c> is what lets one handler choose between two event types;
    /// exactly one is ever appended.
    /// </remarks>
    public IEnumerable<object> Handle(PinHash pinHash) =>
        pinHash == PinHash.NotSet ? [new MemberPinCleared()] : [new MemberPinSet(pinHash)];
}

/// <summary>
/// Validates that this member is allowed to be left without a code.
/// </summary>
public class SetPinValidator : CommandValidator<SetPin>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="SetPinValidator"/> class.
    /// </summary>
    /// <param name="member">The member whose code is being changed, injected by event source id.</param>
    /// <remarks>
    /// The member's own role decides, not the caller's — this is the same floor
    /// <c>Household/Members/Add</c> applies at joining time, and it has to be applied here too or
    /// the rule is one command away from being bypassed: add a parent with a code, then clear it.
    /// <para>
    /// The role is read off the read model rather than off the payload. A role in a request body is
    /// a claim by the caller; the projection is the household's own record of who this person is.
    /// </para>
    /// </remarks>
    public SetPinValidator(Member member)
    {
        // Selects the whole command and null-checks inside Must, rather than the more readable
        // RuleFor(c => c.Pin.Value). A payload that omits the field leaves the concept null and the
        // selector would dereference it before any rule runs, throwing out of the validator instead
        // of producing the validation error the caller should have received — analyzer ARC0013.
        RuleFor(command => command)
            .Must(command => member.Role == MemberRole.Child || Pin.WasGiven(command.Pin))
            .WithMessage(_ => HouseholdMessages.SetPin_ParentMustHaveAPin);
    }
}

/// <summary>
/// Emitted when a member is given a sign-in code.
/// </summary>
/// <remarks>
/// Carries the verifier and nothing else; the code itself never reaches the log, for the same
/// reason it never reaches it at joining time — an event store keeps every value forever.
/// </remarks>
/// <param name="PinHash">The verifier for the member's new PIN. Never the PIN itself.</param>
[EventType]
public record MemberPinSet(PinHash PinHash);

/// <summary>
/// Emitted when a member's sign-in code is taken away, leaving them signing in by tapping their own
/// picture.
/// </summary>
/// <remarks>
/// "Cleared" rather than "Removed" or "Reset": nothing is deleted from the log, and the member is
/// not being locked out of anything — the household has decided this person does not need to prove
/// who they are on this device. Carries no payload, because the fact is the whole of it, and the
/// verifier it blanks is written by <see cref="Credentials.MemberCredential"/>'s projection.
/// </remarks>
[EventType]
public record MemberPinCleared;
