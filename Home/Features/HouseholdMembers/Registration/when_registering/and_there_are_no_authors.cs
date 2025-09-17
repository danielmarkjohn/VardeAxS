using Cratis.Applications.Commands;
using Cratis.Chronicle.XUnit.Integration.Events;
using context = Home.Features.Tasks.Registration.when_registering.and_there_are_no_authors.context;

namespace Home.Features.HouseholdMembers.Registration.when_registering;

[Collection(ChronicleCollection.Name)]
public class and_there_are_no_authors(context context) : Given<and_there_are_no_authors.context>(context)
{
    public class context(ChronicleOutOfProcessFixture fixture) : given.a_client(fixture)
    {
        public const string AuthorName = "John Doe";
        public CommandResult<Guid> Result;

        async Task Because()
        {
            Result = await Client.ExecuteCommand<RegisterTask, Guid>("/api/authors/register", new RegisterTask(AuthorName));
        }
    }

    [Fact] void should_be_successful() => Context.Result.IsSuccess.ShouldBeTrue();

    [Fact] void should_have_appended_only_one_event() => Context.ShouldHaveTailSequenceNumber(EventSequenceNumber.First);

    [Fact] void should_append_1_author_registered_event() => Context.ShouldHaveAppendedEvent<TaskRegistered>(EventSequenceNumber.First, Context.Result.Response, evt => evt.Name.Value.ShouldEqual(context.AuthorName));
}
