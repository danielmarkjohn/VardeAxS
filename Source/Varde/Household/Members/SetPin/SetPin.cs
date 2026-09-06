using Varde.Household.Members.Listing;
using Varde.Identity;

namespace Varde.Household.Members.SetPin;

/// <summary>A prepared credential change and its canonical generation.</summary>
/// <param name="PinHash">The new verifier, or the no-PIN sentinel.</param>
/// <param name="CredentialVersion">The generation every future cookie must match.</param>
public record SetPinContext(PinHash PinHash, int CredentialVersion);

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
/// ⚠ <b>Open to every member, with ownership decided by <see cref="SetPinValidator"/> rather than by
/// the role gate.</b> This was <c>Administrator</c> only, on the argument that setting somebody
/// else's credential is the most powerful thing the household screen can do — a parent can settle
/// money, but changing a code is how one member becomes another. That argument is about
/// <i>somebody else's</i> code and it was applied to <i>everybody's</i>, which made the credential's
/// own purpose unserviceable: the PIN exists so a sibling cannot claim someone else's chores, and a
/// child whose sibling has learned her code had no way to change it without finding an
/// administrator. <b>A code you cannot change is not that.</b>
/// </para>
/// <para>
/// So the shape is the one the rest of the app uses —
/// <c>session.Is(command.MemberId) || session.IsParent</c> — and the guard that matters is the one
/// that did <i>not</i> widen: a sibling still cannot set another member's code. That is a validator
/// rule rather than a role, because <c>[Roles]</c> answers "may a child do this at all" and can
/// never answer "to whom".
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
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record SetPin(MemberId MemberId, [property: Cratis.Arc.Chronicle.Commands.NotAudited] Pin? Pin)
{
    /// <summary>
    /// Hashes the new code before it reaches the event stream, exactly as joining does.
    /// </summary>
    /// <param name="hasher">Hashes the PIN.</param>
    /// <param name="administration">Serializes credential and role decisions.</param>
    /// <param name="session">Identifies the actor for the canonical ownership check.</param>
    /// <returns>The hashed PIN and canonical generation, or an authorization or credential-floor refusal.</returns>
    public async Task<Result<SetPinContext, ValidationResult>> Provide(
        IPinHasher hasher,
        IHouseholdAdministration administration,
        IMemberSession session)
    {
        var requiresPin = Identity.Pin.WasGiven(Pin);
        var result = await administration.SettingPin(MemberId, requiresPin, session.MemberId);
        if (result.TryGetError(out var failure))
        {
            return failure;
        }

        result.TryGetResult(out var credentialVersion);
        var pinHash = requiresPin ? hasher.Hash(Pin!) : PinHash.NotSet;
        return new SetPinContext(pinHash, credentialVersion);
    }

    /// <summary>
    /// Records either the new code or the removal of the old one.
    /// </summary>
    /// <param name="context">The hashed PIN and canonical credential generation.</param>
    /// <returns>The one event that says which of the two happened.</returns>
    /// <remarks>
    /// Two events rather than one carrying a "cleared" flag, because they are two different facts
    /// about the household — "Emily was given a code" and "Emily's code was taken off" — and a
    /// projection can only be told to blank a field by an event that means blanking. Returning
    /// <c>IEnumerable&lt;object&gt;</c> is what lets one handler choose between two event types;
    /// exactly one is ever appended.
    /// </remarks>
    public IEnumerable<object> Handle(SetPinContext context) =>
        context.PinHash == PinHash.NotSet
            ? [new MemberPinCleared(context.CredentialVersion)]
            : [new MemberPinSet(context.PinHash, context.CredentialVersion)];
}

