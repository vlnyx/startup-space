using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Workspaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;
using StartupSpace.Infrastructure.Persistence;

namespace StartupSpace.Tests;

public sealed class PublicShareServiceTests
{
    private static AppDbContext CreateInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    [Fact]
    public async Task GetPublicWorkspaceAsync_ReturnsSafeDto_WithoutPrivateFields_WhenEnabled()
    {
        await using var db = CreateInMemoryDb();
        var token = Guid.NewGuid();
        var workspace = new Workspace
        {
            Name = "PulseAI",
            Tagline = "AI-помічник для студентів",
            Stage = WorkspaceStage.Mvp,
            InviteCode = "SECRET99",
            PublicShareToken = token,
            IsPublicEnabled = true
        };

        db.Workspaces.Add(workspace);
        db.LeanCanvasItems.Add(new LeanCanvasItem
        {
            WorkspaceId = workspace.Id,
            Section = LeanCanvasSection.Problem,
            Content = "Складно швидко готуватися до сесії",
            Order = 1
        });
        db.Milestones.Add(new Milestone
        {
            WorkspaceId = workspace.Id,
            Title = "MVP Реліз",
            DueDateUtc = DateTime.UtcNow.AddDays(10),
            Status = MilestoneStatus.Active
        });
        await db.SaveChangesAsync();

        var service = new WorkspaceService(db, new WorkspaceAccessService(db));
        var dto = await service.GetPublicWorkspaceAsync(token.ToString());

        Assert.Equal("PulseAI", dto.Name);
        Assert.Equal(WorkspaceStage.Mvp, dto.Stage);
        Assert.Single(dto.CanvasItems);
        Assert.Single(dto.Milestones);

        var propNames = typeof(PublicWorkspaceDto).GetProperties().Select(p => p.Name).ToHashSet();
        Assert.DoesNotContain("InviteCode", propNames);
        Assert.DoesNotContain("Members", propNames);
        Assert.DoesNotContain("Tasks", propNames);
    }

    [Fact]
    public async Task GetPublicWorkspaceAsync_ThrowsNotFound_WhenDisabledOrInvalidToken()
    {
        await using var db = CreateInMemoryDb();
        var disabledToken = Guid.NewGuid();

        db.Workspaces.Add(new Workspace
        {
            Name = "Private Startup",
            InviteCode = "PRIV0001",
            PublicShareToken = disabledToken,
            IsPublicEnabled = false
        });
        await db.SaveChangesAsync();

        var service = new WorkspaceService(db, new WorkspaceAccessService(db));

        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.GetPublicWorkspaceAsync(disabledToken.ToString()));

        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.GetPublicWorkspaceAsync(Guid.NewGuid().ToString()));

        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.GetPublicWorkspaceAsync("invalid-token-format"));
    }
}