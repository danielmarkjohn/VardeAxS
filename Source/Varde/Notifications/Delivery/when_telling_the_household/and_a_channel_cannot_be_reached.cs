#if DEBUG
using Cratis.Chronicle.Testing.Reactors;
using Microsoft.Extensions.DependencyInjection;
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.Claim;

namespace Varde.Notifications.Delivery.when_telling_the_household;

// The hard requirement of the whole module. A parent's phone being unreachable must not stop a child
// claiming a reward — the claim is already in the log, and a failed nudge is an inconvenience, not a
// reason to reject anything.
public class and_a_channel_cannot_be_reached : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly INotificationChannel _unreachable = Substitute.For<INotificationChannel>();
    readonly INotificationChannel _stillWorking = Substitute.For<INotificationChannel>();
    readonly ReactorScenario<NotificationReactor> _scenario = new();
    Exception? _thrown;

    void Establish()
    {
        _unreachable.Name.Returns(new NotificationChannelName("unreachable"));
        _stillWorking.Name.Returns(new NotificationChannelName("still-working"));
        _unreachable
            .Deliver(Arg.Any<NotificationDelivery>())
            .Returns<Task>(_ => throw new InvalidOperationException("the router rebooted"));

        var household = new HouseholdReadModels()
            .WithMembers(
                new Member(_emily, "Emily", "fox", MemberRole.Child),
                new Member(_mum, "Mamma", "owl", MemberRole.Parent))
            .WithQuietHours(21, 7);

        _scenario.Services.AddSingleton(_unreachable);
        _scenario.Services.AddSingleton(_stillWorking);
        _scenario.Services.AddSingleton(household.Reading);
        _scenario.Services.AddSingleton<TimeProvider>(FakeTimeProvider.At(10));
        _scenario.Services.AddSingleton<INotificationDispatcher, NotificationDispatcher>();
    }

    async Task Because() =>
        _thrown = await Record.ExceptionAsync(async () =>
            await _scenario.Given
                .ForEventSource(_emily)
                .Events(new RewardClaimed(
                    RewardId.New(),
                    "Filmkveld",
                    RewardKind.Experience,
                    new RewardAmount(40))));

    [Fact] void should_not_let_the_failure_escape() => Assert.Null(_thrown);

    [Fact] async Task should_still_have_tried_the_unreachable_channel() =>
        await _unreachable.Received(1).Deliver(Arg.Any<NotificationDelivery>());

    // One transport falling over must not silence the others — which is why the log channel, the one
    // that cannot fail for reasons outside the house, is always registered.
    [Fact] async Task should_still_reach_the_parent_over_the_channel_that_works() =>
        await _stillWorking.Received(1).Deliver(Arg.Is<NotificationDelivery>(delivery =>
            delivery.Recipient == _mum && delivery.Kind == NotificationKind.RewardClaimed));
}
#endif
