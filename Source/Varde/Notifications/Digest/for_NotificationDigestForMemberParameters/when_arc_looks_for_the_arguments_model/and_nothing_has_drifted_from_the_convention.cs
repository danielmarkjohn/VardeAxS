#if DEBUG
using Varde.Notifications.Digest;

namespace Varde.Notifications.Digest.for_NotificationDigestForMemberParameters.when_arc_looks_for_the_arguments_model;

// ⚠️ The one gate against this guard unwiring itself in silence. See the sibling file under
// Inbox/for_MemberInboxForMemberParameters for the full mechanism.
//
// This is the route the inbox screen actually calls, so of the three inbox-shaped guards this is the
// one whose unbinding a household would feel — and it would feel it as nothing at all, because an
// unbound validator refuses nobody and the screen keeps working perfectly for everyone.
public class and_nothing_has_drifted_from_the_convention : Specification
{
    static IEnumerable<System.Reflection.ParameterInfo> Arguments() =>
        typeof(NotificationDigest)
            .GetMethod(nameof(NotificationDigest.ForMember))!
            .GetParameters()
            .Where(parameter => !parameter.ParameterType.IsInterface);

    [Fact] void should_be_named_the_way_arc_goes_looking_for_it() =>
        Assert.Equal(
            $"{nameof(NotificationDigest)}{nameof(NotificationDigest.ForMember)}Parameters",
            nameof(NotificationDigestForMemberParameters));

    [Fact] void should_carry_a_property_for_every_argument_the_query_declares() =>
        Assert.All(
            Arguments(),
            argument => Assert.Contains(
                typeof(NotificationDigestForMemberParameters).GetProperties(),
                property =>
                    string.Equals(property.Name, argument.Name, StringComparison.OrdinalIgnoreCase) &&
                    property.PropertyType == argument.ParameterType));

    [Fact] void should_have_found_an_argument_to_check_at_all() => Assert.NotEmpty(Arguments());

    [Fact] void should_be_the_type_the_validator_guards() =>
        Assert.Equal(
            typeof(QueryValidator<NotificationDigestForMemberParameters>),
            typeof(NotificationDigestForMemberValidator).BaseType);
}
#endif
