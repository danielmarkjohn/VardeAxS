#if DEBUG
using ChangeProfile = Varde.Household.Members.SetProfile.SetProfile;

namespace Varde.Household.Members.SetProfile.when_changing_my_profile;

// pi-lens-ignore: lsp:CS0246
public class and_i_choose_a_new_name_and_picture : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<ChangeProfile> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child);

    async Task Because() =>
        _result = await _scenario.Execute(new ChangeProfile(_emily, "Em", "dragon"));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_change_my_one_existing_identity() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MemberProfileChanged>(
            _emily,
            changed => changed.Name.Value == "Em" && changed.Avatar.Value == "dragon");

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_append_nothing_besides_the_change() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
