using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using StartupSpace.Api.Hubs;
using StartupSpace.Application.Tasks;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/workspaces/{workspaceId:guid}/tasks")]
public sealed class TasksController(
    ITaskService taskService,
    IHubContext<WorkspaceHub> hubContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TaskDto>>> GetAll(
        Guid workspaceId,
        [FromQuery] WorkTaskStatus? status,
        [FromQuery] Guid? assigneeId,
        [FromQuery] TaskPriority? priority,
        [FromQuery] Guid? milestoneId,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var filter = new TaskFilterQuery(status, assigneeId, priority, milestoneId, search);
        var tasks = await taskService.GetTasksAsync(workspaceId, GetCurrentUserId(), filter, cancellationToken);
        return Ok(tasks);
    }

    [HttpPost]
    public async Task<ActionResult<TaskDto>> Create(
        Guid workspaceId,
        [FromBody] CreateTaskRequest request,
        CancellationToken cancellationToken)
    {
        var created = await taskService.CreateTaskAsync(workspaceId, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(created);
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<TaskDto>> Update(
        Guid workspaceId,
        Guid id,
        [FromBody] UpdateTaskRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await taskService.UpdateTaskAsync(workspaceId, id, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        Guid workspaceId,
        Guid id,
        CancellationToken cancellationToken)
    {
        await taskService.DeleteTaskAsync(workspaceId, id, GetCurrentUserId(), cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return NoContent();
    }

    [HttpPatch("{id:guid}/move")]
    public async Task<ActionResult<TaskDto>> Move(
        Guid workspaceId,
        Guid id,
        [FromBody] MoveTaskRequest request,
        CancellationToken cancellationToken)
    {
        var moved = await taskService.MoveTaskAsync(workspaceId, id, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(moved);
    }

    [HttpGet("{taskId:guid}/comments")]
    public async Task<ActionResult<IReadOnlyList<TaskCommentDto>>> GetComments(
        Guid workspaceId,
        Guid taskId,
        CancellationToken cancellationToken)
    {
        var comments = await taskService.GetCommentsAsync(workspaceId, taskId, GetCurrentUserId(), cancellationToken);
        return Ok(comments);
    }

    [HttpPost("{taskId:guid}/comments")]
    public async Task<ActionResult<TaskCommentDto>> AddComment(
        Guid workspaceId,
        Guid taskId,
        [FromBody] CreateTaskCommentRequest request,
        CancellationToken cancellationToken)
    {
        var created = await taskService.AddCommentAsync(workspaceId, taskId, GetCurrentUserId(), request, cancellationToken);
        await NotifyWorkspaceChangedAsync(workspaceId, cancellationToken);
        return Ok(created);
    }

    private Task NotifyWorkspaceChangedAsync(Guid workspaceId, CancellationToken cancellationToken) =>
        hubContext.Clients
            .Group($"workspace-{workspaceId}")
            .SendAsync("WorkspaceChanged", new { entity = "tasks" }, cancellationToken);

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