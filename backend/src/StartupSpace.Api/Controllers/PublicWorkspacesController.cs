using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StartupSpace.Application.Workspaces;

namespace StartupSpace.Api.Controllers;

[AllowAnonymous]
[ApiController]
[Route("api/public/workspaces")]
public sealed class PublicWorkspacesController(IWorkspaceService workspaceService) : ControllerBase
{
    [HttpGet("{token}")]
    public async Task<ActionResult<PublicWorkspaceDto>> GetByShareToken(
        string token,
        CancellationToken cancellationToken)
    {
        var dto = await workspaceService.GetPublicWorkspaceAsync(token, cancellationToken);
        return Ok(dto);
    }
}