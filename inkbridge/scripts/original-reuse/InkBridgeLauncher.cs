using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

internal static class InkBridgeLauncher
{
    [STAThread]
    private static int Main()
    {
        try
        {
            string directory = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
            string root = Directory.GetParent(directory).FullName;
#if INKBRIDGE_DEVELOPMENT
            root = Directory.GetParent(root).FullName;
            string app = root;
            string runtime = Path.Combine(root, @"node_modules\electron\dist");
#else
            string app = Path.Combine(root, "app");
            string runtime = directory;
#endif
            string electron = Path.Combine(runtime, "electron.exe");
            string entry = Path.Combine(app, @"scripts\original-reuse\host.cjs");
            string editor = Path.Combine(app, @"private-original-editor\register-original.js");
            var launch = HiddenProcess(electron, Quote(entry), root);
            launch.EnvironmentVariables.Remove("ELECTRON_RUN_AS_NODE");
            launch.EnvironmentVariables["INKBRIDGE_ORIGINAL_VIEW"] = "board";
#if INKBRIDGE_DEVELOPMENT
            launch.EnvironmentVariables.Remove("INKBRIDGE_PORTABLE");
            launch.EnvironmentVariables["INKBRIDGE_ORIGINAL_PROBE_DATA"] = Path.Combine(root, @"private-original-editor\profiles\desktop");
#else
            string recovery = Path.Combine(root, "Recover-InkBridge.ps1");
            string powershell = Path.Combine(Environment.SystemDirectory, @"WindowsPowerShell\v1.0\powershell.exe");
            if (!File.Exists(recovery)) throw new FileNotFoundException("找不到 InkBridge 更新修復程式。");
            var repair = HiddenProcess(powershell, "-NoProfile -NonInteractive -File " + Quote(recovery) + " -InstallRoot " + Quote(root), root);
            repair.EnvironmentVariables.Remove("PSModulePath");
            using (var process = Process.Start(repair))
            {
                process.WaitForExit();
                if (process.ExitCode != 0) throw new InvalidOperationException("更新修復未完成。錯誤碼 " + process.ExitCode);
            }
            launch.EnvironmentVariables.Remove("INKBRIDGE_ORIGINAL_PROBE_DATA");
            launch.EnvironmentVariables["INKBRIDGE_PORTABLE"] = "1";
#endif
            if (!File.Exists(electron) || !File.Exists(entry) || !File.Exists(editor))
                throw new FileNotFoundException("程式檔案不完整。請先解壓縮整份 InkBridge ZIP，或確認開發版檔案已備妥。");
            using (Process.Start(launch)) { }
            return 0;
        }
        catch (Exception error)
        {
            MessageBox.Show(error.Message, "InkBridge 無法啟動", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static ProcessStartInfo HiddenProcess(string file, string arguments, string directory)
    {
        return new ProcessStartInfo(file, arguments) { WorkingDirectory = directory, UseShellExecute = false, CreateNoWindow = true };
    }

    private static string Quote(string path) { return "\"" + path + "\""; }
}
