using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace ScaffoldIntegrationTests;

/// <summary>
/// An app in sandbox/TestCRM, made with the templates, the framework and the npm packages of this checkout.
/// </summary>
internal static partial class ScaffoldedApp
{
    public const string PackageName = "testcrm";

    private static readonly string RepoRoot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
    private static readonly string Templates = Path.Combine(RepoRoot, "external", "eavfw-templates", "templates");
    private static readonly TimeSpan StepTimeout = TimeSpan.FromMinutes(15);

    /// <summary>The ports in the two launchSettings.json and in AppHost.cs.</summary>
    private static readonly HashSet<int> Ports = [5100, 7100, 15100, 15101, 17100, 19147, 19148, 20037, 21147, 21148, 22037];

    public static string Folder { get; } = Path.Combine(RepoRoot, "sandbox", "TestCRM");

    public static string PathOf(params string[] parts) => Path.Combine([Folder, .. parts]);

    public static string Run(string program, string arguments, TimeSpan? timeout = null) =>
        Command.Run(program, arguments, Folder, timeout ?? StepTimeout);

    public static void Make()
    {
        if (Directory.Exists(Folder))
            Directory.Delete(Folder, recursive: true);
        Directory.CreateDirectory(Folder);

        foreach (var template in new[] { "EAVFW", "EAVFW.NextJS" })
            Run("dotnet", $"new install \"{Path.Combine(Templates, template)}\" --force");

        // SQLite, unless you ask for another: it needs no server.
        var dataSource = Environment.GetEnvironmentVariable("EAVFW_TEST_DATA_SOURCE") ?? "sqlite";
        Run("dotnet",
            $"new eavfw --namespace TestCRM --appName Portal --databaseName {PackageName} --dataSource {dataSource} " +
            "--useLocalReferences --skipGitCommit --allow-scripts yes");

        UseLocalNpmPackages();
        MovePorts();

        Run("dotnet", "build TestCRM.sln");
        Run("npm", "install --force");
        // Here an error is easier to read than in the log of a resource.
        Run("npm", "run build-app");
    }

    /// <summary>
    /// Packs the @eavfw packages the portal asks for, as they would be on npm. This does not use "npm link", which
    /// changes the packages of the whole machine.
    /// </summary>
    private static void UseLocalNpmPackages()
    {
        var file = PathOf("apps", "TestCRM.Portal", "package.json");
        var package = JsonNode.Parse(File.ReadAllText(file))!;
        var dependencies = package["dependencies"]!.AsObject();
        var packed = PathOf("npm-packages");
        Directory.CreateDirectory(packed);

        foreach (var name in dependencies.Select(d => d.Key).Where(name => name.StartsWith("@eavfw/")).ToArray())
        {
            var output = Command.Run("npm", $"pack --json --ignore-scripts --workspace {name} --pack-destination \"{packed}\"",
                RepoRoot, StepTimeout);
            var tarball = TarballName().Match(output);
            Assert.IsTrue(tarball.Success, $"npm did not say what it packed for {name}");
            dependencies[name] = $"file:../../npm-packages/{tarball.Groups[1].Value}";
        }

        File.WriteAllText(file, package.ToJsonString(new() { WriteIndented = true }));
    }

    /// <summary>
    /// Another app from the template has the same ports. Set EAVFW_TEST_PORT_SHIFT to a number that is added to each,
    /// to run beside it.
    /// </summary>
    private static void MovePorts()
    {
        if (!int.TryParse(Environment.GetEnvironmentVariable("EAVFW_TEST_PORT_SHIFT"), out var shift))
            return;

        foreach (var file in new[]
        {
            PathOf("apps", "TestCRM.Portal", "Properties", "launchSettings.json"),
            PathOf("apps", "TestCRM.AppHost", "Properties", "launchSettings.json"),
            PathOf("apps", "TestCRM.AppHost", "AppHost.cs"),
        })
        {
            var text = PortNumber().Replace(File.ReadAllText(file),
                match => int.Parse(match.Value) is var port && Ports.Contains(port) ? $"{port + shift}" : match.Value);
            File.WriteAllText(file, text);
        }
    }

    [GeneratedRegex("\"filename\":\\s*\"([^\"]+)\"")]
    private static partial Regex TarballName();

    [GeneratedRegex(@"\b\d{4,5}\b")]
    private static partial Regex PortNumber();
}
