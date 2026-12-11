namespace StartupSpace.Application.Canvas;

public interface ILeanCanvasService
{
    Task<IReadOnlyList<LeanCanvasItemDto>> GetItemsAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken = default);
    Task<LeanCanvasItemDto> CreateItemAsync(Guid workspaceId, Guid userId, CreateLeanCanvasItemRequest request, CancellationToken cancellationToken = default);
    Task<LeanCanvasItemDto> UpdateItemAsync(Guid workspaceId, Guid itemId, Guid userId, UpdateLeanCanvasItemRequest request, CancellationToken cancellationToken = default);
    Task DeleteItemAsync(Guid workspaceId, Guid itemId, Guid userId, CancellationToken cancellationToken = default);
}