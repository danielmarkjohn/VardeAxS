#if DEBUG
using ChangeRole = Varde.Household.Members.SetRole.SetRole;

namespace Varde.Household.Members.SetRole.when_setting_a_role;

// pi-lens-ignore: lsp:CS0246
public class and_a_child_becomes_a_parent : given.a_household_setting_a_role
{
    readonly MemberId _emily = MemberId.New();

    void Establish() => GivenMember(_emily, MemberRole.Child);

    async Task Because() => Result = await Scenario.Execute(new ChangeRole(_emily, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] async Task should_record_her_new_authority() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberRoleChanged>(
            _emily,
            @event => @event.Role == MemberRole.Parent);

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] async Task should_append_nothing_besides_the_role_change() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
