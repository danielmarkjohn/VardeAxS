#if DEBUG
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore;

public class and_a_job_is_repriced_renamed_and_moved_to_another_day : given.a_parent_amending_a_chore
{
    async Task Because() => Result = await Scenario.Execute(
        new AmendChore(
            TheCar,
            "Vaske bilen utvendig",
            new Level(8),
            new RewardAmount(20),
            new ExperiencePoints(40),
            Weekdays.Saturday,
            Emily,
            IsSharedWork: false));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // Every amendable term asserted in one predicate, because the command replaces all seven at once
    // and a spec that checked only the price would stay green while a rename silently dropped the
    // weekday mask.
    [Fact] async Task should_record_the_new_terms_on_the_chores_own_stream() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<ChoreAmended>(
            TheCar,
            @event =>
                @event.Title.Value == "Vaske bilen utvendig" &&
                @event.UnlocksAt.Value == 8 &&
                @event.Reward.Value == 20 &&
                @event.Experience.Value == 40 &&
                @event.Schedule.Mask == Weekdays.Saturday &&
                @event.AssignedTo == Emily &&
                !@event.IsSharedWork);

    // The assertion that matters most in the slice, and it is an assertion about a *count*.
    //
    // One event, on the chore's stream, is the whole of the amendment. Nothing lands on any member's
    // stream — which is where ChoreCompleted lives and where every total a member is ever shown is
    // projected from. A re-price that appended anything there could reach money already earned; a
    // re-price that appends exactly one event here cannot reach it by any path.
    [Fact] async Task should_append_nothing_besides_the_amendment() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
