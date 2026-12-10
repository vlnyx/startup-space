using System.Collections.Concurrent;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace StartupSpace.Api.Hubs;

public record OnlineUserDto(Guid UserId, string FullName);

[Authorize]
public sealed class WorkspaceHub : Hub
{
    private static readonly ConcurrentDictionary<string, (Guid WorkspaceId, OnlineUserDto User)> Connections = new();

    public async Task JoinWorkspace(Guid workspaceId, string fullName)
    {
        var userId = Guid.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var groupName = $"workspace-{workspaceId}";
        await Groups.AddToGroupAsync(Context.ConnectionId, groupName);
        Connections[Context.ConnectionId] = (workspaceId, new OnlineUserDto(userId, fullName));
        await BroadcastPresenceAsync(workspaceId);
    }

    public async Task LeaveWorkspace(Guid workspaceId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"workspace-{workspaceId}");
        Connections.TryRemove(Context.ConnectionId, out _);
        await BroadcastPresenceAsync(workspaceId);
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (Connections.TryRemove(Context.ConnectionId, out var entry))
        {
            await BroadcastPresenceAsync(entry.WorkspaceId);
        }
        await base.OnDisconnectedAsync(exception);
    }

    private Task BroadcastPresenceAsync(Guid workspaceId)
    {
        var onlineUsers = Connections.Values
            .Where(x => x.WorkspaceId == workspaceId)
            .Select(x => x.User)
            .DistinctBy(u => u.UserId)
            .ToList();

        return Clients.Group($"workspace-{workspaceId}").SendAsync("PresenceChanged", onlineUsers);
    }
}