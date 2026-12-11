using StartupSpace.Domain.Enums;

namespace StartupSpace.Domain.Entities;

public class LeanCanvasItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkspaceId { get; set; }
    public LeanCanvasSection Section { get; set; }
    public string Content { get; set; } = string.Empty;
    public int Order { get; set; }
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public Workspace Workspace { get; set; } = null!;
}