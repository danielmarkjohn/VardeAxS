#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_a_chore_is_completed;

public class and_it_becomes_something_the_parents_can_be_told : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberNotificationLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new ChoreCompleted(
                    CompletionId.New(),
                    _washTheCar,
                    "Vaske bilen",
                    ChoreKind.Oppdrag,
                    _saturday,
                    new ExperiencePoints(35),
                    new RewardAmount(15),
                    Level.Start));

    [Fact] void should_open_the_log_on_the_members_own_id() =>
        Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_keep_the_name_the_member_joined_under() =>
        Assert.Equal("Emily", _scenario.Instance!.Name.Value);

    [Fact] void should_hold_the_joining_and_the_completion() =>
        Assert.Equal(2, _scenario.Instance!.All().Count());

    [Fact] void should_name_the_chore_as_it_read_at_the_time() =>
        Assert.Equal("Vaske bilen", Completion().Title.Value);

    [Fact] void should_carry_what_the_chore_was_worth_that_day() =>
        Assert.Equal(15, Completion().Amount.Value);

    // The day comes off the event rather than off the event context: CompletedOn is the household's
    // own reckoning, and it is what the digest groups by.
    [Fact] void should_belong_to_the_day_the_chore_was_done_on() =>
        Assert.Equal(_saturday, Completion().On);

    // Ids start at one, never zero — see NotificationId.For. A notice with id zero would read as
    // already-read to any member who has never read anything.
    [Fact] void should_be_identified_by_its_place_in_the_household_log() =>
        Assert.True(Completion().Id.Value > 0);

    Notice Completion() =>
        _scenario.Instance!.All().Single(notice => notice.Kind == NotificationKind.ChoreCompleted);
}
#endif
