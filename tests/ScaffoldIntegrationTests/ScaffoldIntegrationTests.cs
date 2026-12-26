namespace ScaffoldIntegrationTests;

/// <summary>
/// Makes an app as a developer does, from the code in this checkout. The app stays in sandbox/TestCRM, so you can look at
/// it afterwards.
/// </summary>
[TestClass]
public class ScaffoldIntegrationTests
{
    [ClassInitialize]
    public static void MakeTheApp(TestContext context) => ScaffoldedApp.Make();

    /// <summary>The app is made and built. Nothing is started.</summary>
    [TestMethod]
    public void ScaffoldAndRunSmokeTest()
    {
        foreach (var file in new[]
        {
            "aspire.config.json",
            "AGENTS.md",
            ".claude/skills/add-test-users/SKILL.md",
            "apps/TestCRM.AppHost/testusers.json",
            "src/TestCRM.Models/obj/manifest.g.json",
            // The pages of the portal: the start page, sign-in, and the one for lists and records.
            "apps/TestCRM.Portal/wwwroot/index.html",
            "apps/TestCRM.Portal/wwwroot/account/login/index.html",
            "apps/TestCRM.Portal/wwwroot/entities/[...path]/index.html",
        })
            Assert.IsTrue(File.Exists(ScaffoldedApp.PathOf(file)), $"The app has no {file}");

        // Every file of the app that a person reads has its names filled in.
        foreach (var file in Directory.EnumerateFiles(ScaffoldedApp.Folder, "*.md", new EnumerationOptions
                 {
                     RecurseSubdirectories = true,
                     AttributesToSkip = FileAttributes.None,
                 }).Where(file => !file.Contains("node_modules")))
            Assert.IsFalse(File.ReadAllText(file).Contains("__EAVFW__"), $"{file} has a name of the template left");
    }

    /// <summary>The test of the app itself: everything starts, a test user signs in with Microsoft and saves a record.</summary>
    [TestMethod]
    [Timeout(30 * 60_000)]
    public void ScaffoldAndRunFullE2E()
    {
        ScaffoldedApp.Run("dotnet",
            "test tests/TestCRM.AppHost.Tests --no-build --logger \"console;verbosity=detailed\"", TimeSpan.FromMinutes(28));

        foreach (var picture in new[] { "1-signed-in.png", "2-saved.png" })
            Assert.IsTrue(File.Exists(ScaffoldedApp.PathOf("screenshots", picture)), $"The test took no {picture}");
    }
}
