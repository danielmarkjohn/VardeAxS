#if DEBUG
using Cratis.Chronicle.Testing.Reactors;
using Microsoft.Extensions.DependencyInjection;
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;

namespace Varde.Notifications.Delivery.when_telling_the_household;

public class and_a_parent_is_told_about_a_completion : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly INotificationChannel _channel = Substitute.For<INotificationChannel>();
    readonly ReactorScenario<NotificationReactor> _scenario = new();

    void Establish()
    {
        _channel.Name.Returns(new NotificationChannelName("spec"));

        var household = new HouseholdReadModels()
            .WithMembers(
                new Member(_emily, "Emily", "fox", MemberRole.Child),
                new Member(_oskar, "Oskar", "bear", MemberRole.Child),
                new Member(_mum, "Mamma", "owl", MemberRole.Parent))

            // Ten in the morning, well outside any quiet window.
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

    [Fact] async Task should_reach_the_parent() =>
        await _channel.Received(1).Deliver(Arg.Is<NotificationDelivery>(delivery =>
            delivery.Recipient == _mum &&
            delivery.Kind == NotificationKind.ChoreCompleted &&
            delivery.About == _emily &&
            delivery.AboutName.Value == "Emily" &&
            delivery.Title.Value == "Vaske bilen" &&
            delivery.Amount.Value == 15));

    [Fact] async Task should_not_reach_the_other_child() =>
        await _channel.DidNotReceive().Deliver(Arg.Is<NotificationDelivery>(delivery =>
            delivery.Recipient == _oskar));

    [Fact] async Task should_not_tell_the_member_about_their_own_chore() =>
        await _channel.DidNotReceive().Deliver(Arg.Is<NotificationDelivery>(delivery =>
            delivery.Recipient == _emily));

    // A reactor must never spawn a command: it runs principal-less, so a [Roles]-gated command
    // would be silently denied and the side effect lost. Telling somebody appends nothing.
    [Fact] void should_append_nothing_of_its_own() => Assert.Empty(_scenario.Produced);
}
#endif
