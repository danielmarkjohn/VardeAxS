#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Progression.Standing;

namespace Varde.Progression.Profile.for_MemberProfile.when_listing_the_household;

// pi-lens-ignore: lsp:CS0246
public class and_a_member_has_stepped_back : Specification
{
    readonly MemberId _here = MemberId.New();
    readonly MemberId _steppedBack = MemberId.New();

    // pi-lens-ignore: lsp:CS0103
    readonly IReadModels _readModels = Substitute.For<IReadModels>();

    IEnumerable<MemberProfile> _profiles = [];

    void Establish()
    {
        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<Member>().Returns(Task.FromResult<IEnumerable<Member>>(
        [
            new Member(_here, "Emily", "fox", MemberRole.Child, false, true),
            new Member(_steppedBack, "Oskar", "bear", MemberRole.Child, false, false),
        ]));

        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<MemberStanding>().Returns(Task.FromResult<IEnumerable<MemberStanding>>([]));

        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<MemberCompletionLog>().Returns(Task.FromResult<IEnumerable<MemberCompletionLog>>([]));

        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<MemberPreferences>().Returns(Task.FromResult<IEnumerable<MemberPreferences>>([]));
    }

    async Task Because() =>
        _profiles = await MemberProfile.Everyone(_readModels, new FakeHouseholdClock(new DateOnly(2026, 9, 6)));

    // pi-lens-ignore: lsp:CS0246
    [Fact] void should_only_show_the_member_who_is_here() =>

        // pi-lens-ignore: lsp:CS0103
        Assert.Equal(_here, Assert.Single(_profiles).MemberId);
}
#endif
