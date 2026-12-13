using StartupSpace.Application.Milestones;

namespace StartupSpace.Tests;

public sealed class MilestoneProgressTests
{
    [Theory]
    [InlineData(0, 0, 0)]
    [InlineData(4, 0, 0)]
    [InlineData(4, 2, 50)]
    [InlineData(4, 4, 100)]
    public void CalculateProgressPercent_ReturnsExpectedPercentage(int totalTasks, int doneTasks, int expectedPercent)
    {
        var result = MilestoneService.CalculateProgressPercent(totalTasks, doneTasks);

        Assert.Equal(expectedPercent, result);
    }
}