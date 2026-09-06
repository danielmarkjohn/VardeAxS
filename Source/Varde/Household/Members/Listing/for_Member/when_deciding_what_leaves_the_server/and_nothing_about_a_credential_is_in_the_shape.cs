#if DEBUG
using System.Reflection;

namespace Varde.Household.Members.Listing.for_Member.when_deciding_what_leaves_the_server;

/// <summary>
/// A structural gate on <see cref="Member"/>'s shape, not a unit test of behaviour.
/// </summary>
/// <remarks>
/// <see cref="Member.AllMembers"/> is <c>[AllowAnonymous]</c> — it has to be, or the sign-in picker
/// could not paint before anyone was signed in — so every property here is a property handed to
/// whoever can reach the app, unauthenticated. The requirement flag is the only credential-adjacent
/// thing allowed in it, and it is allowed only because it is a bare boolean about what to draw.
/// <para>
/// Pinning the whole property list rather than asserting the absence of a hash is deliberate: the
/// failure this guards against is somebody adding a field, and "assert nothing new appeared" is the
/// only assertion that can see that. A verifier, its length, or a masked form of it would all
/// arrive as a new name in this list, and the spec names the file that has to be edited to allow it.
/// </para>
/// </remarks>
public class and_nothing_about_a_credential_is_in_the_shape : Specification
{
    string[] _properties = null!;

    void Because() =>
        _properties = [.. typeof(Member)
            .GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Select(property => property.Name)
            .Order(StringComparer.Ordinal)];

    [Fact] void should_carry_these_and_only_these() =>
        Assert.Equal(["Avatar", "Id", "IsHere", "Name", "RequiresPin", "Role"], _properties);

    [Fact] void should_say_only_whether_a_keypad_is_needed_about_the_credential() =>
        Assert.Equal(typeof(bool), typeof(Member).GetProperty(nameof(Member.RequiresPin))!.PropertyType);
}
#endif
