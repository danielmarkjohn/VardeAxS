#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code.given;

/// <summary>
/// An administrator, a fake hasher, and nobody in the household yet.
/// </summary>
/// <remarks>
/// The member under change is seeded by each leaf rather than here, because their role is what
/// every spec in this folder is about — a child may be left without a code, a parent may not.
/// </remarks>
public abstract class an_administrator_changing_a_code : Specification
{
    protected CommandScenario<SetMemberPin> Scenario;
    protected CommandResult Result;

    void Establish()
    {
        Scenario = new CommandScenario<SetMemberPin>().AsRole(MemberRole.Administrator);
        Scenario.Services.AddSingleton<IPinHasher>(new FakePinHasher());
    }

    /// <summary>
    /// Puts the member whose code is being changed into the household.
    /// </summary>
    /// <param name="memberId">The member.</param>
    /// <param name="role">The role they hold, which is what the rule turns on.</param>
    protected void GivenMember(MemberId memberId, MemberRole role) =>
        Scenario.Given.ForEventSource(memberId).ReadModel(
            new Member(memberId, $"Somebody {memberId.Value:N}", "fox", role, role != MemberRole.Child));
}
#endif
