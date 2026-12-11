using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Canvas;

public sealed record LeanCanvasItemDto(
    Guid Id,
    Guid WorkspaceId,
    LeanCanvasSection Section,
    string Content,
    int Order,
    DateTime UpdatedAtUtc);

public sealed record CreateLeanCanvasItemRequest(
    LeanCanvasSection Section,
    string Content,
    int? Order = null);

public sealed record UpdateLeanCanvasItemRequest(
    string? Content = null,
    int? Order = null);