#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code.given;

/// <summary>
/// A household and a fake hasher, with nobody acting and nobody seeded yet.
/// </summary>
/// <remarks>
/// ⚠ This was <c>an_administrator_changing_a_code</c> and pinned the caller here. The caller is now
/// what half these specs are about — a member changing her own code, a parent changing a child's, a
/// sibling refused — so it belongs in the leaf. What varies is what the spec is about, and hiding it
/// on a base makes the file unreadable on its own.
/// <para>
/// The member under change is seeded by each leaf for the same reason: their role is what the other
/// half is about, since a child may be left without a code and a parent may not.
/// </para>
/// </remarks>
// pi-lens-ignore: lsp:CS0246
public abstract class a_household_changing_a_code : Specification
{
    // pi-lens-ignore: lsp:CS0246
    protected CommandScenario<SetMemberPin> Scenario;
    protected CommandResult Result;

    void Establish()
    {
        // pi-lens-ignore: lsp:CS0246
        Scenario = new CommandScenario<SetMemberPin>();
        Scenario.Services.AddSingleton<IPinHasher>(new FakePinHasher());
        Scenario.Services.AddSingleton<IHouseholdAdministration>(new FakeHouseholdAdministration());
    }

    /// <summary>
    /// Puts a signed-in member behind the request.
    /// </summary>
    /// <param name="memberId">The member making the request.</param>
    /// <param name="role">The role they hold.</param>
    /// <remarks>
    /// ⚠ Always <c>AsMember</c>, never <c>AsRole</c>. <see cref="SetPinValidator"/> asks
    /// <see cref="IMemberSession"/> <i>who</i> is calling; <c>AsRole</c> only answers <i>what</i>
    /// they are, and leaves the session's member id unset — so a spec built that way is refused on
    /// the ownership rule before it reaches the rule it means to test, which for a rejection spec
    /// reads exactly like a spec that works.
    /// </remarks>
    protected void Acting(MemberId memberId, MemberRole role) => Scenario.AsMember(memberId, role);

    /// <summary>
    /// Puts the member whose code is being changed into the household.
    /// </summary>
    /// <param name="memberId">The member.</param>
    /// <param name="role">The role they hold, which is what the floor rule turns on.</param>
    protected void GivenMember(MemberId memberId, MemberRole role) =>
        Scenario.Given.ForEventSource(memberId).ReadModel(
            new Member(memberId, $"Somebody {memberId.Value:N}", "fox", role, role != MemberRole.Child));
}
#endif
