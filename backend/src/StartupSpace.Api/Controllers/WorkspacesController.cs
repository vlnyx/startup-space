using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using StartupSpace.Api.Hubs;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Workspaces;

namespace StartupSpace.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/workspaces")]
public sealed class WorkspacesController(
    IWorkspaceService workspaceService,
    IWebHostEnvironment env,
    IHubContext<WorkspaceHub> hubContext) : ControllerBase
{
    private static readonly HashSet<string> AllowedAvatarExtensions =
        new(StringComparer.OrdinalIgnoreCase) { ".png", ".jpg", ".jpeg", ".webp", ".svg" };

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<WorkspaceDto>>> GetMyWorkspaces(CancellationToken cancellationToken)
    {
        var workspaces = await workspaceService.GetUserWorkspacesAsync(GetCurrentUserId(), cancellationToken);
        return Ok(workspaces);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<WorkspaceDetailsDto>> GetById(Guid id, CancellationToken cancellationToken)
    {
        var workspace = await workspaceService.GetWorkspaceByIdAsync(id, GetCurrentUserId(), cancellationToken);
        return Ok(workspace);
    }

    [HttpGet("{id:guid}/overview")]
    public async Task<ActionResult<WorkspaceOverviewDto>> GetOverview(Guid id, CancellationToken cancellationToken)
    {
        var overview = await workspaceService.GetWorkspaceOverviewAsync(id, GetCurrentUserId(), cancellationToken);
        return Ok(overview);
    }

    [HttpPost]
    public async Task<ActionResult<WorkspaceDto>> Create(
        [FromBody] CreateWorkspaceRequest request,
        CancellationToken cancellationToken)
    {
        var created = await workspaceService.CreateWorkspaceAsync(GetCurrentUserId(), request, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<WorkspaceDto>> Update(
        Guid id,
        [FromBody] UpdateWorkspaceRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await workspaceService.UpdateWorkspaceAsync(id, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(id, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await workspaceService.DeleteWorkspaceAsync(id, GetCurrentUserId(), cancellationToken);
        return NoContent();
    }

    [HttpPost("join/{inviteCode}")]
    public async Task<ActionResult<WorkspaceDto>> Join(string inviteCode, CancellationToken cancellationToken)
    {
        var workspace = await workspaceService.JoinByInviteCodeAsync(GetCurrentUserId(), inviteCode, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspace.Id, cancellationToken);
        return Ok(workspace);
    }

    [HttpPost("{id:guid}/share")]
    public async Task<ActionResult<ShareSettingsDto>> UpdateShareSettings(
        Guid id,
        [FromBody] UpdateShareSettingsRequest request,
        CancellationToken cancellationToken)
    {
        var result = await workspaceService.UpdateShareSettingsAsync(id, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(id, cancellationToken);
        return Ok(result);
    }

    [HttpPost("{id:guid}/avatar")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<ActionResult<WorkspaceDto>> UploadAvatar(
        Guid id,
        IFormFile? file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            throw new BadRequestException("Avatar image file is required.");
        }

        var extension = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(extension) || !AllowedAvatarExtensions.Contains(extension))
        {
            throw new BadRequestException("Only .png, .jpg, .jpeg, .webp, and .svg files are allowed.");
        }

        var uploadsDir = Path.Combine(env.ContentRootPath, "uploads", "avatars");
        Directory.CreateDirectory(uploadsDir);

        var safeFileName = $"{Guid.NewGuid()}{extension.ToLowerInvariant()}";
        var fullPath = Path.Combine(uploadsDir, safeFileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var relativePath = $"/uploads/avatars/{safeFileName}";
        var updated = await workspaceService.UpdateAvatarAsync(id, GetCurrentUserId(), relativePath, cancellationToken);
        await NotifyWorkspaceChangedAsync(id, cancellationToken);
        return Ok(updated);
    }

    private Task NotifyWorkspaceChangedAsync(Guid workspaceId, CancellationToken cancellationToken) =>
        hubContext.Clients
            .Group($"workspace-{workspaceId}")
            .SendAsync("WorkspaceChanged", new { entity = "workspace" }, cancellationToken);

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