/// <summary>
/// Validates that this member may change this code, and that the member is allowed to be left
/// without one.
/// </summary>
public class SetPinValidator : CommandValidator<SetPin>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="SetPinValidator"/> class.
    /// </summary>
    /// <param name="member">The member whose code is being changed, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    /// <remarks>
    /// Two rules about two different people, and keeping them apart is what makes either readable.
    /// The first is about the <b>caller</b>: whose code may this person change. The second is about
    /// the <b>member</b>: may this person be left without one at all.
    /// <para>
    /// ⚠ <b>The ownership rule is the one carrying the widening, so it is the one that has to be
    /// hard to get wrong.</b> The threat the PIN exists to answer is a sibling claiming someone
    /// else's chores, and a sibling who could reset the code would be that threat wearing a
    /// different hat. <see cref="IMemberSession"/> is the only thing consulted — the member id in
    /// the payload is the <i>target</i> of the change and never the authorization for it, so a
    /// request naming somebody else's id is exactly the request this refuses.
    /// </para>
    /// <para>
    /// The second rule turns on the member's own role, not the caller's — the same floor
    /// <c>Household/Members/Add</c> applies at joining time, and it has to be applied here too or
    /// the rule is one command away from being bypassed: add a parent with a code, then clear it.
    /// It therefore also refuses a parent clearing <i>her own</i> code, which is correct and is the
    /// only case the widening newly makes reachable.
    /// </para>
    /// <para>
    /// The role is read off the read model rather than off the payload. A role in a request body is
    /// a claim by the caller; the projection is the household's own record of who this person is.
    /// </para>
    /// </remarks>
    public SetPinValidator(Member member, IMemberSession session)
    {
        // Selects the whole command rather than command.MemberId so the two rules read the same way,
        // and because a payload that omits the id leaves the concept null — session.Is compares
        // records and answers false, where a selector reaching through the concept would throw out
        // of the validator before any rule ran. See analyzer ARC0013.
        // ⚠️ Deliberately NOT the house `session.Is(memberId) || session.IsParent` shape, and this is
        // the one place in the tree that departs from it. That disjunction would let a Parent set the
        // *Administrator's* code — measured on 2026-08-11, `isSuccess: true` — and this command's own
        // remarks say why that matters: changing a code is how one member becomes another. A Parent
        // who can rewrite the Administrator's credential can sign in as them, so the wider shape is a
        // privilege escalation wearing a convenience.
        //
        // The ruling that opened this command up says "a member may change their own PIN, and a
        // parent may set a *child's*". The prose was right and the shape named beside it was wider
        // than the prose; the prose wins. Three admitted callers, each for its own reason:
        //
        //   own            — the whole point of the change: a code you cannot change is not a
        //                    credential, it is a fact about you somebody else owns.
        //   Administrator  — "who lives here" is theirs, and recovering a household nobody can sign
        //                    in to has to be possible.
        //   Parent → Child — the help a young child actually needs, and the only widening that does
        //                    not cross a role upwards.
        //
        // A Parent aiming at another Parent or at the Administrator is refused, which is exactly the
        // guarantee that existed before this command was opened up at all.
        RuleFor(command => command)
            .Must(command =>
                session.Is(command.MemberId)
                || session.Role == MemberRole.Administrator
                || (session.IsParent && member.Role == MemberRole.Child))

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => HouseholdMessages.SetPin_MustBeOwnCode);

        // Selects the whole command and null-checks inside Must, rather than the more readable
        // RuleFor(c => c.Pin.Value). A payload that omits the field leaves the concept null and the
        // selector would dereference it before any rule runs, throwing out of the validator instead
        // of producing the validation error the caller should have received — analyzer ARC0013.
        RuleFor(command => command)
            .Must(command => member.Role == MemberRole.Child || Pin.WasGiven(command.Pin))

            // pi-lens-ignore: lsp:CS0103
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
/// <param name="CredentialVersion">The credential generation invalidating earlier cookies.</param>
[EventType]
public record MemberPinSet(PinHash PinHash, int CredentialVersion = 1);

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
/// <param name="CredentialVersion">The credential generation invalidating earlier cookies.</param>
[EventType]
public record MemberPinCleared(int CredentialVersion = 1);
