namespace StartupSpace.Application.Workspaces;

public interface IWorkspaceService
{
    Task<IReadOnlyList<WorkspaceDto>> GetUserWorkspacesAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<WorkspaceDetailsDto> GetWorkspaceByIdAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken = default);
    Task<WorkspaceOverviewDto> GetWorkspaceOverviewAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken = default);
    Task<WorkspaceDto> CreateWorkspaceAsync(Guid userId, CreateWorkspaceRequest request, CancellationToken cancellationToken = default);
    Task<WorkspaceDto> UpdateWorkspaceAsync(Guid workspaceId, Guid userId, UpdateWorkspaceRequest request, CancellationToken cancellationToken = default);
    Task DeleteWorkspaceAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken = default);
    Task<WorkspaceDto> JoinByInviteCodeAsync(Guid userId, string inviteCode, CancellationToken cancellationToken = default);
    Task<WorkspaceDto> UpdateAvatarAsync(Guid workspaceId, Guid userId, string relativeAvatarPath, CancellationToken cancellationToken = default);
    Task<ShareSettingsDto> UpdateShareSettingsAsync(Guid workspaceId, Guid userId, UpdateShareSettingsRequest request, CancellationToken cancellationToken = default);
    Task<PublicWorkspaceDto> GetPublicWorkspaceAsync(string token, CancellationToken cancellationToken = default);
}