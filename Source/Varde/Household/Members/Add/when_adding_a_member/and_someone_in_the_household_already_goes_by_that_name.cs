#if DEBUG
namespace Varde.Household.Members.Add.when_adding_a_member;

public class and_someone_in_the_household_already_goes_by_that_name : Specification
{
    readonly DisplayName _name = $"Emily {Guid.NewGuid():N}";
    readonly EventScenario _scenario = new();
    AppendResult _result = null!;

    async Task Establish() =>
        await _scenario.Given
            .ForEventSource(MemberId.New())
            .Events(new MemberJoinedHousehold(_name, "fox", MemberRole.Child, "hashed:1234"));

    async Task Because() =>
        _result = await _scenario.EventSequence.Append(
            MemberId.New(),
            new MemberJoinedHousehold(_name, "astronaut", MemberRole.Parent, "hashed:4321"));

    [Fact] void should_violate_the_unique_member_name_constraint() =>
        _result.ShouldHaveConstraintViolationFor(UniqueMemberNameConstraint.Name);
}
#endif
