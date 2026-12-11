using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Canvas;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Application.Milestones;
using StartupSpace.Application.Tasks;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Workspaces;

public sealed class WorkspaceService(
    IAppDbContext db,
    IWorkspaceAccessService accessService) : IWorkspaceService
{
    public async Task<IReadOnlyList<WorkspaceDto>> GetUserWorkspacesAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await db.WorkspaceMembers
            .AsNoTracking()
            .Where(wm => wm.UserId == userId)
            .OrderByDescending(wm => wm.Workspace.CreatedAtUtc)
            .Select(wm => new WorkspaceDto(
                wm.Workspace.Id,
                wm.Workspace.Name,
                wm.Workspace.Tagline,
                wm.Workspace.Stage,
                wm.Workspace.InviteCode,
                wm.Workspace.PublicShareToken,
                wm.Workspace.IsPublicEnabled,
                wm.Workspace.AvatarPath,
                wm.Workspace.OwnerId,
                wm.Role,
                wm.Workspace.Members.Count,
                wm.Workspace.CreatedAtUtc))
            .ToListAsync(cancellationToken);
    }

    public async Task<WorkspaceDetailsDto> GetWorkspaceByIdAsync(
        Guid workspaceId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var currentMember = await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        var workspace = await db.Workspaces
            .AsNoTracking()
            .Include(w => w.Members)
            .ThenInclude(m => m.User)
            .FirstAsync(w => w.Id == workspaceId, cancellationToken);

        var members = workspace.Members
            .OrderBy(m => m.JoinedAtUtc)
            .Select(m => new WorkspaceMemberDto(
                m.UserId,
                m.User.FullName,
                m.User.Email,
                m.User.RoleTitle,
                m.User.AvatarPath,
                m.Role,
                m.JoinedAtUtc))
            .ToList();

        return new WorkspaceDetailsDto(
            workspace.Id,
            workspace.Name,
            workspace.Tagline,
            workspace.Stage,
            workspace.InviteCode,
            workspace.PublicShareToken,
            workspace.IsPublicEnabled,
            workspace.AvatarPath,
            workspace.OwnerId,
            currentMember.Role,
            workspace.CreatedAtUtc,
            members);
    }

    public async Task<WorkspaceOverviewDto> GetWorkspaceOverviewAsync(
        Guid workspaceId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        var stage = await db.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == workspaceId)
            .Select(w => w.Stage)
            .FirstAsync(cancellationToken);

        var nearestMilestoneRaw = await db.Milestones
            .AsNoTracking()
            .Where(m => m.WorkspaceId == workspaceId && m.Status != MilestoneStatus.Completed)
            .OrderBy(m => m.Status == MilestoneStatus.Active ? 0 : 1)
            .ThenBy(m => m.DueDateUtc)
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
            .FirstOrDefaultAsync(cancellationToken);

        MilestoneDto? nearestMilestone = nearestMilestoneRaw is null
            ? null
            : new MilestoneDto(
                nearestMilestoneRaw.Id,
                nearestMilestoneRaw.WorkspaceId,
                nearestMilestoneRaw.Title,
                nearestMilestoneRaw.Description,
                nearestMilestoneRaw.DueDateUtc,
                nearestMilestoneRaw.Status,
                nearestMilestoneRaw.TotalTasks,
                nearestMilestoneRaw.DoneTasks,
                MilestoneService.CalculateProgressPercent(nearestMilestoneRaw.TotalTasks, nearestMilestoneRaw.DoneTasks));

        var totalTasks = await db.Tasks
            .AsNoTracking()
            .CountAsync(t => t.WorkspaceId == workspaceId, cancellationToken);

        var doneTasks = await db.Tasks
            .AsNoTracking()
            .CountAsync(t => t.WorkspaceId == workspaceId && t.Status == WorkTaskStatus.Done, cancellationToken);

        var myTasks = await db.Tasks
            .AsNoTracking()
            .Where(t => t.WorkspaceId == workspaceId && t.AssigneeId == userId && t.Status != WorkTaskStatus.Done)
            .OrderByDescending(t => t.Priority)
            .ThenBy(t => t.DueDateUtc ?? DateTime.MaxValue)
            .ThenBy(t => t.Position)
            .Take(5)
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

        var recentActivities = await db.ActivityLogs
            .AsNoTracking()
            .Where(a => a.WorkspaceId == workspaceId)
            .OrderByDescending(a => a.CreatedAtUtc)
            .Take(10)
            .Select(a => new ActivityLogDto(
                a.Id,
                a.UserId,
                a.User.FullName,
                a.ActionType,
                a.EntityTitle,
                a.CreatedAtUtc))
            .ToListAsync(cancellationToken);

        return new WorkspaceOverviewDto(
            stage,
            nearestMilestone,
            totalTasks,
            doneTasks,
            MilestoneService.CalculateProgressPercent(totalTasks, doneTasks),
            myTasks,
            recentActivities);
    }

    public async Task<WorkspaceDto> CreateWorkspaceAsync(
        Guid userId,
        CreateWorkspaceRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            throw new BadRequestException("Workspace name is required.");
        }

        var inviteCode = await GenerateUniqueInviteCodeAsync(cancellationToken);

        var workspace = new Workspace
        {
            Name = request.Name.Trim(),
            Tagline = request.Tagline?.Trim() ?? string.Empty,
            Stage = request.Stage,
            InviteCode = inviteCode,
            PublicShareToken = Guid.NewGuid(),
            IsPublicEnabled = false,
            OwnerId = userId,
            CreatedAtUtc = DateTime.UtcNow
        };

        var founderMembership = new WorkspaceMember
        {
            WorkspaceId = workspace.Id,
            UserId = userId,
            Role = WorkspaceRole.Founder,
            JoinedAtUtc = DateTime.UtcNow
        };

        workspace.Members.Add(founderMembership);
        db.Workspaces.Add(workspace);

        await db.SaveChangesAsync(cancellationToken);

        return MapWorkspace(workspace, WorkspaceRole.Founder);
    }

    public async Task<WorkspaceDto> UpdateWorkspaceAsync(
        Guid workspaceId,
        Guid userId,
        UpdateWorkspaceRequest request,
        CancellationToken cancellationToken = default)
    {
        var member = await accessService.EnsureMemberAsync(
            workspaceId, userId, WorkspaceRole.Founder, cancellationToken);

        var workspace = await db.Workspaces
            .Include(w => w.Members)
            .FirstAsync(w => w.Id == workspaceId, cancellationToken);

        if (request.Name is not null)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
            {
                throw new BadRequestException("Workspace name cannot be empty.");
            }
            workspace.Name = request.Name.Trim();
        }

        if (request.Tagline is not null)
        {
            workspace.Tagline = request.Tagline.Trim();
        }

        if (request.Stage.HasValue)
        {
            workspace.Stage = request.Stage.Value;
        }

        if (request.IsPublicEnabled.HasValue)
        {
            workspace.IsPublicEnabled = request.IsPublicEnabled.Value;
        }

        await db.SaveChangesAsync(cancellationToken);

        return MapWorkspace(workspace, member.Role);
    }

    public async Task DeleteWorkspaceAsync(
        Guid workspaceId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(
            workspaceId, userId, WorkspaceRole.Founder, cancellationToken);

        var workspace = await db.Workspaces
            .FirstAsync(w => w.Id == workspaceId, cancellationToken);

        db.Workspaces.Remove(workspace);
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<WorkspaceDto> JoinByInviteCodeAsync(
        Guid userId,
        string inviteCode,
        CancellationToken cancellationToken = default)
    {
        var normalizedCode = inviteCode.Trim().ToUpperInvariant();

        var workspace = await db.Workspaces
            .Include(w => w.Members)
            .FirstOrDefaultAsync(w => w.InviteCode == normalizedCode, cancellationToken)
            ?? throw new NotFoundException("Invalid invite code.");

        var existingMember = workspace.Members.FirstOrDefault(m => m.UserId == userId);
        if (existingMember is not null)
        {
            throw new BadRequestException("You are already a member of this workspace.");
        }

        var membership = new WorkspaceMember
        {
            WorkspaceId = workspace.Id,
            UserId = userId,
            Role = WorkspaceRole.Member,
            JoinedAtUtc = DateTime.UtcNow
        };

        db.WorkspaceMembers.Add(membership);
        workspace.Members.Add(membership);
        await db.SaveChangesAsync(cancellationToken);

        return MapWorkspace(workspace, WorkspaceRole.Member);
    }

    public async Task<WorkspaceDto> UpdateAvatarAsync(
        Guid workspaceId,
        Guid userId,
        string relativeAvatarPath,
        CancellationToken cancellationToken = default)
    {
        var member = await accessService.EnsureMemberAsync(
            workspaceId, userId, WorkspaceRole.Founder, cancellationToken);

        var workspace = await db.Workspaces
            .Include(w => w.Members)
            .FirstAsync(w => w.Id == workspaceId, cancellationToken);

        workspace.AvatarPath = relativeAvatarPath;
        await db.SaveChangesAsync(cancellationToken);

        return MapWorkspace(workspace, member.Role);
    }

    public async Task<ShareSettingsDto> UpdateShareSettingsAsync(
        Guid workspaceId,
        Guid userId,
        UpdateShareSettingsRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(
            workspaceId, userId, WorkspaceRole.Founder, cancellationToken);

        var workspace = await db.Workspaces
            .FirstAsync(w => w.Id == workspaceId, cancellationToken);

        workspace.IsPublicEnabled = request.IsPublicEnabled;

        if (request.RegenerateToken)
        {
            workspace.PublicShareToken = Guid.NewGuid();
        }

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "UpdatedShareLink",
            EntityTitle = workspace.IsPublicEnabled ? "Public investor link enabled" : "Public investor link disabled",
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return new ShareSettingsDto(
            workspace.IsPublicEnabled,
            workspace.PublicShareToken,
            $"/share/{workspace.PublicShareToken}");
    }

    public async Task<PublicWorkspaceDto> GetPublicWorkspaceAsync(
        string token,
        CancellationToken cancellationToken = default)
    {
        if (!Guid.TryParse(token, out var parsedToken))
        {
            throw new NotFoundException("Public workspace link is invalid or disabled.");
        }

        var workspace = await db.Workspaces
            .AsNoTracking()
            .FirstOrDefaultAsync(
                w => w.PublicShareToken == parsedToken && w.IsPublicEnabled,
                cancellationToken)
            ?? throw new NotFoundException("Public workspace link is invalid or disabled.");

        var canvasItems = await db.LeanCanvasItems
            .AsNoTracking()
            .Where(i => i.WorkspaceId == workspace.Id)
            .OrderBy(i => i.Section)
            .ThenBy(i => i.Order)
            .ThenBy(i => i.UpdatedAtUtc)
            .Select(i => new LeanCanvasItemDto(
                i.Id,
                i.WorkspaceId,
                i.Section,
                i.Content,
                i.Order,
                i.UpdatedAtUtc))
            .ToListAsync(cancellationToken);

        var milestonesRaw = await db.Milestones
            .AsNoTracking()
            .Where(m => m.WorkspaceId == workspace.Id)
            .OrderBy(m => m.DueDateUtc)
            .Select(m => new
            {
                m.Id,
                m.Title,
                m.Description,
                m.DueDateUtc,
                m.Status,
                TotalTasks = m.Tasks.Count,
                DoneTasks = m.Tasks.Count(t => t.Status == WorkTaskStatus.Done)
            })
            .ToListAsync(cancellationToken);

        var milestones = milestonesRaw
            .Select(m => new PublicMilestoneDto(
                m.Id,
                m.Title,
                m.Description,
                m.DueDateUtc,
                m.Status,
                m.TotalTasks,
                m.DoneTasks,
                MilestoneService.CalculateProgressPercent(m.TotalTasks, m.DoneTasks)))
            .ToList();

        return new PublicWorkspaceDto(
            workspace.Name,
            workspace.Tagline,
            workspace.Stage,
            workspace.AvatarPath,
            canvasItems,
            milestones);
    }

    private async Task<string> GenerateUniqueInviteCodeAsync(CancellationToken cancellationToken)
    {
        const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        while (true)
        {
            var chars = new char[8];
            for (var i = 0; i < chars.Length; i++)
            {
                chars[i] = alphabet[RandomNumberGenerator.GetInt32(alphabet.Length)];
            }

            var code = new string(chars);
            var exists = await db.Workspaces.AnyAsync(w => w.InviteCode == code, cancellationToken);
            if (!exists)
            {
                return code;
            }
        }
    }

    private static WorkspaceDto MapWorkspace(Workspace workspace, WorkspaceRole currentUserRole) => new(
        workspace.Id,
        workspace.Name,
        workspace.Tagline,
        workspace.Stage,
        workspace.InviteCode,
        workspace.PublicShareToken,
        workspace.IsPublicEnabled,
        workspace.AvatarPath,
        workspace.OwnerId,
        currentUserRole,
        workspace.Members.Count,
        workspace.CreatedAtUtc);
}