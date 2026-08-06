#if DEBUG
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member;

public class and_nobody_else_goes_by_that_name : given.an_administrator_adding_a_member
{
    readonly DisplayName _name = $"Emily {Guid.NewGuid():N}";

    async Task Because() => Result = await Scenario.Execute(
        new AddMember(_name, "fox", MemberRole.Child, "1234"));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_open_the_members_stream_with_a_hashed_pin() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberJoinedHousehold>(
            @event =>
                @event.Name == _name &&
                @event.Avatar.Value == "fox" &&
                @event.Role == MemberRole.Child &&
                @event.PinHash.Value == "hashed:1234" &&
                @event.RequiresPin);

    [Fact] async Task should_append_nothing_besides_the_joining() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
