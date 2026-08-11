#if DEBUG
namespace Varde.Household.Members.Preferences.for_MemberPreferencesForMemberParameters.when_arc_looks_for_the_arguments_model;

// ⚠️ The one gate against this guard unwiring itself in silence.
//
// Arc binds a query's validator by NAME: it looks for {ReadModel}{Query}Parameters, then
// {Query}Parameters, and takes the first type that also has a public property of matching name and
// type for every argument the query declares. When nothing matches it does not complain — it falls
// back to validating each argument on its own, which runs the concept validators and NOT the
// ownership rule. So renaming the query method, the read model, or the single property on the
// parameters record would leave a Child able to read a parent's settings again, with the build
// green, every other spec green, and this file the only thing that notices.
//
// This cannot prove Arc actually binds it — only a signed-in HTTP request can, and one was made.
// What it pins is the convention the binding depends on, which is the half that rots.
public class and_nothing_has_drifted_from_the_convention : Specification
{
    // Injected dependencies are excluded from the argument set Arc matches against, and an interface
    // is what every one of them is here. MemberId, the only real argument, is a record.
    static IEnumerable<System.Reflection.ParameterInfo> Arguments() =>
        typeof(MemberPreferences)
            .GetMethod(nameof(MemberPreferences.ForMember))!
            .GetParameters()
            .Where(parameter => !parameter.ParameterType.IsInterface);

    [Fact] void should_be_named_the_way_arc_goes_looking_for_it() =>
        Assert.Equal(
            $"{nameof(MemberPreferences)}{nameof(MemberPreferences.ForMember)}Parameters",
            nameof(MemberPreferencesForMemberParameters));

    [Fact] void should_carry_a_property_for_every_argument_the_query_declares() =>
        Assert.All(
            Arguments(),
            argument => Assert.Contains(
                typeof(MemberPreferencesForMemberParameters).GetProperties(),
                property =>
                    string.Equals(property.Name, argument.Name, StringComparison.OrdinalIgnoreCase) &&
                    property.PropertyType == argument.ParameterType));

    // If this ever reads zero the spec above passes vacuously — "covers every argument" is true of an
    // empty set, which is the same hole Arc's own resolver guards against by refusing to bind a
    // parameterless query.
    [Fact] void should_have_found_an_argument_to_check_at_all() => Assert.NotEmpty(Arguments());

    // The validator has to be declared against the parameters type and no other, or it is never the
    // model Arc materializes.
    [Fact] void should_be_the_type_the_validator_guards() =>
        Assert.Equal(
            typeof(QueryValidator<MemberPreferencesForMemberParameters>),
            typeof(MemberPreferencesForMemberValidator).BaseType);
}
#endif
