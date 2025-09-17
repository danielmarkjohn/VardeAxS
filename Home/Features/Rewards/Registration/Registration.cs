

using Cratis.Applications.ModelBinding;
using Home.Features.Tasks;

namespace Home.Features.Rewards.Registration;

public record RegisterAuthor(TaskName Name);

[Route("/api/authors/register")]
public class RegisterAuthorHandler(IEventLog eventLog) : ControllerBase
{
    [HttpPost]
    public async Task<TaskId> Register([FromRequest] RegisterAuthor command)
    {
        var authorId = Guid.NewGuid();
        await eventLog.Transactional.Append(authorId, new AuthorRegistered(command.Name), "Author");
        return authorId;
    }
}

[EventType]
public record AuthorRegistered(TaskName Name);

public class UniqueAuthorName : IConstraint
{
    public void Define(IConstraintBuilder builder) => builder
        .Unique(_ => _
            .On<AuthorRegistered>(e => e.Name)
            .WithMessage("Author name must be unique"));
}
