#if DEBUG
using AddTask = Home.Planning.Tasks.Add.Add;

namespace Home.Planning.Tasks.Add.when_adding_a_task;

public class and_nobody_is_named_to_do_it : given.somebody_adding_a_task
{
    // The common case, and the one the model has to make easy: something got noticed, nobody has
    // decided who is doing it, and there is no date. Demanding either before the app will write it
    // down is how a household stops writing things down.
    async Task Because() => Result = await Scenario.Execute(
        new AddTask("Fikse lekkasjen under vasken", Note.None, DueDate.NotSet, MemberId.NotSet));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_write_it_down_with_no_owner_and_no_day() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<TaskAdded>(
            @event =>
                @event.Title.Value == "Fikse lekkasjen under vasken" &&
                @event.Note.Value == string.Empty &&
                @event.Due == DueDate.NotSet &&
                @event.Owner == MemberId.NotSet);

    [Fact] async Task should_append_nothing_besides_the_task() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
