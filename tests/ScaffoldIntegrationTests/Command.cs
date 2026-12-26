using System.Diagnostics;
using System.Text;

namespace ScaffoldIntegrationTests;

/// <summary>Runs a program, and stops the test with what it wrote when it fails.</summary>
internal static class Command
{
    /// <summary>
    /// For the last lines. "dotnet" leaves build servers behind that keep the output open, so waiting for its end can take
    /// for ever.
    /// </summary>
    private static readonly TimeSpan LastLinesTimeout = TimeSpan.FromSeconds(5);

    public static string Run(string program, string arguments, string folder, TimeSpan timeout)
    {
        var start = new ProcessStartInfo(program, arguments)
        {
            WorkingDirectory = folder,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
        };
        // Enough memory for the build of Next.js.
        start.Environment["NODE_OPTIONS"] = "--max-old-space-size=4096";
        start.Environment["MSBUILDDISABLENODEREUSE"] = "1";

        var output = new StringBuilder();
        var openStreams = new CountdownEvent(2);
        void Keep(string? line)
        {
            lock (output)
            {
                if (line is not null) output.AppendLine(line);
                else if (!openStreams.IsSet) openStreams.Signal();
            }
        }

        var process = new Process { StartInfo = start };
        process.OutputDataReceived += (_, e) => Keep(e.Data);
        process.ErrorDataReceived += (_, e) => Keep(e.Data);

        Console.WriteLine($"> {program} {arguments}");
        process.Start();
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();

        var isDone = process.WaitForExit(timeout);
        if (!isDone)
            process.Kill(entireProcessTree: true);
        openStreams.Wait(LastLinesTimeout);
        process.CancelOutputRead();
        process.CancelErrorRead();

        string text;
        lock (output) text = output.ToString();
        Console.WriteLine(text);

        if (!isDone || process.ExitCode != 0)
        {
            var problem = isDone ? $"exit code {process.ExitCode}" : $"not done after {timeout}";
            Assert.Fail($"'{program} {arguments}': {problem}\n{LastLines(text, 80)}");
        }
        return text;
    }

    private static string LastLines(string text, int count) =>
        string.Join('\n', text.TrimEnd().Split('\n').TakeLast(count));
}
