using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Milestones;

public sealed record MilestoneDto(
    Guid Id,
    Guid WorkspaceId,
    string Title,
    string Description,
    DateTime DueDateUtc,
    MilestoneStatus Status,
    int TotalTasks,
    int DoneTasks,
    int ProgressPercent);

public sealed record CreateMilestoneRequest(
    string Title,
    string? Description,
    DateTime DueDateUtc,
    MilestoneStatus Status = MilestoneStatus.Planned);

public sealed record UpdateMilestoneRequest(
    string? Title,
    string? Description,
    DateTime? DueDateUtc,
    MilestoneStatus? Status);