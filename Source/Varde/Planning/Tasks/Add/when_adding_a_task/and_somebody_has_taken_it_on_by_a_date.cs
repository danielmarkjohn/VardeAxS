#if DEBUG
using AddTask = Varde.Planning.Tasks.Add.Add;

namespace Varde.Planning.Tasks.Add.when_adding_a_task;

public class and_somebody_has_taken_it_on_by_a_date : given.somebody_adding_a_task
{
    readonly MemberId _dad = MemberId.New();
    readonly DateOnly _friday = new(2026, 3, 20);

    async Task Because() => Result = await Scenario.Execute(
        new AddTask("Ring rørleggeren", "spør etter Kjell, ikke sentralbordet", _friday, _dad));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_write_down_what_needs_doing_and_who_has_it() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<TaskAdded>(
            @event =>
                @event.Title.Value == "Ring rørleggeren" &&
                @event.Note.Value == "spør etter Kjell, ikke sentralbordet" &&
                @event.Due.Value == _friday &&
                @event.Owner == _dad);

    [Fact] async Task should_append_nothing_besides_the_task() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
