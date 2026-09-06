#if DEBUG
using ChangeProfile = Varde.Household.Members.SetProfile.SetProfile;

namespace Varde.Household.Members.SetProfile.when_changing_my_profile;

// pi-lens-ignore: lsp:CS0246
public class and_my_sibling_targets_mine : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oliver = MemberId.New();
    readonly CommandScenario<ChangeProfile> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_oliver, MemberRole.Child);

    async Task Because() =>
        _result = await _scenario.Validate(new ChangeProfile(_emily, "Em", "dragon"));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_change() => _result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_say_the_profile_is_not_theirs() =>
        _result.ShouldHaveValidationErrorFor(OwnProfileMessage());

    // pi-lens-ignore: lsp:CS0103
    static string OwnProfileMessage() => HouseholdMessages.SetProfile_MustBeOwnProfile;
}
#endif
