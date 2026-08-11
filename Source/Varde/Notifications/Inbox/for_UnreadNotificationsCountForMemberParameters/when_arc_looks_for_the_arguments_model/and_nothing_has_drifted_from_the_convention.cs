#if DEBUG
namespace Varde.Notifications.Inbox.for_UnreadNotificationsCountForMemberParameters.when_arc_looks_for_the_arguments_model;

// ⚠️ The one gate against the badge's guard unwiring itself in silence. See the sibling file under
// for_MemberInboxForMemberParameters for the full mechanism.
//
// This one carries an extra hazard of its own: the query is called CountForMember rather than
// ForMember, and only because MemberInbox in this same namespace already publishes a ForMember. So
// the name Arc goes looking for here is UnreadNotificationsCountForMemberParameters — and "tidying"
// the query back to ForMember, which reads better and which the proxy generator would reject for its
// own unrelated reason, would also unbind this.
public class and_nothing_has_drifted_from_the_convention : Specification
{
    static IEnumerable<System.Reflection.ParameterInfo> Arguments() =>
        typeof(UnreadNotifications)
            .GetMethod(nameof(UnreadNotifications.CountForMember))!
            .GetParameters()
            .Where(parameter => !parameter.ParameterType.IsInterface);

    [Fact] void should_be_named_the_way_arc_goes_looking_for_it() =>
        Assert.Equal(
            $"{nameof(UnreadNotifications)}{nameof(UnreadNotifications.CountForMember)}Parameters",
            nameof(UnreadNotificationsCountForMemberParameters));

    [Fact] void should_carry_a_property_for_every_argument_the_query_declares() =>
        Assert.All(
            Arguments(),
            argument => Assert.Contains(
                typeof(UnreadNotificationsCountForMemberParameters).GetProperties(),
                property =>
                    string.Equals(property.Name, argument.Name, StringComparison.OrdinalIgnoreCase) &&
                    property.PropertyType == argument.ParameterType));

    [Fact] void should_have_found_an_argument_to_check_at_all() => Assert.NotEmpty(Arguments());

    [Fact] void should_be_the_type_the_validator_guards() =>
        Assert.Equal(
            typeof(QueryValidator<UnreadNotificationsCountForMemberParameters>),
            typeof(UnreadNotificationsCountForMemberValidator).BaseType);
}
#endif
