namespace StartupSpace.Application.Milestones;

public interface IMilestoneService
{
    Task<IReadOnlyList<MilestoneDto>> GetMilestonesAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken = default);
    Task<MilestoneDto> CreateMilestoneAsync(Guid workspaceId, Guid userId, CreateMilestoneRequest request, CancellationToken cancellationToken = default);
    Task<MilestoneDto> UpdateMilestoneAsync(Guid workspaceId, Guid milestoneId, Guid userId, UpdateMilestoneRequest request, CancellationToken cancellationToken = default);
    Task DeleteMilestoneAsync(Guid workspaceId, Guid milestoneId, Guid userId, CancellationToken cancellationToken = default);
}