

using Home.Features.Tasks;
using MongoDB.Driver;

namespace Home.Features.Rewards.Listing;

public record Author(TaskId Id, TaskName Name);

public class AuthorProjection : IProjectionFor<Author>
{
    public void Define(IProjectionBuilderFor<Author> builder) => builder
        .AutoMap()
        .From<AuthorRegistered>();
}

[Route("/api/authors")]
public class AuthorQueries(IMongoCollection<Author> collection) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<Author>> GetAll()
    {
        var result = await collection.FindAsync(_ => true);
        var res = result.ToList();
        var collections = await collection.Database.ListCollectionNames().ToListAsync();
        return res;
    }

    [HttpGet("observe")]
    public ISubject<IEnumerable<Author>> ObserveAll() =>
        collection.Observe();
}
