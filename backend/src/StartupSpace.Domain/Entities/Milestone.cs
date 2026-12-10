using StartupSpace.Domain.Enums;

namespace StartupSpace.Domain.Entities;

public class Milestone
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkspaceId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime DueDateUtc { get; set; }
    public MilestoneStatus Status { get; set; } = MilestoneStatus.Planned;

    public Workspace Workspace { get; set; } = null!;
    public ICollection<TaskItem> Tasks { get; set; } = new List<TaskItem>();
}