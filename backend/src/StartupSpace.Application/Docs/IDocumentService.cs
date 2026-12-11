namespace StartupSpace.Application.Docs;

public interface IDocumentService
{
    Task<IReadOnlyList<DocumentDto>> GetDocumentsAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken = default);
    Task<DocumentDto> CreateDocumentAsync(Guid workspaceId, Guid userId, CreateDocumentRequest request, CancellationToken cancellationToken = default);
    Task<DocumentDto> UpdateDocumentAsync(Guid workspaceId, Guid documentId, Guid userId, UpdateDocumentRequest request, CancellationToken cancellationToken = default);
    Task DeleteDocumentAsync(Guid workspaceId, Guid documentId, Guid userId, CancellationToken cancellationToken = default);
}