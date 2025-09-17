

using Cratis.Applications.ModelBinding;

namespace Home.Features.Chores.Registration;

public record RegisterAuthor(ChoreName Name);

[Route("/api/chores/register")]
public class RegisterAuthorHandler(IEventLog eventLog) : ControllerBase
{
    [HttpPost]
    public async Task<ChoreId> Register([FromRequest] RegisterAuthor command)
    {
        var authorId = Guid.NewGuid();
        await eventLog.Transactional.Append(authorId, new AuthorRegistered(command.Name), "Author");
        return authorId;
    }
}

[EventType]
public record AuthorRegistered(ChoreName Name);

public class UniqueAuthorName : IConstraint
{
    public void Define(IConstraintBuilder builder) => builder
        .Unique(_ => _
            .On<AuthorRegistered>(e => e.Name)
            .WithMessage("Author name must be unique"));
}
