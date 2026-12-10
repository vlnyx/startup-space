using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Milestones;

public sealed class MilestoneService(
    IAppDbContext db,
    IWorkspaceAccessService accessService) : IMilestoneService
{
    public async Task<IReadOnlyList<MilestoneDto>> GetMilestonesAsync(
        Guid workspaceId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        var milestones = await db.Milestones
            .AsNoTracking()
            .Where(m => m.WorkspaceId == workspaceId)
            .OrderBy(m => m.DueDateUtc)
            .Select(m => new
            {
                m.Id,
                m.WorkspaceId,
                m.Title,
                m.Description,
                m.DueDateUtc,
                m.Status,
                TotalTasks = m.Tasks.Count,
                DoneTasks = m.Tasks.Count(t => t.Status == WorkTaskStatus.Done)
            })
            .ToListAsync(cancellationToken);

        return milestones
            .Select(m => new MilestoneDto(
                m.Id,
                m.WorkspaceId,
                m.Title,
                m.Description,
                m.DueDateUtc,
                m.Status,
                m.TotalTasks,
                m.DoneTasks,
                CalculateProgressPercent(m.TotalTasks, m.DoneTasks)))
            .ToList();
    }

    public async Task<MilestoneDto> CreateMilestoneAsync(
        Guid workspaceId,
        Guid userId,
        CreateMilestoneRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        if (string.IsNullOrWhiteSpace(request.Title))
        {
            throw new BadRequestException("Milestone title is required.");
        }

        var milestone = new Milestone
        {
            WorkspaceId = workspaceId,
            Title = request.Title.Trim(),
            Description = request.Description?.Trim() ?? string.Empty,
            DueDateUtc = EnsureUtc(request.DueDateUtc),
            Status = request.Status
        };

        db.Milestones.Add(milestone);
        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "CreatedMilestone",
            EntityTitle = milestone.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return new MilestoneDto(
            milestone.Id,
            milestone.WorkspaceId,
            milestone.Title,
            milestone.Description,
            milestone.DueDateUtc,
            milestone.Status,
            0,
            0,
            0);
    }

    public async Task<MilestoneDto> UpdateMilestoneAsync(
        Guid workspaceId,
        Guid milestoneId,
        Guid userId,
        UpdateMilestoneRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var milestone = await db.Milestones
            .Include(m => m.Tasks)
            .FirstOrDefaultAsync(m => m.Id == milestoneId && m.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Milestone was not found.");

        if (request.Title is not null)
        {
            if (string.IsNullOrWhiteSpace(request.Title))
            {
                throw new BadRequestException("Milestone title cannot be empty.");
            }
            milestone.Title = request.Title.Trim();
        }

        if (request.Description is not null)
        {
            milestone.Description = request.Description.Trim();
        }

        if (request.DueDateUtc.HasValue)
        {
            milestone.DueDateUtc = EnsureUtc(request.DueDateUtc.Value);
        }

        if (request.Status.HasValue)
        {
            milestone.Status = request.Status.Value;
        }

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "UpdatedMilestone",
            EntityTitle = milestone.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        var totalTasks = milestone.Tasks.Count;
        var doneTasks = milestone.Tasks.Count(t => t.Status == WorkTaskStatus.Done);

        return new MilestoneDto(
            milestone.Id,
            milestone.WorkspaceId,
            milestone.Title,
            milestone.Description,
            milestone.DueDateUtc,
            milestone.Status,
            totalTasks,
            doneTasks,
            CalculateProgressPercent(totalTasks, doneTasks));
    }

    public async Task DeleteMilestoneAsync(
        Guid workspaceId,
        Guid milestoneId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var milestone = await db.Milestones
            .FirstOrDefaultAsync(m => m.Id == milestoneId && m.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Milestone was not found.");

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "DeletedMilestone",
            EntityTitle = milestone.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        db.Milestones.Remove(milestone);
        await db.SaveChangesAsync(cancellationToken);
    }

    public static int CalculateProgressPercent(int totalTasks, int doneTasks)
    {
        if (totalTasks <= 0)
        {
            return 0;
        }

        return (int)Math.Round((double)doneTasks / totalTasks * 100);
    }

    private static DateTime EnsureUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value.ToUniversalTime(), DateTimeKind.Utc);
}