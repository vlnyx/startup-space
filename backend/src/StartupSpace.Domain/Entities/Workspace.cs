using StartupSpace.Domain.Enums;

namespace StartupSpace.Domain.Entities;

public class Workspace
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Tagline { get; set; } = string.Empty;
    public WorkspaceStage Stage { get; set; } = WorkspaceStage.Idea;
    public string InviteCode { get; set; } = string.Empty;
    public Guid PublicShareToken { get; set; } = Guid.NewGuid();
    public bool IsPublicEnabled { get; set; }
    public string? AvatarPath { get; set; }
    public Guid OwnerId { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public User Owner { get; set; } = null!;
    public ICollection<WorkspaceMember> Members { get; set; } = new List<WorkspaceMember>();
}