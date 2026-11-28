const assert = require('node:assert/strict');
const {execFile} = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const {promisify} = require('node:util');
const {expect} = require('@playwright/test');
const exec = promisify(execFile);

async function checkGuiLauncher({install,data,active,env,closeUpdated}) {
  const launcher = path.join(install,'runtime','InkBridge.exe');
  const pe = await fs.readFile(launcher);
  assert.equal(pe.readUInt16LE(pe.readUInt32LE(0x3c)+24+68),2,'Windows GUI subsystem');

  // Reuse the verified signed job in the disposable install. Simulate an
  // interrupted replacement that moved the editor registry into the backup.
  const relative = 'app/private-original-editor/register-original.js';
  const target = path.join(install,relative);
  const job = path.join(data,'Updater','gui-recovery-test');
  await fs.mkdir(job);
  for(const name of ['helper.ps1','envelope.json','public.json']) {
    await fs.copyFile(path.join(active.jobDirectory,name),path.join(job,name));
  }
  const plan = JSON.parse(await fs.readFile(path.join(active.jobDirectory,'plan.json'),'utf8'));
  await fs.writeFile(path.join(job,'plan.json'),JSON.stringify({...plan,jobDirectory:job}));
  await fs.writeFile(path.join(job,'journal.json'),JSON.stringify({phase:'applying',applied:[{path:relative,existed:true}]}));
  await fs.writeFile(path.join(data,'Updater','active.json'),JSON.stringify({...active,jobDirectory:job}));
  const backup = path.join(job,'backup',relative);
  await fs.mkdir(path.dirname(backup),{recursive:true});
  await fs.rename(target,backup);
  const logs = path.join(data,'Logs','Diagnostics');
  const previous = new Set(await fs.readdir(logs));
  const launched = exec(launcher,[],{cwd:install,env,timeout:30000});
  launched.child.stdin.end();
  await launched;
  assert.equal(JSON.parse(await fs.readFile(path.join(job,'journal.json'),'utf8')).phase,'rolled-back');
  await fs.access(target);
  try {
    let pid;
    await expect.poll(async()=>{
      const log=(await fs.readdir(logs)).find(name=>name.endsWith('.jsonl')&&!previous.has(name));
      if(!log)return false;
      const logText=await fs.readFile(path.join(logs,log),'utf8');
      if(!logText.includes('"event":"window-loaded"'))return false;
      pid=JSON.parse(logText.split('\n')[0]).pid;
      return true;
    },{timeout:20000}).toBe(true);
    const command=exec('powershell.exe',['-NoProfile','-NonInteractive','-Command',`
Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public static class ConsoleProbe { [DllImport("kernel32.dll")] public static extern bool FreeConsole(); [DllImport("kernel32.dll",SetLastError=true)] public static extern bool AttachConsole(uint processId); }'
$target=Get-Process -Id ([int]$env:INKBRIDGE_GUI_TEST_PID) -ErrorAction Stop
if($target.MainWindowHandle -eq 0){throw 'No native InkBridge window'}
[void][ConsoleProbe]::FreeConsole()
$attached=[ConsoleProbe]::AttachConsole([uint32]$target.Id)
$code=[Runtime.InteropServices.Marshal]::GetLastWin32Error()
if($attached){[void][ConsoleProbe]::FreeConsole();throw 'InkBridge is attached to a console'}
if($code -ne 6){throw ('Unexpected console probe error '+$code)}
`],{env:{...env,INKBRIDGE_GUI_TEST_PID:String(pid)},windowsHide:true});
    command.child.stdin.end();
    await command;
  } finally { await closeUpdated(); }
  return {windowsGuiSubsystem:true,editorOpenedWithoutConsole:true,signedRecoveryRestoredRegistry:true};
}

module.exports={checkGuiLauncher};
