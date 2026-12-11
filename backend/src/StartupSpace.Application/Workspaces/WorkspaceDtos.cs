using StartupSpace.Application.Canvas;
using StartupSpace.Application.Milestones;
using StartupSpace.Application.Tasks;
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

public sealed record ActivityLogDto(
    Guid Id,
    Guid UserId,
    string UserFullName,
    string ActionType,
    string EntityTitle,
    DateTime CreatedAtUtc);

public sealed record WorkspaceOverviewDto(
    WorkspaceStage Stage,
    MilestoneDto? NearestActiveMilestone,
    int TotalTasks,
    int DoneTasks,
    int OverallProgressPercent,
    IReadOnlyList<TaskDto> MyTasks,
    IReadOnlyList<ActivityLogDto> RecentActivities);

public sealed record UpdateShareSettingsRequest(
    bool IsPublicEnabled,
    bool RegenerateToken = false);

public sealed record ShareSettingsDto(
    bool IsPublicEnabled,
    Guid PublicShareToken,
    string ShareUrl);

public sealed record PublicMilestoneDto(
    Guid Id,
    string Title,
    string Description,
    DateTime DueDateUtc,
    MilestoneStatus Status,
    int TotalTasks,
    int DoneTasks,
    int ProgressPercent);

public sealed record PublicWorkspaceDto(
    string Name,
    string Tagline,
    WorkspaceStage Stage,
    string? AvatarPath,
    IReadOnlyList<LeanCanvasItemDto> CanvasItems,
    IReadOnlyList<PublicMilestoneDto> Milestones);