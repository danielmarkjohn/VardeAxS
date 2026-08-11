#if DEBUG
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// Emily's sister has watched her type it, so Emily picks a new one.
/// </summary>
/// <remarks>
/// The whole reason the code exists is that a sibling should not be able to claim someone else's
/// chores, and until this was allowed the answer to a sibling learning it was "find an
/// administrator". A code you cannot change is not the thing the household was promised.
/// </remarks>
public class and_she_changes_her_own : given.a_household_changing_a_code
{
    readonly MemberId _emily = MemberId.New();

    void Establish()
    {
        Acting(_emily, MemberRole.Child);
        GivenMember(_emily, MemberRole.Child);
    }

    async Task Because() => Result = await Scenario.Execute(new SetMemberPin(_emily, "4321"));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_verifier_and_never_the_code() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberPinSet>(
            _emily,
            @event => @event.PinHash.Value == "hashed:4321");

    [Fact] async Task should_append_nothing_besides_the_new_code() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
