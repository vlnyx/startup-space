using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Canvas;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Tasks;
using StartupSpace.Application.Workspaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;
using StartupSpace.Infrastructure.Persistence;

namespace StartupSpace.Tests;

public sealed class WorkspaceAccessTests
{
    private static AppDbContext CreateInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    private static async Task<(Workspace Workspace, User Founder, User Member, User Mentor)> SeedWorkspaceWithRolesAsync(AppDbContext db)
    {
        var founder = new User { Email = "founder@test.dev", FullName = "Founder User" };
        var member = new User { Email = "member@test.dev", FullName = "Member User" };
        var mentor = new User { Email = "mentor@test.dev", FullName = "Mentor User" };

        var workspace = new Workspace
        {
            Name = "Test Startup",
            InviteCode = "TEST1234",
            OwnerId = founder.Id
        };

        db.Users.AddRange(founder, member, mentor);
        db.Workspaces.Add(workspace);
        db.WorkspaceMembers.AddRange(
            new WorkspaceMember { WorkspaceId = workspace.Id, UserId = founder.Id, Role = WorkspaceRole.Founder },
            new WorkspaceMember { WorkspaceId = workspace.Id, UserId = member.Id, Role = WorkspaceRole.Member },
            new WorkspaceMember { WorkspaceId = workspace.Id, UserId = mentor.Id, Role = WorkspaceRole.Mentor }
        );

        await db.SaveChangesAsync();
        return (workspace, founder, member, mentor);
    }

    [Fact]
    public async Task Founder_HasFullAccess_CanCreateTaskAndManagePublicShare()
    {
        await using var db = CreateInMemoryDb();
        var (workspace, founder, _, _) = await SeedWorkspaceWithRolesAsync(db);

        var accessService = new WorkspaceAccessService(db);
        var taskService = new TaskService(db, accessService);
        var workspaceService = new WorkspaceService(db, accessService);

        var task = await taskService.CreateTaskAsync(workspace.Id, founder.Id, new CreateTaskRequest("Founder Task"));
        var share = await workspaceService.UpdateShareSettingsAsync(
            workspace.Id,
            founder.Id,
            new UpdateShareSettingsRequest(IsPublicEnabled: true, RegenerateToken: true));

        Assert.Equal("Founder Task", task.Title);
        Assert.True(share.IsPublicEnabled);
    }

    [Fact]
    public async Task Member_CanCreateTask_ButGetsForbiddenOnPublicShare()
    {
        await using var db = CreateInMemoryDb();
        var (workspace, _, member, _) = await SeedWorkspaceWithRolesAsync(db);

        var accessService = new WorkspaceAccessService(db);
        var taskService = new TaskService(db, accessService);
        var workspaceService = new WorkspaceService(db, accessService);

        var task = await taskService.CreateTaskAsync(workspace.Id, member.Id, new CreateTaskRequest("Member Task"));
        Assert.Equal("Member Task", task.Title);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            workspaceService.UpdateShareSettingsAsync(
                workspace.Id,
                member.Id,
                new UpdateShareSettingsRequest(IsPublicEnabled: true)));
    }

    [Fact]
    public async Task Mentor_GetsForbidden_WhenCreatingTaskOrEditingCanvas()
    {
        await using var db = CreateInMemoryDb();
        var (workspace, _, _, mentor) = await SeedWorkspaceWithRolesAsync(db);

        var accessService = new WorkspaceAccessService(db);
        var taskService = new TaskService(db, accessService);
        var canvasService = new LeanCanvasService(db, accessService);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            taskService.CreateTaskAsync(workspace.Id, mentor.Id, new CreateTaskRequest("Forbidden Task")));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            canvasService.CreateItemAsync(
                workspace.Id,
                mentor.Id,
                new CreateLeanCanvasItemRequest(LeanCanvasSection.Problem, "Forbidden Canvas Item")));
    }
}