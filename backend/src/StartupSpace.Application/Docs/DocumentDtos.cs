namespace StartupSpace.Application.Docs;

public sealed record DocumentDto(
    Guid Id,
    Guid WorkspaceId,
    string Title,
    string ContentMarkdown,
    Guid AuthorId,
    string AuthorName,
    DateTime UpdatedAtUtc);

public sealed record CreateDocumentRequest(
    string Title,
    string? ContentMarkdown = null);

public sealed record UpdateDocumentRequest(
    string? Title = null,
    string? ContentMarkdown = null);