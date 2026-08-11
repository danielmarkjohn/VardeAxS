#if DEBUG
using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// A second child arrives and the first one now wants her own board to herself — the change
/// <c>D4</c> said would one day be wanted, made without a migration.
/// </summary>
public class and_a_child_is_given_one : given.a_household_changing_a_code
{
    readonly MemberId _administrator = MemberId.New();
    readonly MemberId _emily = MemberId.New();

    void Establish()
    {
        Acting(_administrator, MemberRole.Administrator);
        GivenMember(_emily, MemberRole.Child);
    }

    async Task Because() => Result = await Scenario.Execute(new SetMemberPin(_emily, "1234"));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_verifier_and_never_the_code() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberPinSet>(
            _emily,
            @event => @event.PinHash.Value == "hashed:1234");

    [Fact] async Task should_append_nothing_besides_the_new_code() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
