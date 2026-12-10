using StartupSpace.Application.Milestones;

namespace StartupSpace.Tests;

public sealed class MilestoneProgressTests
{
    [Theory]
    [InlineData(0, 0, 0)]
    [InlineData(4, 0, 0)]
    [InlineData(4, 2, 50)]
    [InlineData(4, 4, 100)]
    public void CalculateProgressPercent_ReturnsExpectedPercentage(int total, int done, int expected)
    {
        var result = MilestoneService.CalculateProgressPercent(total, done);
        Assert.Equal(expected, result);
    }
}