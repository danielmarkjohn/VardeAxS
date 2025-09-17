using Cratis.Applications.Commands;
using Cratis.Chronicle.XUnit.Integration.Events;
using Home.Features.Tasks;
using context = Home.Features.Tasks.Registration.when_registering.and_there_already_exists_one_with_same_name.context;

namespace Home.Features.Rewards.Registration.when_registering;

[Collection(ChronicleCollection.Name)]
public class and_there_already_exists_one_with_same_name(context context) : Given<and_there_already_exists_one_with_same_name.context>(context)
{
    public class context(ChronicleOutOfProcessFixture fixture) : given.a_client(fixture)
    {
        public const string AuthorName = "John Doe";
        public CommandResult<Guid> Result;

        Task Establish() => EventStore.EventLog.Append(TaskId.New(), new AuthorRegistered(AuthorName));

        async Task Because()
        {
            Result = await Client.ExecuteCommand<RegisterAuthor, Guid>("/api/authors/register", new RegisterAuthor(AuthorName));
        }
    }

    [Fact] void should_not_be_successful() => Context.Result.IsSuccess.ShouldBeFalse();

    [Fact] void should_have_appended_only_one_event() => Context.ShouldHaveTailSequenceNumber(EventSequenceNumber.First);
}
