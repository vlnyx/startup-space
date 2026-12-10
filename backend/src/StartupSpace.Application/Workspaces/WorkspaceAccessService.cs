using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Workspaces;

public sealed class WorkspaceAccessService(IAppDbContext db) : IWorkspaceAccessService
{
    public async Task<WorkspaceMember> EnsureMemberAsync(
        Guid workspaceId,
        Guid userId,
        WorkspaceRole? minRole = null,
        CancellationToken cancellationToken = default)
    {
        var workspaceExists = await db.Workspaces
            .AsNoTracking()
            .AnyAsync(w => w.Id == workspaceId, cancellationToken);

        if (!workspaceExists)
        {
            throw new NotFoundException($"Workspace '{workspaceId}' was not found.");
        }

        var member = await db.WorkspaceMembers
            .FirstOrDefaultAsync(wm => wm.WorkspaceId == workspaceId && wm.UserId == userId, cancellationToken);

        if (member is null)
        {
            throw new ForbiddenException("You do not have access to this workspace.");
        }

        if (minRole.HasValue && GetRoleRank(member.Role) < GetRoleRank(minRole.Value))
        {
            throw new ForbiddenException($"Insufficient permissions. Required role: {minRole.Value}.");
        }

        return member;
    }

    private static int GetRoleRank(WorkspaceRole role) => role switch
    {
        WorkspaceRole.Mentor => 1,
        WorkspaceRole.Member => 2,
        WorkspaceRole.Founder => 3,
        _ => 0
    };
}