using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;

namespace StartupSpace.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options)
    : DbContext(options), IAppDbContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Workspace> Workspaces => Set<Workspace>();
    public DbSet<WorkspaceMember> WorkspaceMembers => Set<WorkspaceMember>();
    public DbSet<Milestone> Milestones => Set<Milestone>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<TaskComment> TaskComments => Set<TaskComment>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();
    public DbSet<LeanCanvasItem> LeanCanvasItems => Set<LeanCanvasItem>();
    public DbSet<Document> Documents => Set<Document>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.Id);
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.Email).HasMaxLength(256).IsRequired();
            entity.Property(u => u.PasswordHash).IsRequired();
            entity.Property(u => u.FullName).HasMaxLength(150).IsRequired();
            entity.Property(u => u.RoleTitle).HasMaxLength(100);
            entity.Property(u => u.AvatarPath).HasMaxLength(500);
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.HasKey(rt => rt.Id);
            entity.HasIndex(rt => rt.TokenHash).IsUnique();
            entity.Property(rt => rt.TokenHash).HasMaxLength(128).IsRequired();
            entity.HasOne(rt => rt.User)
                .WithMany(u => u.RefreshTokens)
                .HasForeignKey(rt => rt.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Workspace>(entity =>
        {
            entity.HasKey(w => w.Id);
            entity.HasIndex(w => w.InviteCode).IsUnique();
            entity.HasIndex(w => w.PublicShareToken).IsUnique();
            entity.Property(w => w.Name).HasMaxLength(120).IsRequired();
            entity.Property(w => w.Tagline).HasMaxLength(250);
            entity.Property(w => w.InviteCode).HasMaxLength(32).IsRequired();
            entity.Property(w => w.AvatarPath).HasMaxLength(500);
            entity.Property(w => w.Stage).HasConversion<string>().HasMaxLength(32);
            entity.HasOne(w => w.Owner)
                .WithMany(u => u.OwnedWorkspaces)
                .HasForeignKey(w => w.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<WorkspaceMember>(entity =>
        {
            entity.HasKey(wm => new { wm.WorkspaceId, wm.UserId });
            entity.Property(wm => wm.Role).HasConversion<string>().HasMaxLength(32);
            entity.HasOne(wm => wm.Workspace)
                .WithMany(w => w.Members)
                .HasForeignKey(wm => wm.WorkspaceId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(wm => wm.User)
                .WithMany(u => u.WorkspaceMemberships)
                .HasForeignKey(wm => wm.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Milestone>(entity =>
        {
            entity.HasKey(m => m.Id);
            entity.HasIndex(m => new { m.WorkspaceId, m.DueDateUtc });
            entity.Property(m => m.Title).HasMaxLength(160).IsRequired();
            entity.Property(m => m.Description).HasMaxLength(2000);
            entity.Property(m => m.Status).HasConversion<string>().HasMaxLength(32);
            entity.HasOne(m => m.Workspace)
                .WithMany()
                .HasForeignKey(m => m.WorkspaceId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TaskItem>(entity =>
        {
            entity.HasKey(t => t.Id);
            entity.HasIndex(t => new { t.WorkspaceId, t.Status, t.Position });
            entity.Property(t => t.Title).HasMaxLength(200).IsRequired();
            entity.Property(t => t.DescriptionMarkdown).HasMaxLength(10000);
            entity.Property(t => t.Status).HasConversion<string>().HasMaxLength(32);
            entity.Property(t => t.Priority).HasConversion<string>().HasMaxLength(32);
            entity.HasOne(t => t.Workspace)
                .WithMany()
                .HasForeignKey(t => t.WorkspaceId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(t => t.Milestone)
                .WithMany(m => m.Tasks)
                .HasForeignKey(t => t.MilestoneId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(t => t.Assignee)
                .WithMany()
                .HasForeignKey(t => t.AssigneeId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<TaskComment>(entity =>
        {
            entity.HasKey(c => c.Id);
            entity.HasIndex(c => new { c.TaskId, c.CreatedAtUtc });
            entity.Property(c => c.Content).HasMaxLength(4000).IsRequired();
            entity.HasOne(c => c.Task)
                .WithMany(t => t.Comments)
                .HasForeignKey(c => c.TaskId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(c => c.Author)
                .WithMany()
                .HasForeignKey(c => c.AuthorId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ActivityLog>(entity =>
        {
            entity.HasKey(a => a.Id);
            entity.HasIndex(a => new { a.WorkspaceId, a.CreatedAtUtc });
            entity.Property(a => a.ActionType).HasMaxLength(64).IsRequired();
            entity.Property(a => a.EntityTitle).HasMaxLength(250).IsRequired();
            entity.HasOne(a => a.Workspace)
                .WithMany()
                .HasForeignKey(a => a.WorkspaceId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(a => a.User)
                .WithMany()
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<LeanCanvasItem>(entity =>
        {
            entity.HasKey(i => i.Id);
            entity.HasIndex(i => new { i.WorkspaceId, i.Section, i.Order });
            entity.Property(i => i.Section).HasConversion<string>().HasMaxLength(40);
            entity.Property(i => i.Content).HasMaxLength(1000).IsRequired();
            entity.HasOne(i => i.Workspace)
                .WithMany()
                .HasForeignKey(i => i.WorkspaceId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Document>(entity =>
        {
            entity.HasKey(d => d.Id);
            entity.HasIndex(d => new { d.WorkspaceId, d.UpdatedAtUtc });
            entity.Property(d => d.Title).HasMaxLength(200).IsRequired();
            entity.Property(d => d.ContentMarkdown).HasMaxLength(100000);
            entity.HasOne(d => d.Workspace)
                .WithMany()
                .HasForeignKey(d => d.WorkspaceId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(d => d.Author)
                .WithMany()
                .HasForeignKey(d => d.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}