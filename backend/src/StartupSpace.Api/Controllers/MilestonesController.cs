using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using StartupSpace.Api.Hubs;
using StartupSpace.Application.Milestones;

namespace StartupSpace.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/workspaces/{workspaceId:guid}/milestones")]
public sealed class MilestonesController(
    IMilestoneService milestoneService,
    IHubContext<WorkspaceHub> hubContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MilestoneDto>>> GetAll(
        Guid workspaceId,
        CancellationToken cancellationToken)
    {
        var items = await milestoneService.GetMilestonesAsync(workspaceId, GetCurrentUserId(), cancellationToken);
        return Ok(items);
    }

    [HttpPost]
    public async Task<ActionResult<MilestoneDto>> Create(
        Guid workspaceId,
        [FromBody] CreateMilestoneRequest request,
        CancellationToken cancellationToken)
    {
        var created = await milestoneService.CreateMilestoneAsync(workspaceId, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(created);
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<MilestoneDto>> Update(
        Guid workspaceId,
        Guid id,
        [FromBody] UpdateMilestoneRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await milestoneService.UpdateMilestoneAsync(workspaceId, id, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        Guid workspaceId,
        Guid id,
        CancellationToken cancellationToken)
    {
        await milestoneService.DeleteMilestoneAsync(workspaceId, id, GetCurrentUserId(), cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return NoContent();
    }

    private Task NotifyWorkspaceChangedAsync(Guid workspaceId, CancellationToken cancellationToken) =>
        hubContext.Clients
            .Group($"workspace-{workspaceId}")
            .SendAsync("WorkspaceChanged", new { entity = "milestones" }, cancellationToken);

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