#if DEBUG
using Cratis.Chronicle.Testing.Reactors;
using Microsoft.Extensions.DependencyInjection;
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;

namespace Varde.Notifications.Delivery.when_telling_the_household;

public class and_a_parent_has_stepped_back : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly INotificationChannel _channel = Substitute.For<INotificationChannel>();
    readonly ReactorScenario<NotificationReactor> _scenario = new();

    void Establish()
    {
        _channel.Name.Returns(new NotificationChannelName("spec"));

        var household = new HouseholdReadModels()
            .WithMembers(
                new Member(_emily, "Emily", "fox", MemberRole.Child),
                new Member(_mum, "Mamma", "owl", MemberRole.Parent, true, false))
            .WithQuietHours(21, 7);

        _scenario.Services.AddSingleton(_channel);
        _scenario.Services.AddSingleton(household.Reading);
        _scenario.Services.AddSingleton<TimeProvider>(FakeTimeProvider.At(10));
        _scenario.Services.AddSingleton<INotificationDispatcher, NotificationDispatcher>();
    }

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(new ChoreCompleted(
                CompletionId.New(),
                ChoreId.New(),
                "Vaske bilen",
                ChoreKind.Oppdrag,
                new DateOnly(2026, 3, 14),
                new ExperiencePoints(35),
                new RewardAmount(15),
                Level.Start));

    [Fact] async Task should_not_reach_the_parent() =>
        await _channel.DidNotReceive().Deliver(Arg.Is<NotificationDelivery>(delivery =>
            delivery.Recipient == _mum));
}
#endif
