#if DEBUG
namespace Varde.Notifications.Preferences.for_MemberNotificationPreferencesForMemberParameters.when_arc_looks_for_the_arguments_model;

// ⚠️ The one gate against this guard unwiring itself in silence. See the sibling file under
// Inbox/for_MemberInboxForMemberParameters for the full mechanism.
//
// Household/Members/Preferences publishes a query with the same method name against a read model with
// a similar one, which is exactly why Arc's prefixed form is the one to use: the bare
// ForMemberParameters would be ambiguous across the assembly, and the fallback resolution order means
// an ambiguity does not fail — it binds something, possibly the wrong module's.
public class and_nothing_has_drifted_from_the_convention : Specification
{
    static IEnumerable<System.Reflection.ParameterInfo> Arguments() =>
        typeof(MemberNotificationPreferences)
            .GetMethod(nameof(MemberNotificationPreferences.ForMember))!
            .GetParameters()
            .Where(parameter => !parameter.ParameterType.IsInterface);

    [Fact] void should_be_named_the_way_arc_goes_looking_for_it() =>
        Assert.Equal(
            $"{nameof(MemberNotificationPreferences)}{nameof(MemberNotificationPreferences.ForMember)}Parameters",
            nameof(MemberNotificationPreferencesForMemberParameters));

    [Fact] void should_carry_a_property_for_every_argument_the_query_declares() =>
        Assert.All(
            Arguments(),
            argument => Assert.Contains(
                typeof(MemberNotificationPreferencesForMemberParameters).GetProperties(),
                property =>
                    string.Equals(property.Name, argument.Name, StringComparison.OrdinalIgnoreCase) &&
                    property.PropertyType == argument.ParameterType));

    [Fact] void should_have_found_an_argument_to_check_at_all() => Assert.NotEmpty(Arguments());

    [Fact] void should_be_the_type_the_validator_guards() =>
        Assert.Equal(
            typeof(QueryValidator<MemberNotificationPreferencesForMemberParameters>),
            typeof(MemberNotificationPreferencesForMemberValidator).BaseType);
}
#endif
