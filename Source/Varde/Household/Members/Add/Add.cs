using Varde.Household.Members.Listing;
using Varde.Household.Members.SetProfile;
using Varde.Identity;

namespace Varde.Household.Members.Add;

/// <summary>Everything needed to open the member and administration streams together.</summary>
/// <param name="MemberId">The newly minted member.</param>
/// <param name="PinHash">The credential verifier, or the unset sentinel.</param>
public record AddContext(MemberId MemberId, PinHash PinHash);

/// <summary>
/// Adds a member to the household.
/// </summary>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The picture the member signs in by.</param>
/// <param name="Role">What the member is allowed to do.</param>
/// <param name="Pin">
/// The four-digit code the member signs in with, <see cref="Pin.NotSet"/> for a member who signs in
/// by tapping their own picture, or absent entirely for a form that never offered the box.
/// </param>
/// <remarks>
/// The PIN is optional, and the command says so explicitly rather than the validator inferring it
/// from the role. That matters: which members go without a code is a decision the household makes
/// (<c>D12</c>), and a command that carried a mandatory PIN while a validator quietly discarded it
/// for children would put that decision somewhere nobody reads. What the validator <i>does</i>
/// enforce is the floor — a parent or administrator may not be credential-less, because those roles
/// can define chores, settle money and change other members' PINs.
/// <para>
/// <b>The PIN is the one nullable property on any command in this application, and the nullability
/// is the whole mechanism rather than a style choice.</b> Three separate things read it, and all
/// three have to agree that an absent code is a real state:
/// </para>
/// <list type="bullet">
/// <item><description>
/// Arc's <c>RequiredConceptFilter</c> rejects a null concept <i>before</i> any validator runs, and
/// it decides what is required by asking <c>NullabilityInfoContext</c> for the property's read
/// state. A non-nullable <c>Pin</c> is therefore answered <c>"The value is required."</c> — Arc's
/// own hardcoded English, from inside the package, which no resource file here can translate — and
/// <see cref="AddValidator"/>'s localized <c>Add_ParentMustHaveAPin</c> is never reached.
/// </description></item>
/// <item><description>
/// The TypeScript proxy generator emits <c>isOptional</c> from the same nullability, and
/// <c>Command.execute()</c> refuses to send a command whose non-optional property is unset. So a
/// non-nullable PIN makes the browser answer <c>"pin is required"</c> — in English, naming the
/// camelCase property — without making a request at all, and <c>CommandForm</c> derives its
/// <c>isValid</c> from the same check, which greys out Save with no message beside it.
/// </description></item>
/// <item><description>
/// <c>AddMemberDialog</c> deliberately leaves the PIN box unmarked, because <c>D12</c> says a member
/// may have no credential at all. That is only truthful if a form the parent never touched can
/// actually be saved.
/// </description></item>
/// </list>
/// <para>
/// <b>What breaks if someone drops the <c>?</c>.</b> Everything still compiles, and the household
/// loses the ability to add a PIN-less member through the only screen that adds members — silently,
/// because the failure is a disabled button rather than an error. Measured by planting exactly that
/// mutation: five specs go red across <c>and_no_code_is_sent_at_all</c> and
/// <c>and_the_form_never_offered_a_code_box</c>, and the first of them reports
/// <c>Actual errors: The value is required.</c> — Arc's English in place of the household's
/// Norwegian, which is the defect in one line. Nothing downstream needs the non-null guarantee:
/// <see cref="Provide"/> asks <see cref="Identity.Pin.WasGiven(Pin?)"/>, which is null-tolerant by
/// design, and <see cref="Handle"/> never sees the raw value at all.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Administrator))]
public record Add(DisplayName Name, Avatar Avatar, MemberRole Role, [property: Cratis.Arc.Chronicle.Commands.NotAudited] Pin? Pin)
{
    /// <summary>
    /// Hashes the PIN before it reaches the event stream. A PIN is a credential, so the raw value
    /// must never be appended — only the verifier can ever be stored.
    /// </summary>
    /// <param name="hasher">Hashes the PIN.</param>
    /// <param name="administration">Enrolls the new member in the canonical household stream.</param>
    /// <returns>The new member and hash, or a canonical transition refusal.</returns>
    /// <remarks>
    /// An absent PIN is not hashed into an empty-string verifier — hashing <c>""</c> would produce a
    /// perfectly valid verifier that an empty submitted PIN then matches, which is a credential that
    /// looks like one and protects nothing. The unset verifier is the honest record of "there is
    /// nothing here to check".
    /// <para>
    /// Two absences reach here and both land on the same answer: the sentinel a form sends when the
    /// box was offered and left empty, and <see langword="null"/> when the key never arrived at all.
    /// <see cref="Identity.Pin.WasGiven(Pin?)"/> collapses them, which is why this runs unchanged
    /// now that the property is nullable.
    /// </para>
    /// </remarks>
    public async Task<Result<AddContext, ValidationResult>> Provide(
        IPinHasher hasher,
        IHouseholdAdministration administration)
    {
        var memberId = MemberId.New();
        var requiresPin = Identity.Pin.WasGiven(Pin);
        if (await administration.Adding(memberId, Role, requiresPin) is { } failure)
        {
            return failure;
        }

        var pinHash = requiresPin ? hasher.Hash(Pin!) : PinHash.NotSet;
        return new AddContext(memberId, pinHash);
    }

