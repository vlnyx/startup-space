using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Application.Docs;

public sealed class DocumentService(
    IAppDbContext db,
    IWorkspaceAccessService accessService) : IDocumentService
{
    public async Task<IReadOnlyList<DocumentDto>> GetDocumentsAsync(
        Guid workspaceId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, null, cancellationToken);

        return await db.Documents
            .AsNoTracking()
            .Where(d => d.WorkspaceId == workspaceId)
            .OrderByDescending(d => d.UpdatedAtUtc)
            .Select(d => new DocumentDto(
                d.Id,
                d.WorkspaceId,
                d.Title,
                d.ContentMarkdown,
                d.AuthorId,
                d.Author.FullName,
                d.UpdatedAtUtc))
            .ToListAsync(cancellationToken);
    }

    public async Task<DocumentDto> CreateDocumentAsync(
        Guid workspaceId,
        Guid userId,
        CreateDocumentRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        if (string.IsNullOrWhiteSpace(request.Title))
        {
            throw new BadRequestException("Document title is required.");
        }

        var document = new Document
        {
            WorkspaceId = workspaceId,
            Title = request.Title.Trim(),
            ContentMarkdown = request.ContentMarkdown ?? string.Empty,
            AuthorId = userId,
            UpdatedAtUtc = DateTime.UtcNow
        };

        db.Documents.Add(document);
        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "CreatedDocument",
            EntityTitle = document.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        var authorName = await db.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => u.FullName)
            .FirstAsync(cancellationToken);

        return new DocumentDto(
            document.Id,
            document.WorkspaceId,
            document.Title,
            document.ContentMarkdown,
            document.AuthorId,
            authorName,
            document.UpdatedAtUtc);
    }

    public async Task<DocumentDto> UpdateDocumentAsync(
        Guid workspaceId,
        Guid documentId,
        Guid userId,
        UpdateDocumentRequest request,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var document = await db.Documents
            .Include(d => d.Author)
            .FirstOrDefaultAsync(d => d.Id == documentId && d.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Document was not found.");

        if (request.Title is not null)
        {
            if (string.IsNullOrWhiteSpace(request.Title))
            {
                throw new BadRequestException("Document title cannot be empty.");
            }
            document.Title = request.Title.Trim();
        }

        if (request.ContentMarkdown is not null)
        {
            document.ContentMarkdown = request.ContentMarkdown;
        }

        document.UpdatedAtUtc = DateTime.UtcNow;

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "UpdatedDocument",
            EntityTitle = document.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        await db.SaveChangesAsync(cancellationToken);

        return new DocumentDto(
            document.Id,
            document.WorkspaceId,
            document.Title,
            document.ContentMarkdown,
            document.AuthorId,
            document.Author.FullName,
            document.UpdatedAtUtc);
    }

    public async Task DeleteDocumentAsync(
        Guid workspaceId,
        Guid documentId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        await accessService.EnsureMemberAsync(workspaceId, userId, WorkspaceRole.Member, cancellationToken);

        var document = await db.Documents
            .FirstOrDefaultAsync(d => d.Id == documentId && d.WorkspaceId == workspaceId, cancellationToken)
            ?? throw new NotFoundException("Document was not found.");

        db.ActivityLogs.Add(new ActivityLog
        {
            WorkspaceId = workspaceId,
            UserId = userId,
            ActionType = "DeletedDocument",
            EntityTitle = document.Title,
            CreatedAtUtc = DateTime.UtcNow
        });

        db.Documents.Remove(document);
        await db.SaveChangesAsync(cancellationToken);
    }
}