using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Workspaces;

public sealed record CreateWorkspaceRequest(
    string Name,
    string? Tagline = null,
    WorkspaceStage Stage = WorkspaceStage.Idea);

public sealed record UpdateWorkspaceRequest(
    string? Name = null,
    string? Tagline = null,
    WorkspaceStage? Stage = null,
    bool? IsPublicEnabled = null);

public sealed record WorkspaceMemberDto(
    Guid UserId,
    string FullName,
    string Email,
    string RoleTitle,
    string? AvatarPath,
    WorkspaceRole Role,
    DateTime JoinedAtUtc);

public sealed record WorkspaceDto(
    Guid Id,
    string Name,
    string Tagline,
    WorkspaceStage Stage,
    string InviteCode,
    Guid PublicShareToken,
    bool IsPublicEnabled,
    string? AvatarPath,
    Guid OwnerId,
    WorkspaceRole CurrentUserRole,
    int MemberCount,
    DateTime CreatedAtUtc);

public sealed record WorkspaceDetailsDto(
    Guid Id,
    string Name,
    string Tagline,
    WorkspaceStage Stage,
    string InviteCode,
    Guid PublicShareToken,
    bool IsPublicEnabled,
    string? AvatarPath,
    Guid OwnerId,
    WorkspaceRole CurrentUserRole,
    DateTime CreatedAtUtc,
    IReadOnlyList<WorkspaceMemberDto> Members);