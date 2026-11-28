const {_electron,expect}=require('@playwright/test'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const {publishUpdate}=require('./publish-update.cjs'),{createStorageSettings}=require('../../src/main/storage-settings.cjs'),{DatabaseSync}=require('node:sqlite');
const exec=promisify(execFile),sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
(async()=>{
 const project=path.resolve(__dirname,'../..'),build=JSON.parse(await fs.readFile(path.join(project,'release',process.env.INKBRIDGE_ACCEPT_CANDIDATE==='1'?'last-portable-candidate.json':'last-portable-build.json'))),root=await fs.mkdtemp(path.join(os.tmpdir(),'inkbridge-update-acceptance-')),install=path.join(root,'Program'),target=process.env.INKBRIDGE_UPDATE_BASE?build.directory:path.join(root,'Target'),exchange=path.join(root,'Exchange'),localAppData=path.join(root,'Local'),data=path.join(localAppData,'InkBridge');
 await fs.cp(process.env.INKBRIDGE_UPDATE_BASE||build.directory,install,{recursive:true});await fs.mkdir(path.join(target,'app'),{recursive:true});await fs.mkdir(exchange);await fs.mkdir(path.join(data,'Profile'),{recursive:true});
 const original=JSON.parse(await fs.readFile(path.join(install,'portable-build.json')));assert.ok(original.buildId,'requires the bootstrap update-capable package');
 let next;if(!process.env.INKBRIDGE_UPDATE_BASE){
 const packageFile=JSON.parse(await fs.readFile(path.join(install,'app/package.json')));packageFile.version='0.5.1';const packageBytes=Buffer.from(JSON.stringify(packageFile,null,2)),label=Buffer.from('{"testRelease":true}');await fs.writeFile(path.join(target,'app/package.json'),packageBytes);await fs.writeFile(path.join(target,'app/build-note.json'),label);
 next={...original,version:'0.5.1',releaseSequence:original.releaseSequence+1,createdAt:new Date().toISOString(),files:[...original.files.filter(f=>f.path!=='app/package.json'),{path:'app/package.json',bytes:packageBytes.length,sha256:sha(packageBytes)},{path:'app/build-note.json',bytes:label.length,sha256:sha(label)}].sort((a,b)=>a.path.localeCompare(b.path))};next.buildId=sha(JSON.stringify(next.files));await fs.writeFile(path.join(target,'portable-build.json'),JSON.stringify(next,null,2));
 }else next=JSON.parse(await fs.readFile(path.join(target,'portable-build.json')));
 const release=await publishUpdate({base:install,target,output:exchange,privateKey:path.join(project,'private-publisher/key.pem'),sequence:next.releaseSequence,zipOnly:!!process.env.INKBRIDGE_UPDATE_BASE});
 createStorageSettings({filename:path.join(data,'Profile/storage-settings.json'),localDirectory:data,applicationDirectory:path.join(install,'app')}).save(exchange);
 const env={...process.env,INKBRIDGE_PORTABLE:'1',INKBRIDGE_ORIGINAL_VIEW:'board',LOCALAPPDATA:localAppData};delete env.ELECTRON_RUN_AS_NODE;
 const app=await _electron.launch({args:[path.join(install,'app/scripts/original-reuse/host.cjs')],executablePath:path.join(install,'runtime/electron.exe'),env});let page;
 try{
  page=await app.firstWindow();page.setDefaultTimeout(15000);await page.waitForFunction(()=>window.__inkbridgeIntegrated?.ready);
  await expect(page.locator('#onedrive-save-indicator')).toHaveAttribute('data-notice','attention');await page.locator('#onedrive-save-indicator').click();
  await expect(page.getByRole('button',{name:'更新並重新啟動',exact:true})).toBeVisible();
  const box=await page.locator('#board').boundingBox();await page.mouse.dblclick(box.x+200,box.y+180);const editor=page.locator('#board [contenteditable=true]').first();await expect(editor).toBeVisible();await page.keyboard.insertText('程式更新前的中文筆記');await page.keyboard.press('Control+s');await page.evaluate(()=>window.__inkbridgeIntegrated.flush());
  await editor.click();await page.keyboard.press('End');await page.keyboard.insertText('，最後一筆也保留');
  await page.evaluate(()=>{window.__updateProbe=[];window.inkbridge.onOperation(v=>{if(v.key==='update')window.__updateProbe.push(v);});});
  const closed=app.waitForEvent('close',{timeout:90000});if(!await page.getByRole('button',{name:'更新並重新啟動',exact:true}).isVisible())await page.locator('#onedrive-save-indicator').click();const updateButton=page.getByRole('button',{name:'更新並重新啟動',exact:true});await expect(updateButton).toBeVisible();const updateBox=await updateButton.boundingBox();assert(updateBox);await page.mouse.click(updateBox.x+updateBox.width/2,updateBox.y+updateBox.height/2);await closed;
  const activeFile=path.join(data,'Updater/active.json');await expect.poll(()=>fs.readFile(activeFile,'utf8').then(()=>true).catch(()=>false),{timeout:30000}).toBe(true);const active=JSON.parse(await fs.readFile(activeFile));
  await expect.poll(()=>fs.readFile(path.join(active.jobDirectory,'result.json'),'utf8').then(s=>JSON.parse(s).success).catch(()=>false),{timeout:120000}).toBe(true);
  assert.equal(JSON.parse(await fs.readFile(path.join(install,'portable-build.json'))).buildId,next.buildId);const health=JSON.parse(await fs.readFile(path.join(active.jobDirectory,'health.json')));assert.equal(health.buildId,next.buildId);
  const db=new DatabaseSync(path.join(data,'Workspace/inkbridge.sqlite3'),{readOnly:true});try{assert.ok(db.prepare('SELECT body FROM contents').all().some(c=>c.body==='程式更新前的中文筆記，最後一筆也保留'));}finally{db.close();}
  const closeScript="$closed=0; Get-Process -Name electron -ErrorAction SilentlyContinue | ForEach-Object {try {if($_.Path -eq (Join-Path $env:INKBRIDGE_ACCEPT_INSTALL 'runtime\\electron.exe') -and $_.MainWindowHandle -ne 0){if($_.CloseMainWindow() -and $_.WaitForExit(15000)){$closed++}}}catch{}}; Write-Output $closed";
  const closeEnv={...process.env,INKBRIDGE_ACCEPT_INSTALL:install};delete closeEnv.PSModulePath;const command=exec('powershell.exe',['-NoProfile','-NonInteractive','-Command',closeScript],{env:closeEnv,windowsHide:true});command.child.stdin.end();const output=await command;assert.ok(Number(output.stdout.trim())>=1,'updated app must be a real visible native window');
 const guiLauncher=next.entry==='runtime/InkBridge.exe'?await require('./check-gui-launcher.cjs').checkGuiLauncher({install,data,active,env,closeUpdated:async()=>{
  const command=exec('powershell.exe',['-NoProfile','-NonInteractive','-Command',closeScript],{env:closeEnv,windowsHide:true});command.child.stdin.end();assert.ok(Number((await command).stdout.trim())>=1);
 }}):null;
 const result={fromVersion:original.version,toVersion:next.version,actualElectronUpdateButton:true,signedDeltaBytes:release.bytes,changedFiles:release.files,programRestartedHealthy:true,latestEditorTextPreserved:true,localSettingsPreserved:true,closedUpdatedWindowNormally:true,root,...(guiLauncher&&{guiLauncher})};
  if(process.env.INKBRIDGE_UPDATE_BASE){
   Object.assign(result,{format:'inkbridge-release-acceptance',baseBuildId:original.buildId,targetBuildId:next.buildId,baseDirectory:await fs.realpath(process.env.INKBRIDGE_UPDATE_BASE),targetDirectory:await fs.realpath(target),deltaName:path.basename(release.zip)});
   await fs.writeFile(path.join(root,'release-acceptance.json'),JSON.stringify(result,null,2),{flag:'wx'});
  }
  await fs.writeFile(path.join(project,'release/program-update-acceptance.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
 }catch(error){if(page&&!page.isClosed())console.error(await page.evaluate(()=>({probe:window.__updateProbe,notices:(window.__inkbridgeLampNotices||[]).map(n=>({title:n.title,detail:n.detail}))})));if(page&&!page.isClosed())await page.screenshot({path:path.join(root,'failure.png')}).catch(()=>{});await app.close().catch(()=>{});throw error;}
})().catch(error=>{console.error(error);process.exitCode=1;});
