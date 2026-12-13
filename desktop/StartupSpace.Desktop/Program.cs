using Photino.NET;

namespace StartupSpace.Desktop;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        var startUrl = args.FirstOrDefault() ?? "http://localhost:3000";
        var iconPath = Path.Combine(AppContext.BaseDirectory, "icon.ico");

        var window = new PhotinoWindow()
            .SetTitle("StartupSpace — Desktop")
            .SetIconFile(iconPath)
            .SetUseOsDefaultSize(false)
            .SetSize(1366, 860)
            .Center()
            .SetResizable(true)
            .Load(startUrl);

        window.WaitForClose();
    }
}