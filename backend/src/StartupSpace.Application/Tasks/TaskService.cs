using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Tasks;

public sealed class TaskService(
    IAppDbContext db,
    IWorkspaceAccessService accessService) : ITaskService
{
    public async Task<IReadOnlyList<TaskDto>> GetTasksAsync(
        Guid workspaceId,
        Guid userId,
        TaskFilterQuery filter,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        var query = db.Tasks
            .AsNoTracking()
            .Where(t => t.WorkspaceId == workspaceId);

        if (filter.Status.HasValue)
        {
            query = query.Where(t => t.Status == filter.Status.Value);
        }

        if (filter.AssigneeId.HasValue)
        {
            query = query.Where(t => t.AssigneeId == filter.AssigneeId.Value);
        }

        if (filter.Priority.HasValue)
        {
            query = query.Where(t => t.Priority == filter.Priority.Value);
        }

        if (filter.MilestoneId.HasValue)
        {
            query = query.Where(t => t.MilestoneId == filter.MilestoneId.Value);
        }

        var items = await query
            .OrderBy(t => t.Position)
            .ThenBy(t => t.CreatedAtUtc)
            .Select(t => new TaskDto(
                t.Id,
                t.WorkspaceId,
                t.MilestoneId,
                t.Milestone != null ? t.Milestone.Title : null,
                t.AssigneeId,
                t.Assignee != null ? t.Assignee.FullName : null,
                t.Assignee != null ? t.Assignee.AvatarPath : null,
                t.Title,
                t.DescriptionMarkdown,
                t.Status,
                t.Priority,
                t.Position,
                t.DueDateUtc,
                t.Tags,
                t.Comments.Count,
                t.CreatedAtUtc))
            .ToListAsync(cancellationToken);

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim();
            items = items
                .Where(t =>
                    t.Title.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                    t.DescriptionMarkdown.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                    t.Tags.Any(tag => tag.Contains(term, StringComparison.OrdinalIgnoreCase)))
                .ToList();
        }

        return items;
    }

    public async Task<TaskDto> CreateTaskAsync(
        Guid workspaceId,
        Guid userId,
        CreateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        if (string.IsNullOrWhiteSpace(request.Title))
        {
            throw new BadRequestException("Task title is required.");
        }

        await ValidateRelationsAsync(workspaceId, request.MilestoneId, request.AssigneeId, cancellationToken);

        var maxPosition = await db.Tasks
            .Where(t => t.WorkspaceId == workspaceId && t.Status == request.Status)
            .Select(t => (double?)t.Position)
            .MaxAsync(cancellationToken);

        var normalizedTags = NormalizeTags(request.Tags);

        var task = new TaskItem
        {
            WorkspaceId = workspaceId,
            MilestoneId = request.MilestoneId,
            AssigneeId = request.AssigneeId,
            Title = request.Title.Trim(),
            DescriptionMarkdown = request.DescriptionMarkdown?.Trim() ?? string.Empty,
            Status = request.Status,
            Priority = request.Priority,
            Position = (maxPosition ?? 0) + 1000,
            DueDateUtc = request.DueDateUtc.HasValue ? EnsureUtc(request.DueDateUtc.Value) : null,
            Tags = normalizedTags,
            CreatedAtUtc = DateTime.UtcNow
        };

        db.Tasks.Add(task);
        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "CreatedTask",
            EntityTitle = task.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return await LoadTaskDtoAsync(task.Id, cancellationToken);
    }

    public async Task<TaskDto> UpdateTaskAsync(
        Guid workspaceId,
        Guid taskId,
        Guid userId,
        UpdateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var task = await db.Tasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Task was not found.");

        if (request.Title is not null)
        {
            if (string.IsNullOrWhiteSpace(request.Title))
            {
                throw new BadRequestException("Task title cannot be empty.");
            }
            task.Title = request.Title.Trim();
        }

        if (request.DescriptionMarkdown is not null)
        {
            task.DescriptionMarkdown = request.DescriptionMarkdown.Trim();
        }

        if (request.Status.HasValue && request.Status.Value != task.Status)
        {
            var maxPosition = await db.Tasks
                .Where(t => t.WorkspaceId == workspaceId && t.Status == request.Status.Value)
                .Select(t => (double?)t.Position)
                .MaxAsync(cancellationToken);

            task.Status = request.Status.Value;
            task.Position = (maxPosition ?? 0) + 1000;
        }

        if (request.Priority.HasValue)
        {
            task.Priority = request.Priority.Value;
        }

        if (request.ClearMilestone)
        {
            task.MilestoneId = null;
        }
        else if (request.MilestoneId.HasValue)
        {
            await ValidateRelationsAsync(workspaceId, request.MilestoneId, null, cancellationToken);
            task.MilestoneId = request.MilestoneId.Value;
        }

        if (request.ClearAssignee)
        {
            task.AssigneeId = null;
        }
        else if (request.AssigneeId.HasValue)
        {
            await ValidateRelationsAsync(workspaceId, null, request.AssigneeId, cancellationToken);
            task.AssigneeId = request.AssigneeId.Value;
        }

        if (request.ClearDueDate)
        {
            task.DueDateUtc = null;
        }
        else if (request.DueDateUtc.HasValue)
        {
            task.DueDateUtc = EnsureUtc(request.DueDateUtc.Value);
        }

        if (request.Tags is not null)
        {
            task.Tags = NormalizeTags(request.Tags);
        }

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "UpdatedTask",
            EntityTitle = task.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return await LoadTaskDtoAsync(task.Id, cancellationToken);
    }

    public async Task DeleteTaskAsync(
        Guid workspaceId,
        Guid taskId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var task = await db.Tasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Task was not found.");

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "DeletedTask",
            EntityTitle = task.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        db.Tasks.Remove(task);
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<TaskDto> MoveTaskAsync(
        Guid workspaceId,
        Guid taskId,
        Guid userId,
        MoveTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var task = await db.Tasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Task was not found.");

        var previousStatus = task.Status;
        task.Status = request.Status;
        task.Position = request.Position;

        var entityTitle = previousStatus == request.Status
            ? task.Title
            : $"{task.Title} → {request.Status}";

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "MovedTask",
            EntityTitle = entityTitle,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return await LoadTaskDtoAsync(task.Id, cancellationToken);
    }

    public async Task<IReadOnlyList<TaskCommentDto>> GetCommentsAsync(
        Guid workspaceId,
        Guid taskId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        var taskExists = await db.Tasks
            .AsNoTracking()
            .AnyAsync(t => t.Id == taskId && t.WorkspaceId == workspaceId, cancellationToken);

        if (!taskExists)
        {
            throw new NotFoundException("Task was not found.");
        }

        return await db.TaskComments
            .AsNoTracking()
            .Where(c => c.TaskId == taskId)
            .OrderBy(c => c.CreatedAtUtc)
            .Select(c => new TaskCommentDto(
                c.Id,
                c.TaskId,
                c.AuthorId,
                c.Author.FullName,
                c.Author.AvatarPath,
                c.CreatedAtUtc,
                c.Content))
            .ToListAsync(cancellationToken);
    }

    public async Task<TaskCommentDto> AddCommentAsync(
        Guid workspaceId,
        Guid taskId,
        Guid userId,
        CreateTaskCommentRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        if (string.IsNullOrWhiteSpace(request.Content))
        {
            throw new BadRequestException("Comment content is required.");
        }

        var task = await db.Tasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Task was not found.");

        var comment = new TaskComment
        {
            TaskId = taskId,
            AuthorId = userId,
            Content = request.Content.Trim(),
            CreatedAtUtc = DateTime.UtcNow
        };

        db.TaskComments.Add(comment);
        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "CommentedTask",
            EntityTitle = task.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        var author = await db.Users.AsNoTracking().FirstAsync(u => u.Id == userId, cancellationToken);

        return new TaskCommentDto(
            comment.Id,
            comment.TaskId,
            comment.AuthorId,
            author.FullName,
            author.AvatarPath,
            comment.CreatedAtUtc,
            comment.Content);
    }

    private async Task ValidateRelationsAsync(
        Guid workspaceId,
        Guid? milestoneId,
        Guid? assigneeId,
        CancellationToken cancellationToken)
    {
        if (milestoneId.HasValue)
        {
            var milestoneValid = await db.Milestones
                .AsNoTracking()
                .AnyAsync(m => m.Id == milestoneId.Value && m.WorkspaceId == workspaceId, cancellationToken);

            if (!milestoneValid)
            {
                throw new BadRequestException("Selected milestone does not belong to this workspace.");
            }
        }

        if (assigneeId.HasValue)
        {
            var assigneeValid = await db.WorkspaceMembers
                .AsNoTracking()
                .AnyAsync(wm => wm.WorkspaceId == workspaceId && wm.UserId == assigneeId.Value, cancellationToken);

            if (!assigneeValid)
            {
                throw new BadRequestException("Selected assignee is not a member of this workspace.");
            }
        }
    }

    private async Task<TaskDto> LoadTaskDtoAsync(Guid taskId, CancellationToken cancellationToken)
    {
        return await db.Tasks
            .AsNoTracking()
            .Where(t => t.Id == taskId)
            .Select(t => new TaskDto(
                t.Id,
                t.WorkspaceId,
                t.MilestoneId,
                t.Milestone != null ? t.Milestone.Title : null,
                t.AssigneeId,
                t.Assignee != null ? t.Assignee.FullName : null,
                t.Assignee != null ? t.Assignee.AvatarPath : null,
                t.Title,
                t.DescriptionMarkdown,
                t.Status,
                t.Priority,
                t.Position,
                t.DueDateUtc,
                t.Tags,
                t.Comments.Count,
                t.CreatedAtUtc))
            .FirstAsync(cancellationToken);
    }

    private static string[] NormalizeTags(string[]? tags)
    {
        if (tags is null || tags.Length == 0)
        {
            return [];
        }

        return tags
            .Select(t => t.Trim())
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(10)
            .ToArray();
    }

    private static DateTime EnsureUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value.ToUniversalTime(), DateTimeKind.Utc);
}