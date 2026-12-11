using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Canvas;

public sealed class LeanCanvasService(
    IAppDbContext db,
    IWorkspaceAccessService accessService) : ILeanCanvasService
{
    public async Task<IReadOnlyList<LeanCanvasItemDto>> GetItemsAsync(
        Guid workspaceId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        return await db.LeanCanvasItems
            .AsNoTracking()
            .Where(i => i.WorkspaceId == workspaceId)
            .OrderBy(i => i.Section)
            .ThenBy(i => i.Order)
            .ThenBy(i => i.UpdatedAtUtc)
            .Select(i => new LeanCanvasItemDto(
                i.Id,
                i.WorkspaceId,
                i.Section,
                i.Content,
                i.Order,
                i.UpdatedAtUtc))
            .ToListAsync(cancellationToken);
    }

    public async Task<LeanCanvasItemDto> CreateItemAsync(
        Guid workspaceId,
        Guid userId,
        CreateLeanCanvasItemRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        if (string.IsNullOrWhiteSpace(request.Content))
        {
            throw new BadRequestException("Canvas item content is required.");
        }

        var maxOrder = await db.LeanCanvasItems
            .Where(i => i.WorkspaceId == workspaceId && i.Section == request.Section)
            .Select(i => (int?)i.Order)
            .MaxAsync(cancellationToken);

        var item = new LeanCanvasItem
        {
            WorkspaceId = workspaceId,
            Section = request.Section,
            Content = request.Content.Trim(),
            Order = request.Order ?? ((maxOrder ?? 0) + 1),
            UpdatedAtUtc = DateTime.UtcNow
        };

        db.LeanCanvasItems.Add(item);
        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "UpdatedLeanCanvas",
            EntityTitle = $"{request.Section}: {Truncate(item.Content, 80)}",
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return MapDto(item);
    }

    public async Task<LeanCanvasItemDto> UpdateItemAsync(
        Guid workspaceId,
        Guid itemId,
        Guid userId,
        UpdateLeanCanvasItemRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var item = await db.LeanCanvasItems
            .FirstOrDefaultAsync(i => i.Id == itemId && i.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Lean Canvas item was not found.");

        if (request.Content is not null)
        {
            if (string.IsNullOrWhiteSpace(request.Content))
            {
                throw new BadRequestException("Canvas item content cannot be empty.");
            }
            item.Content = request.Content.Trim();
        }

        if (request.Order.HasValue)
        {
            item.Order = request.Order.Value;
        }

        item.UpdatedAtUtc = DateTime.UtcNow;

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "UpdatedLeanCanvas",
            EntityTitle = $"{item.Section}: {Truncate(item.Content, 80)}",
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return MapDto(item);
    }

    public async Task DeleteItemAsync(
        Guid workspaceId,
        Guid itemId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var item = await db.LeanCanvasItems
            .FirstOrDefaultAsync(i => i.Id == itemId && i.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Lean Canvas item was not found.");

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "UpdatedLeanCanvas",
            EntityTitle = $"Removed from {item.Section}",
            CreatedAtUtc = DateTime.UtcNow
        });

        db.LeanCanvasItems.Remove(item);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static LeanCanvasItemDto MapDto(LeanCanvasItem item) => new(
        item.Id,
        item.WorkspaceId,
        item.Section,
        item.Content,
        item.Order,
        item.UpdatedAtUtc);

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : $"{value[..maxLength]}...";
}