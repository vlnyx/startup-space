using Microsoft.Extensions.DependencyInjection;
using StartupSpace.Application.Auth;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Application.Milestones;
using StartupSpace.Application.Tasks;
using StartupSpace.Application.Workspaces;

namespace StartupSpace.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IWorkspaceAccessService, WorkspaceAccessService>();
        services.AddScoped<IWorkspaceService, WorkspaceService>();
        services.AddScoped<IMilestoneService, MilestoneService>();
        services.AddScoped<ITaskService, TaskService>();
        return services;
    }
}