#if DEBUG
namespace Varde.Household.Bootstrap.when_bootstrapping_a_household;

/// <summary>
/// The case the whole feature exists for: a brand-new event store on the evening the tablet goes up.
/// </summary>
public class and_nobody_has_joined_yet : given.a_household_being_bootstrapped
{
    async Task Because() => await Run();

    [Fact] void should_add_exactly_one_member() => Assert.Single(Executed);

    [Fact] void should_add_the_configured_person() =>
        Assert.Equal(ConfiguredName, AddedMember()!.Name.Value);

    [Fact] void should_make_them_an_administrator() =>
        Assert.Equal(MemberRole.Administrator, AddedMember()!.Role);

    [Fact] void should_give_them_the_code_the_deployment_configured() =>
        Assert.Equal(ConfiguredPin, AddedMember()!.Pin.Value);

    // Not decoration: AvatarValidator refuses an empty key, so a bootstrap that left this unset
    // would be refused by its own command and the household would still have no way in.
    [Fact] void should_give_them_a_picture_to_be_found_by() =>
        Assert.Equal(FirstAdministrator.Avatar, AddedMember()!.Avatar.Value);

    // The command carries no role and no member id that authorization would read — [Roles] on Add is
    // evaluated against the ambient principal, and on a hosted service there is no request to carry
    // one. If this stops happening the command is denied and the household stays locked out.
    [Fact] void should_act_as_a_system_administrator() =>
        Assert.Equal([nameof(MemberRole.Administrator)], Assert.Single(ActedAs));
}
#endif
