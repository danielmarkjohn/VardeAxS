namespace Varde.Household;

/// <summary>
/// What a household member is allowed to do.
/// </summary>
/// <remarks>
/// Deliberately not an age or a birthday. The distinction the app enforces is authority — who can
/// define chores and hand out money — and that is a role, not a number of years. A teenager can be
/// promoted to <see cref="Parent"/> without the model learning about adolescence.
/// </remarks>
public enum MemberRole
{
    /// <summary>Unset — never a valid role for a member that exists.</summary>
    None = 0,

    /// <summary>
    /// Can do chores, earn experience and earn rewards. Cannot define chores, verify anyone else's
    /// work, or pay anything out.
    /// </summary>
    Child = 1,

    /// <summary>
    /// Everything a <see cref="Child"/> can do, plus defining and assigning chores, and settling
    /// rewards. Parents do chores too — that is the point of a family board.
    /// </summary>
    Parent = 2,

    /// <summary>
    /// A <see cref="Parent"/> who additionally manages the household itself: adding members,
    /// changing roles and PINs, and taking somebody off or putting them back on the active surfaces.
    /// At least one present member must hold this role. The command validators provide the ordinary
    /// localized refusal; <c>HouseholdAdministration</c> serializes every accepted role and presence
    /// transition through one exact Chronicle stream revision, so simultaneous cross-member changes
    /// cannot remove the final administrator.
    /// </summary>
    Administrator = 3,
}
