using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Tasks;

public sealed record TaskDto(
    Guid Id,
    Guid WorkspaceId,
    Guid? MilestoneId,
    string? MilestoneTitle,
    Guid? AssigneeId,
    string? AssigneeName,
    string? AssigneeAvatarPath,
    string Title,
    string DescriptionMarkdown,
    WorkTaskStatus Status,
    TaskPriority Priority,
    double Position,
    DateTime? DueDateUtc,
    string[] Tags,
    int CommentsCount,
    DateTime CreatedAtUtc);

public sealed record TaskFilterQuery(
    WorkTaskStatus? Status = null,
    Guid? AssigneeId = null,
    TaskPriority? Priority = null,
    Guid? MilestoneId = null,
    string? Search = null);

public sealed record CreateTaskRequest(
    string Title,
    string? DescriptionMarkdown = null,
    WorkTaskStatus Status = WorkTaskStatus.Todo,
    TaskPriority Priority = TaskPriority.Medium,
    Guid? MilestoneId = null,
    Guid? AssigneeId = null,
    DateTime? DueDateUtc = null,
    string[]? Tags = null);

public sealed record UpdateTaskRequest(
    string? Title = null,
    string? DescriptionMarkdown = null,
    WorkTaskStatus? Status = null,
    TaskPriority? Priority = null,
    Guid? MilestoneId = null,
    bool ClearMilestone = false,
    Guid? AssigneeId = null,
    bool ClearAssignee = false,
    DateTime? DueDateUtc = null,
    bool ClearDueDate = false,
    string[]? Tags = null);

public sealed record MoveTaskRequest(
    WorkTaskStatus Status,
    double Position);

public sealed record TaskCommentDto(
    Guid Id,
    Guid TaskId,
    Guid AuthorId,
    string AuthorName,
    string? AuthorAvatarPath,
    DateTime CreatedAtUtc,
    string Content);

public sealed record CreateTaskCommentRequest(
    string Content);