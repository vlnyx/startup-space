using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Workspaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;
using StartupSpace.Infrastructure.Persistence;

namespace StartupSpace.Tests;

public sealed class WorkspaceAccessServiceTests
{
    private static AppDbContext CreateInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task EnsureMemberAsync_ThrowsForbidden_WhenMentorRequestsMemberRole()
    {
        await using var db = CreateInMemoryDb();
        var workspace = new Workspace { Name = "Test Startup", InviteCode = "TEST1234" };
        var mentor = new User { Email = "mentor@test.com", FullName = "Mentor User" };

        db.Workspaces.Add(workspace);
        db.Users.Add(mentor);
        db.WorkspaceMembers.Add(new WorkspaceMember
        {
            WorkspaceId = workspace.Id,
            UserId = mentor.Id,
            Role = WorkspaceRole.Mentor
        });
        await db.SaveChangesAsync();

        var service = new WorkspaceAccessService(db);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            service.EnsureMemberAsync(workspace.Id, mentor.Id, WorkspaceRole.Member));
    }

    [Fact]
    public async Task EnsureMemberAsync_Succeeds_WhenFounderRequestsFounderRole()
    {
        await using var db = CreateInMemoryDb();
        var workspace = new Workspace { Name = "Test Startup", InviteCode = "TEST5678" };
        var founder = new User { Email = "founder@test.com", FullName = "Founder User" };

        db.Workspaces.Add(workspace);
        db.Users.Add(founder);
        db.WorkspaceMembers.Add(new WorkspaceMember
        {
            WorkspaceId = workspace.Id,
            UserId = founder.Id,
            Role = WorkspaceRole.Founder
        });
        await db.SaveChangesAsync();

        var service = new WorkspaceAccessService(db);
        var member = await service.EnsureMemberAsync(workspace.Id, founder.Id, WorkspaceRole.Founder);

        Assert.Equal(WorkspaceRole.Founder, member.Role);
    }
}