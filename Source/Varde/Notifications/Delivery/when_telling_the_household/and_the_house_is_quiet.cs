#if DEBUG
using Cratis.Chronicle.Testing.Reactors;
using Microsoft.Extensions.DependencyInjection;
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;

namespace Varde.Notifications.Delivery.when_telling_the_household;

// A wall tablet pinging at 23:00 is how a family turns an app off for good. Nothing is delivered,
// and nothing is queued for a catch-up burst at 07:00 either — it is all still in the inbox.
public class and_the_house_is_quiet : Specification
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
                new Member(_mum, "Mamma", "owl", MemberRole.Parent))
            .WithQuietHours(21, 7);

        _scenario.Services.AddSingleton(_channel);
        _scenario.Services.AddSingleton(household.Reading);
        _scenario.Services.AddSingleton<TimeProvider>(FakeTimeProvider.At(23));
        _scenario.Services.AddSingleton<INotificationDispatcher, NotificationDispatcher>();
    }

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(new ChoreCompleted(
                CompletionId.New(),
                ChoreId.New(),
                "Tømme oppvaskmaskin",
                ChoreKind.Plikt,
                new DateOnly(2026, 3, 14),
                new ExperiencePoints(20),
                RewardAmount.Nothing,
                Level.Start));

    [Fact] async Task should_deliver_nothing_at_all() =>
        await _channel.DidNotReceive().Deliver(Arg.Any<NotificationDelivery>());
}
#endif
