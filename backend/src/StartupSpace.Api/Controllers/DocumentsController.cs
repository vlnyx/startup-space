using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using StartupSpace.Api.Hubs;
using StartupSpace.Application.Docs;

namespace StartupSpace.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/workspaces/{workspaceId:guid}/docs")]
public sealed class DocumentsController(
    IDocumentService documentService,
    IHubContext<WorkspaceHub> hubContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DocumentDto>>> GetAll(
        Guid workspaceId,
        CancellationToken cancellationToken)
    {
        var docs = await documentService.GetDocumentsAsync(workspaceId, GetCurrentUserId(), cancellationToken);
        return Ok(docs);
    }

    [HttpPost]
    public async Task<ActionResult<DocumentDto>> Create(
        Guid workspaceId,
        [FromBody] CreateDocumentRequest request,
        CancellationToken cancellationToken)
    {
        var created = await documentService.CreateDocumentAsync(workspaceId, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(created);
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<DocumentDto>> Update(
        Guid workspaceId,
        Guid id,
        [FromBody] UpdateDocumentRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await documentService.UpdateDocumentAsync(workspaceId, id, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        Guid workspaceId,
        Guid id,
        CancellationToken cancellationToken)
    {
        await documentService.DeleteDocumentAsync(workspaceId, id, GetCurrentUserId(), cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return NoContent();
    }

    private Task NotifyWorkspaceChangedAsync(Guid workspaceId, CancellationToken cancellationToken) =>
        hubContext.Clients
            .Group($"workspace-{workspaceId}")
            .SendAsync("WorkspaceChanged", new { entity = "docs" }, cancellationToken);

    private Guid GetCurrentUserId()
    {
        var value = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);

        if (!Guid.TryParse(value, out var userId))
        {
            throw new UnauthorizedAccessException("Invalid user token.");
        }

        return userId;
    }
}