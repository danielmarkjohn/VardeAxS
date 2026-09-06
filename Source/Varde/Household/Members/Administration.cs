using Cratis.Chronicle.Events;
using Cratis.Chronicle.EventSequences;
using Cratis.Chronicle.EventSequences.Concurrency;
using Varde.Household.Members.Listing;

namespace Varde.Household.Members;

/// <summary>Reads the complete household roster for rules that span member streams.</summary>
public interface IHouseholdRoster
{
    /// <summary>Gets every member, including people who have stepped back.</summary>
    /// <returns>The complete roster.</returns>
    Task<IEnumerable<Member>> All();
}

/// <summary>Serializes every role and presence transition through one canonical household stream.</summary>
public interface IHouseholdAdministration
{
    /// <summary>Records a member joining the canonical roster.</summary>
    /// <param name="memberId">The member joining.</param>
    /// <param name="role">The role they join with.</param>
    /// <param name="requiresPin">Whether they must prove who they are at sign-in.</param>
    /// <returns>A refusal, or null when the transition was enrolled.</returns>
    Task<ValidationResult?> Adding(MemberId memberId, MemberRole role, bool requiresPin);

    /// <summary>Checks and records a role change.</summary>
    /// <param name="memberId">The member whose role is changing.</param>
    /// <param name="role">The new role.</param>
    /// <returns>A refusal, or null when the transition was enrolled.</returns>
    Task<ValidationResult?> ChangingRole(MemberId memberId, MemberRole role);

    /// <summary>Checks and records a member stepping back.</summary>
    /// <param name="memberId">The member stepping back.</param>
    /// <returns>A refusal, or null when the transition was enrolled.</returns>
    Task<ValidationResult?> SteppingBack(MemberId memberId);

    /// <summary>Checks and records a member returning.</summary>
    /// <param name="memberId">The member returning.</param>
    /// <returns>A refusal, or null when the transition was enrolled.</returns>
    Task<ValidationResult?> Rejoining(MemberId memberId);

    /// <summary>Checks and records a member's credential requirement.</summary>
    /// <param name="memberId">The member whose PIN is changing.</param>
    /// <param name="requiresPin">Whether the new credential exists.</param>
    /// <param name="actor">The member making the change.</param>
    /// <returns>The new credential version, or a refusal.</returns>
    Task<Result<int, ValidationResult>> SettingPin(MemberId memberId, bool requiresPin, MemberId actor);

    /// <summary>Reads one member's canonical role and presence.</summary>
    /// <param name="memberId">The member to read.</param>
    /// <returns>The canonical member, or null when they do not exist.</returns>
    Task<AdministrationMember?> Current(MemberId memberId);
}

/// <summary>Reads the household roster from its projected members.</summary>
/// <param name="readModels">Reads the member projection.</param>
public class HouseholdRoster(IReadModels readModels) : IHouseholdRoster
{
    /// <inheritdoc/>
    public Task<IEnumerable<Member>> All() => readModels.GetInstances<Member>();
}

/// <summary>
/// Canonical command-side roster and concurrency boundary for household administration.
/// </summary>
/// <param name="eventLog">Reads and transactionally appends the administration stream.</param>
/// <param name="roster">Seeds the stream when an existing pre-deployment store first reaches it.</param>
/// <remarks>
/// Member facts stay on each person's stream. Before one is returned by its command, this service
/// enrolls a matching coordination fact on <see cref="Stream"/> with the exact revision read while
/// making the decision. Arc 22.10.4 commits both appends in one command transaction. Two removals that
/// read the same roster therefore contend on one revision: one commits, the other writes neither
/// fact and returns Chronicle's concurrency result.
/// <para>
/// An absent stream is initialized from the complete member projection inside the same
/// expected-empty append. That path exists only for stores created before this boundary; new stores
/// write it with their first Add. Deployments must not run an older writer concurrently during that
/// one-time initialization. Varde has no production data at the time this shape lands.
/// </para>
/// </remarks>
public sealed class HouseholdAdministration(IEventLog eventLog, IHouseholdRoster roster) : IHouseholdAdministration
{
    /// <summary>The one server-chosen event source every household administration command contends on.</summary>
    public static readonly EventSourceId Stream = "varde-household-administration";

    /// <inheritdoc/>
    public async Task<ValidationResult?> Adding(
        MemberId memberId,
        MemberRole role,
        bool requiresPin)
    {
        var context = await Load();
        context.State.Add(memberId, role, requiresPin);
        await Enroll(context, new AdministrationMemberAdded(memberId, role, requiresPin));
        return null;
    }

