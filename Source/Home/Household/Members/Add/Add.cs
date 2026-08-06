using Home.Household.Members.Listing;
using Home.Identity;

namespace Home.Household.Members.Add;

/// <summary>
/// Adds a member to the household.
/// </summary>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The picture the member signs in by.</param>
/// <param name="Role">What the member is allowed to do.</param>
/// <param name="Pin">The four-digit code the member signs in with.</param>
[Command]
[Roles(nameof(MemberRole.Administrator))]
public record Add(DisplayName Name, Avatar Avatar, MemberRole Role, Pin Pin)
{
    /// <summary>
    /// Hashes the PIN before it reaches the event stream. A PIN is a credential, so the raw value
    /// must never be appended — only the verifier can ever be stored.
    /// </summary>
    /// <param name="hasher">Hashes the PIN.</param>
    /// <returns>The hashed PIN.</returns>
    public PinHash Provide(IPinHasher hasher) => hasher.Hash(Pin);

    /// <summary>
    /// Opens the member's own stream. Everything that later happens to this member — chores
    /// completed, experience gained, rewards paid — is appended to the id minted here.
    /// </summary>
    /// <param name="pinHash">The hashed PIN.</param>
    /// <returns>The new member id and the joining event.</returns>
    public (MemberId, MemberJoinedHousehold) Handle(PinHash pinHash) =>
        (MemberId.New(), new MemberJoinedHousehold(Name, Avatar, Role, pinHash));
}

/// <summary>
/// Validates that a member can be added under the name and role requested.
/// </summary>
public class AddValidator : CommandValidator<Add>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="AddValidator"/> class.
    /// </summary>
    public AddValidator()
    {
        RuleFor(command => command.Role)
            .NotEqual(MemberRole.None)
            .WithMessage(_ => HouseholdMessages.Add_RoleMustBeChosen);
    }
}

/// <summary>
/// Guarantees two members never share a display name.
/// </summary>
/// <remarks>
/// The member picker is a row of pictures and names, and a child signs in by recognising hers. Two
/// members called "Emily" makes the picker ambiguous at exactly the moment it must not be. The
/// kernel rejects the duplicate at append time, so the rule holds even if two administrators add
/// the same name at once — which a validator read cannot guarantee.
/// </remarks>
public class UniqueMemberNameConstraint : IConstraint
{
    /// <summary>The constraint name, cited by the specs.</summary>
    public const string Name = "unique-member-name";

    /// <inheritdoc/>
    public void Define(IConstraintBuilder builder) => builder
        .Unique(_ => _
            .On<MemberJoinedHousehold>(@event => @event.Name)
            .IgnoreCasing()
            .WithMessage(_ => HouseholdMessages.Add_NameMustBeUnique)
            .WithName(Name));
}

/// <summary>
/// Emitted when a person becomes part of the household.
/// </summary>
/// <remarks>
/// The first event on every member stream. "Joined" rather than "Created" or "Registered" because
/// the fact is about a person arriving in a family, not a row appearing in a table.
/// </remarks>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The picture the member signs in by.</param>
/// <param name="Role">What the member is allowed to do.</param>
/// <param name="PinHash">The verifier for the member's sign-in PIN. Never the PIN itself.</param>
[EventType]
public record MemberJoinedHousehold(DisplayName Name, Avatar Avatar, MemberRole Role, PinHash PinHash);