    /// <summary>
    /// Opens the member's own stream. Everything that later happens to this member — chores
    /// completed, experience gained, rewards paid — is appended to the id minted here.
    /// </summary>
    /// <param name="context">The new member and hashed PIN prepared with the canonical transition.</param>
    /// <returns>The new member id and the joining event.</returns>
    /// <remarks>
    /// This is the one place the verifier and the <c>RequiresPin</c> fact are decided together, so
    /// they cannot disagree: the flag is read off the hash the command was handed, never off the
    /// role and never off the raw payload.
    /// </remarks>
    public (MemberId, MemberJoinedHousehold) Handle(AddContext context) =>
        (context.MemberId, new MemberJoinedHousehold(
            Name,
            Avatar,
            Role,
            context.PinHash,
            context.PinHash != PinHash.NotSet,
            CredentialVersion: 1));
}

/// <summary>
/// Validates that a member can be added under the name, role and credential requested.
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

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.Add_RoleMustBeChosen);

        // Selects the whole command and null-checks inside Must, rather than the more readable
        // RuleFor(c => c.Pin.Value). A payload that omits the field leaves the concept null, and the
        // selector would dereference it — directly, or through the concept's implicit conversion to
        // string — throwing out of the validator instead of producing the validation error the
        // caller should have received. Analyzer ARC0013 names this exact shape.
        //
        // Only a Child may go without a code. A parent defines chores and settles money, and an
        // administrator can change everybody else's PIN, so a credential-less one turns the whole
        // household into a tap-to-become-an-administrator screen. D12 trades a child's credential
        // for a frictionless sign-in; it does not trade the household's.
        RuleFor(command => command)
            .Must(command => command.Role == MemberRole.Child || Pin.WasGiven(command.Pin))

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.Add_ParentMustHaveAPin);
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
            .On<MemberProfileChanged>(@event => @event.Name)
            .IgnoreCasing()

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.Add_NameMustBeUnique)
            .WithName(Name));
}

/// <summary>
/// Emitted when a person becomes part of the household.
/// </summary>
/// <remarks>
/// The first event on every member stream. "Joined" rather than "Created" or "Registered" because
/// the fact is about a person arriving in a family, not a row appearing in a table.
/// <para>
/// <b>Why <c>RequiresPin</c> is its own field rather than <c>PinHash != PinHash.NotSet</c>.</b> An
/// event property may never be nullable, so "no PIN" had to be either a separate event or a
/// non-null sentinel; the sentinel is what is used, and the flag is what makes it readable. An
/// empty verifier and a verifier that failed to project look identical to every future reader, and
/// "this member deliberately has no credential" is far too consequential a conclusion to draw from
/// a missing value. The hash records the credential; the flag records the household's decision.
/// <see cref="Add.Handle"/> is the only place either is minted, so the two cannot drift apart.
/// </para>
/// <para>
/// The flag defaults to requiring a code, and the direction is deliberate: an event constructed
/// without stating the requirement fails <i>closed</i>, asking for one rather than opening the
/// door. Every production path states it explicitly.
/// </para>
/// </remarks>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The picture the member signs in by.</param>
/// <param name="Role">What the member is allowed to do.</param>
/// <param name="PinHash">
/// The verifier for the member's sign-in PIN, or <see cref="PinHash.NotSet"/> when the member signs
/// in without one. Never the PIN itself.
/// </param>
/// <param name="RequiresPin">
/// Whether this member has to prove who they are before the app lets them in.
/// </param>
/// <param name="CredentialVersion">
/// The first credential generation. Every later PIN change advances it and invalidates old cookies.
/// </param>
[EventType]
public record MemberJoinedHousehold(
    DisplayName Name,
    Avatar Avatar,
    MemberRole Role,
    PinHash PinHash,
    bool RequiresPin = true,
    int CredentialVersion = 1);