    /// <inheritdoc/>
    public async Task<ValidationResult?> ChangingRole(MemberId memberId, MemberRole role)
    {
        var context = await Load();
        if (!context.State.TryGet(memberId, out var member) || !member.IsHere)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.SetRole_MemberMustBeHere);
        }

        if (role == MemberRole.None)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.SetRole_RoleMustBeChosen);
        }

        if (member.Role == role)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.SetRole_AlreadyThatRole);
        }

        if (role != MemberRole.Child && !member.RequiresPin)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.SetRole_ParentMustHaveAPin);
        }

        if (member.Role == MemberRole.Administrator &&
            role != MemberRole.Administrator &&
            context.State.WouldLeaveNobody(memberId))
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.SetRole_LastAdministratorMustStay);
        }

        context.State.ChangeRole(memberId, role);
        await Enroll(context, new AdministrationMemberRoleChanged(memberId, role));
        return null;
    }

    /// <inheritdoc/>
    public async Task<ValidationResult?> SteppingBack(MemberId memberId)
    {
        var context = await Load();
        if (!context.State.TryGet(memberId, out var member) || !member.IsHere)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.StepBack_AlreadySteppedBack);
        }

        if (member.Role == MemberRole.Administrator && context.State.WouldLeaveNobody(memberId))
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.StepBack_LastAdministratorMustStay);
        }

        context.State.StepBack(memberId);
        await Enroll(context, new AdministrationMemberSteppedBack(memberId));
        return null;
    }

    /// <inheritdoc/>
    public async Task<ValidationResult?> Rejoining(MemberId memberId)
    {
        var context = await Load();
        if (!context.State.TryGet(memberId, out var member) || member.IsHere)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.Rejoin_StillHere);
        }

        context.State.Rejoin(memberId);
        await Enroll(context, new AdministrationMemberRejoined(memberId));
        return null;
    }

    /// <inheritdoc/>
    public async Task<Result<int, ValidationResult>> SettingPin(
        MemberId memberId,
        bool requiresPin,
        MemberId actor)
    {
        var context = await Load();
        if (!context.State.TryGet(memberId, out var member) || !member.IsHere ||
            !context.State.MaySetPin(actor, memberId))
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.SetPin_MustBeOwnCode);
        }

        if (member.Role != MemberRole.Child && !requiresPin)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(HouseholdMessages.SetPin_ParentMustHaveAPin);
        }

        var credentialVersion = checked(member.CredentialVersion + 1);
        context.State.SetPin(memberId, requiresPin, credentialVersion);
        await Enroll(
            context,
            new AdministrationMemberPinRequirementChanged(
                memberId,
                requiresPin,
                credentialVersion));
        return credentialVersion;
    }

    /// <inheritdoc/>
    public async Task<AdministrationMember?> Current(MemberId memberId)
    {
        var context = await Load();
        return context.State.TryGet(memberId, out var member) ? member : null;
    }

    async Task<AdministrationContext> Load()
    {
        var history = await eventLog.GetFromSequenceNumber(EventSequenceNumber.First, Stream);
        if (history.Count == 0)
        {
            var members = (await roster.All())
                .Select(member => new AdministrationMember(
                    member.Id,
                    member.Role,
                    member.IsHere,
                    member.RequiresPin,
                    CredentialVersion: 1))
                .ToArray();
            return new AdministrationContext(
                new AdministrationState(members),
                EventSequenceNumber.BeforeFirst,
                [new HouseholdAdministrationInitialized(members)]);
        }

        var state = new AdministrationState([]);
        foreach (var appended in history)
        {
            state.Apply(appended.Content);
        }

        return new AdministrationContext(state, history[^1].Context.SequenceNumber, []);
    }

    async Task Enroll(AdministrationContext context, object @event)
    {
        context.Events.Add(@event);
        await eventLog.Transactional.AppendMany(
            Stream,
            context.Events,
            concurrencyScope: new ConcurrencyScope(context.ExpectedRevision, Stream));
    }

    sealed record AdministrationContext(
        AdministrationState State,
        EventSequenceNumber ExpectedRevision,
        List<object> Events);

    sealed class AdministrationState(IEnumerable<AdministrationMember> members)
    {
        readonly Dictionary<MemberId, AdministrationMember> _members =
            members.ToDictionary(member => member.MemberId);

        public bool TryGet(MemberId memberId, out AdministrationMember member) =>
            _members.TryGetValue(memberId, out member!);

        public bool WouldLeaveNobody(MemberId leaving) =>
            !_members.Values.Any(member =>
                member.MemberId != leaving &&
                member.IsHere &&
                member.Role == MemberRole.Administrator);

        public void Add(
            MemberId memberId,
            MemberRole role,
            bool requiresPin,
            int credentialVersion = 1) =>
            _members.Add(
                memberId,
                new AdministrationMember(
                    memberId,
                    role,
                    true,
                    requiresPin,
                    credentialVersion));

        public void ChangeRole(MemberId memberId, MemberRole role) =>
            _members[memberId] = _members[memberId] with { Role = role };

        public void StepBack(MemberId memberId) =>
            _members[memberId] = _members[memberId] with { IsHere = false };

        public void Rejoin(MemberId memberId) =>
            _members[memberId] = _members[memberId] with { IsHere = true };

        public void SetPin(MemberId memberId, bool requiresPin, int credentialVersion) =>
            _members[memberId] = _members[memberId] with
            {
                RequiresPin = requiresPin,
                CredentialVersion = credentialVersion,
            };

        public bool MaySetPin(MemberId actor, MemberId target)
        {
            if (!_members.TryGetValue(actor, out var acting) || !acting.IsHere)
            {
                return false;
            }

            return actor == target ||
                   acting.Role == MemberRole.Administrator ||
                   (acting.Role == MemberRole.Parent && _members[target].Role == MemberRole.Child);
        }

        public void Apply(object @event)
        {
            switch (@event)
            {
                case HouseholdAdministrationInitialized initialized:
                    foreach (var member in initialized.Members)
                    {
                        _members[member.MemberId] = member;
                    }
                    break;
                case AdministrationMemberAdded added:
                    Add(
                        added.MemberId,
                        added.Role,
                        added.RequiresPin,
                        added.CredentialVersion);
                    break;
                case AdministrationMemberRoleChanged changed:
                    ChangeRole(changed.MemberId, changed.Role);
                    break;
                case AdministrationMemberSteppedBack steppedBack:
                    StepBack(steppedBack.MemberId);
                    break;
                case AdministrationMemberRejoined rejoined:
                    Rejoin(rejoined.MemberId);
                    break;
                case AdministrationMemberPinRequirementChanged pinChanged:
                    SetPin(
                        pinChanged.MemberId,
                        pinChanged.RequiresPin,
                        pinChanged.CredentialVersion);
                    break;
                default:
                    throw new InvalidOperationException(
                        $"The household administration stream contains unsupported event '{@event.GetType().FullName}'.");
            }
        }
    }
}

