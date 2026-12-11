using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using StartupSpace.Api.Hubs;
using StartupSpace.Application.Canvas;

namespace StartupSpace.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/workspaces/{workspaceId:guid}/canvas")]
public sealed class LeanCanvasController(
    ILeanCanvasService canvasService,
    IHubContext<WorkspaceHub> hubContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<LeanCanvasItemDto>>> GetAll(
        Guid workspaceId,
        CancellationToken cancellationToken)
    {
        var items = await canvasService.GetItemsAsync(workspaceId, GetCurrentUserId(), cancellationToken);
        return Ok(items);
    }

    [HttpPost]
    public async Task<ActionResult<LeanCanvasItemDto>> Create(
        Guid workspaceId,
        [FromBody] CreateLeanCanvasItemRequest request,
        CancellationToken cancellationToken)
    {
        var created = await canvasService.CreateItemAsync(workspaceId, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(created);
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<LeanCanvasItemDto>> Update(
        Guid workspaceId,
        Guid id,
        [FromBody] UpdateLeanCanvasItemRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await canvasService.UpdateItemAsync(workspaceId, id, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        Guid workspaceId,
        Guid id,
        CancellationToken cancellationToken)
    {
        await canvasService.DeleteItemAsync(workspaceId, id, GetCurrentUserId(), cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return NoContent();
    }

    private Task NotifyWorkspaceChangedAsync(Guid workspaceId, CancellationToken cancellationToken) =>
        hubContext.Clients
            .Group($"workspace-{workspaceId}")
            .SendAsync("WorkspaceChanged", new { entity = "canvas" }, cancellationToken);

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