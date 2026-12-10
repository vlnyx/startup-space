namespace StartupSpace.Application.Tasks;

public interface ITaskService
{
    Task<IReadOnlyList<TaskDto>> GetTasksAsync(Guid workspaceId, Guid userId, TaskFilterQuery filter, CancellationToken cancellationToken = default);
    Task<TaskDto> CreateTaskAsync(Guid workspaceId, Guid userId, CreateTaskRequest request, CancellationToken cancellationToken = default);
    Task<TaskDto> UpdateTaskAsync(Guid workspaceId, Guid taskId, Guid userId, UpdateTaskRequest request, CancellationToken cancellationToken = default);
    Task DeleteTaskAsync(Guid workspaceId, Guid taskId, Guid userId, CancellationToken cancellationToken = default);
    Task<TaskDto> MoveTaskAsync(Guid workspaceId, Guid taskId, Guid userId, MoveTaskRequest request, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<TaskCommentDto>> GetCommentsAsync(Guid workspaceId, Guid taskId, Guid userId, CancellationToken cancellationToken = default);
    Task<TaskCommentDto> AddCommentAsync(Guid workspaceId, Guid taskId, Guid userId, CreateTaskCommentRequest request, CancellationToken cancellationToken = default);
}