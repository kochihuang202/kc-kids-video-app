const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

function buildGuiLauncher(destination, {development = false} = {}) {
  const compiler = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
  const output = path.resolve(destination);
  fs.mkdirSync(path.dirname(output), {recursive:true});
  execFileSync(compiler, ['/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',
    '/reference:System.Windows.Forms.dll', ...(development ? ['/define:INKBRIDGE_DEVELOPMENT'] : []),
    `/out:${output}`, path.join(__dirname,'InkBridgeLauncher.cs')], {windowsHide:true,stdio:'inherit'});
  return output;
}

if (require.main === module) {
  console.log(buildGuiLauncher(path.join(__dirname,'../../private-original-editor/launcher/InkBridge.exe'), {development:true}));
}
module.exports = {buildGuiLauncher};
