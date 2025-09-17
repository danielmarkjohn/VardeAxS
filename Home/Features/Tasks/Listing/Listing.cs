

using Home.Features.Tasks.Registration;
using MongoDB.Driver;

namespace Home.Features.Tasks.Listing;

public record Task(TaskId Id, TaskName Name, TaskDescription Description);

public class TaskProjection : IProjectionFor<Task>
{
    public void Define(IProjectionBuilderFor<Task> builder) => builder
        .AutoMap()
        .From<TaskRegistered>();
}

[Route("/api/tasks")]
public class AuthorQueries(IMongoCollection<Task> collection) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<Task>> GetAll()
    {
        var result = await collection.FindAsync(_ => true);
        return result.ToList();
    }

    [HttpGet("observe")]
    public ISubject<IEnumerable<Task>> ObserveAll() =>
        collection.Observe();
}
