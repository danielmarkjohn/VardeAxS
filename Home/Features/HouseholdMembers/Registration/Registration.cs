using Cratis.Applications.ModelBinding;

namespace Home.Features.HouseholdMembers.Registration;

public record RegisterTask(TaskName Name, FirstName Description);

[Route("/api/tasks/register")]
public class RegisterAuthorHandler(IEventLog eventLog) : ControllerBase
{
    [HttpPost]
    public async Task<HouseholdMemberId> Register([FromRequest] RegisterTask command)
    {
        var taskId = Guid.NewGuid();
        await eventLog.Transactional.Append(
            taskId,
            new TaskRegistered(
                command.Name,
                command.Description),
            "Task");
        return taskId;
    }
}

[EventType]
public record TaskRegistered(TaskName Name, FirstName Description);

public class UniqueTaskName : IConstraint
{
    public void Define(IConstraintBuilder builder) => builder
        .Unique(_ => _
            .On<TaskRegistered>(e => e.Name)
            .WithMessage("Task name must be unique"));
}
