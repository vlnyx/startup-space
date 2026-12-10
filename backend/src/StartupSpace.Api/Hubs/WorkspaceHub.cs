using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace StartupSpace.Api.Hubs;

[Authorize]
public sealed class WorkspaceHub : Hub;