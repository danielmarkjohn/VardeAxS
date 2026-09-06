#if DEBUG
using Varde.Household.Members.Listing;

namespace Varde.Household.Members.for_HouseholdAdministration.when_the_stream_does_not_exist;

// pi-lens-ignore: lsp:CS0246
public class and_a_member_is_added : given.a_canonical_household
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _emily = MemberId.New();
    ValidationResult? _failure;

    void Establish() => GivenRoster(
        new Member(_mum, "Mamma", "owl", MemberRole.Administrator, true, true));

    async Task Because() =>
        _failure = await Administration.Adding(_emily, MemberRole.Child, false);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_accept_the_addition() => Assert.Null(_failure);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_initialize_and_add_in_one_enrollment() => Assert.Collection(
        Enrolled().Events,
        @event => Assert.IsType<HouseholdAdministrationInitialized>(@event),
        @event => Assert.Equal(_emily, Assert.IsType<AdministrationMemberAdded>(@event).MemberId));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_expect_the_stream_to_still_be_empty() => Assert.True(Enrolled().ConcurrencyScope.ExpectsNoMatchingEvent);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_narrow_the_scope_to_the_canonical_source() => Assert.Equal(HouseholdAdministration.Stream, Enrolled().ConcurrencyScope.EventSourceId);
}
#endif