/// <summary>One member's canonical command-side role and presence.</summary>
/// <param name="MemberId">The member.</param>
/// <param name="Role">Their current role.</param>
/// <param name="IsHere">Whether they are on active household surfaces.</param>
/// <param name="RequiresPin">Whether sign-in requires a credential.</param>
/// <param name="CredentialVersion">The credential generation every cookie must match.</param>
public record AdministrationMember(
    MemberId MemberId,
    MemberRole Role,
    bool IsHere,
    bool RequiresPin,
    int CredentialVersion = 1);

/// <summary>Opens the canonical administration stream from an existing roster.</summary>
/// <param name="Members">The complete roster at initialization.</param>
[EventType]
public record HouseholdAdministrationInitialized(IEnumerable<AdministrationMember> Members);

/// <summary>Adds one member to the canonical administration roster.</summary>
/// <param name="MemberId">The member.</param>
/// <param name="Role">Their role.</param>
/// <param name="RequiresPin">Whether sign-in requires a credential.</param>
/// <param name="CredentialVersion">The member's initial credential generation.</param>
[EventType]
public record AdministrationMemberAdded(
    MemberId MemberId,
    MemberRole Role,
    bool RequiresPin,
    int CredentialVersion = 1);

/// <summary>Changes one member's role in the canonical administration roster.</summary>
/// <param name="MemberId">The member.</param>
/// <param name="Role">Their new role.</param>
[EventType]
public record AdministrationMemberRoleChanged(MemberId MemberId, MemberRole Role);

/// <summary>Marks one member away in the canonical administration roster.</summary>
/// <param name="MemberId">The member.</param>
[EventType]
public record AdministrationMemberSteppedBack(MemberId MemberId);

/// <summary>Marks one member present again in the canonical administration roster.</summary>
/// <param name="MemberId">The member.</param>
[EventType]
public record AdministrationMemberRejoined(MemberId MemberId);

/// <summary>Changes one member's credential requirement in the canonical administration roster.</summary>
/// <param name="MemberId">The member.</param>
/// <param name="RequiresPin">Whether sign-in requires a credential.</param>
/// <param name="CredentialVersion">The new credential generation.</param>
[EventType]
public record AdministrationMemberPinRequirementChanged(
    MemberId MemberId,
    bool RequiresPin,
    int CredentialVersion = 1);

/// <summary>
/// Rules that keep somebody able to administer the household.
/// </summary>
public static class Administration
{
    /// <summary>
    /// Whether taking one present administrator out of that role would leave nobody else in it.
    /// </summary>
    /// <param name="members">Every member, including people who have stepped back.</param>
    /// <param name="leaving">The administrator whose role or presence is changing.</param>
    /// <returns>True when no other present administrator remains.</returns>
    /// <remarks>
    /// Present administrators only. Somebody who has stepped back cannot keep the household open for
    /// the people still using it. Validators use this projected-roster check for an immediate localized
    /// refusal. <see cref="HouseholdAdministration"/> repeats the decision against canonical event
    /// history and serializes every accepted transition through one exact stream revision; that second
    /// boundary closes the cross-member race this helper alone cannot.
    /// </remarks>
    public static bool WouldLeaveNobody(IEnumerable<Member> members, MemberId leaving) =>
        !members.Any(member =>
            member.Id != leaving &&

            // pi-lens-ignore: lsp:CS1061
            member.IsHere &&
            member.Role == MemberRole.Administrator);
}
