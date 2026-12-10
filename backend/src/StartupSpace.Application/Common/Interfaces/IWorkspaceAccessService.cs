using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Common.Interfaces;

public interface IWorkspaceAccessService
{
    Task<WorkspaceMember> EnsureMemberAsync(
        Guid workspaceId,
        Guid userId,
        WorkspaceRole? minRole = null,
        CancellationToken cancellationToken = default);
}