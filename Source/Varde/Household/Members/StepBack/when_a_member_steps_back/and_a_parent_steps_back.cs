#if DEBUG
using StepMemberBack = Varde.Household.Members.StepBack.StepBack;

namespace Varde.Household.Members.StepBack.when_a_member_steps_back;

// pi-lens-ignore: lsp:CS0246
public class and_a_parent_steps_back : given.a_household_stepping_somebody_back
{
    readonly MemberId _dad = MemberId.New();

    void Establish() => GivenMember(_dad, MemberRole.Parent);

    async Task Because() => Result = await Scenario.Execute(new StepMemberBack(_dad));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] async Task should_record_that_he_stepped_back() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberSteppedBack>(_dad);

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] async Task should_append_nothing_besides_stepping_back() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
