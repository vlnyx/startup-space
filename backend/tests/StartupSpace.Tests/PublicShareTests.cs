using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Workspaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;
using StartupSpace.Infrastructure.Persistence;

namespace StartupSpace.Tests;

public sealed class PublicShareTests
{
    private static AppDbContext CreateInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task GetPublicWorkspaceAsync_ReturnsSafeDto_WhenPublicEnabled()
    {
        await using var db = CreateInMemoryDb();
        var token = Guid.NewGuid();
        var workspace = new Workspace
        {
            Name = "Bauhelm",
            Tagline = "Швидкий будівельний кошторис",
            Stage = WorkspaceStage.Mvp,
            InviteCode = "INV12345",
            PublicShareToken = token,
            IsPublicEnabled = true
        };
        db.Workspaces.Add(workspace);
        db.LeanCanvasItems.Add(new LeanCanvasItem
        {
            WorkspaceId = workspace.Id,
            Section = LeanCanvasSection.Problem,
            Content = "Довгий ручний підрахунок матеріалів",
            Order = 1
        });
        await db.SaveChangesAsync();

        var service = new WorkspaceService(db, new WorkspaceAccessService(db));
        var result = await service.GetPublicWorkspaceAsync(token.ToString());

        Assert.Equal("Bauhelm", result.Name);
        Assert.Equal(WorkspaceStage.Mvp, result.Stage);
        Assert.Single(result.CanvasItems);
    }

    [Fact]
    public async Task GetPublicWorkspaceAsync_ThrowsNotFound_WhenDisabledOrInvalid()
    {
        await using var db = CreateInMemoryDb();
        var token = Guid.NewGuid();
        db.Workspaces.Add(new Workspace
        {
            Name = "Private Startup",
            InviteCode = "PRIV9999",
            PublicShareToken = token,
            IsPublicEnabled = false
        });
        await db.SaveChangesAsync();

        var service = new WorkspaceService(db, new WorkspaceAccessService(db));

        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.GetPublicWorkspaceAsync(token.ToString()));

        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.GetPublicWorkspaceAsync("not-a-valid-guid"));
    }
}