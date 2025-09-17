using Cratis.Applications.ModelBinding;

namespace Home.Features.Tasks.Registration;

public record RegisterTask(TaskName Name, TaskDescription Description);

[Route("/api/tasks/register")]
public class RegisterAuthorHandler(IEventLog eventLog) : ControllerBase
{
    [HttpPost]
    public async Task<TaskId> Register([FromRequest] RegisterTask command)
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
public record TaskRegistered(TaskName Name, TaskDescription Description);

public class UniqueTaskName : IConstraint
{
    public void Define(IConstraintBuilder builder) => builder
        .Unique(_ => _
            .On<TaskRegistered>(e => e.Name)
            .WithMessage("Task name must be unique"));
}
