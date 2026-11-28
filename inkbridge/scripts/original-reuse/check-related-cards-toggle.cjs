const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {_electron, expect} = require('@playwright/test');
const {WorkspaceDatabase} = require('../../src/main/database.cjs');

async function main() {
  const tmp = await fs.realpath(os.tmpdir());
  const profile = await fs.mkdtemp(path.join(tmp, 'inkbridge-original-modules-reference-toggle-'));
  const db = new WorkspaceDatabase(path.join(profile,'Workspace','inkbridge.sqlite3'));
  db.commit({requestId:randomUUID(),baseRevision:0,operations:[
    {type:'putContent',data:{id:'source-note',title:'測試相關卡',body:'保留筆記',kind:'text',tone:'sage'}},
    {type:'putInstance',data:{id:'placement',contentId:'source-note',boardId:'board-main',x:50,y:70,width:400,height:150,z:0}},
  ]});
  db.close();
  const env = {...process.env,INKBRIDGE_ORIGINAL_VIEW:'board',INKBRIDGE_ORIGINAL_PROBE_DATA:profile};
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.INKBRIDGE_PORTABLE;
  let app;
  const build = process.env.INKBRIDGE_TEST_BUILD;
  try {
    app = await _electron.launch({args:[build?path.join(build,'app/scripts/original-reuse/host.cjs'):path.join(__dirname,'host.cjs')],executablePath:build?path.join(build,'runtime/electron.exe'):require('electron'),env});
    const page = await app.firstWindow();
    await page.waitForFunction(() => window.__inkbridgeIntegrated?.ready);
    const point = await page.evaluate(() => {
      const state = window.__inkbridgeIntegrated.inspect();
      const bounds = document.querySelector('#board').getBoundingClientRect();
      const {position} = state.nodes.find(node => node.id === 'placement');
      return {x:bounds.x+state.view.translateX+(position.x+40)*state.view.scale,y:bounds.y+state.view.translateY+(position.y+30)*state.view.scale};
    });
    const views = page.locator('#original-top-views');
    const related = views.getByRole('button',{name:'相關卡片',exact:true});
    const board = views.getByRole('tab',{name:'白板',exact:true});
    const panel = page.locator('#original-flow-outline');
    const search = panel.getByPlaceholder('搜尋卡片或輸入網址');
    const label = await page.evaluate(() => window.__originalRequire(1643).ag.t('Open in Sidebar',{ns:'common'}));
    await expect(related).toHaveAttribute('aria-pressed','false');
    await expect(related).toHaveAttribute('title','相關卡片');
    await expect(related).toHaveText('');
    assert.equal((await related.boundingBox()).width,32);
    await page.mouse.click(point.x,point.y,{button:'right'});
    await page.locator('.context-menu-root').getByText(label,{exact:true}).click();
    await expect(related).toHaveAttribute('aria-pressed','true');
    await expect(related).toHaveText('相關卡片');
    assert((await related.boundingBox()).width>32);
    await expect(search).toBeVisible();
    if (await board.getAttribute('aria-selected') === 'false') await board.click();
    await expect(board).toHaveAttribute('aria-selected','true');
    await related.click();
    await expect(search).toHaveCount(0);
    await expect(related).toHaveAttribute('aria-pressed','false');
    await expect(related).toHaveText('');
    await expect(board).toHaveAttribute('aria-selected','true');
    await related.click();
    await expect(search).toBeVisible();
    await expect(panel.getByRole('button',{name:'測試相關卡',exact:true})).toBeVisible();
    await board.click();
    await expect(related).toHaveAttribute('aria-pressed','true');
    await expect(search).toBeVisible();
    await related.click();
    await expect(panel).toBeHidden();
    assert.equal((await page.evaluate(() => window.inkbridge.load())).contents[0].body,'保留筆記');
    console.log('PASS Related Cards toggles independently and preserves the note and the preview');
  } finally {
    await app?.close().catch(() => {});
    const resolved = await fs.realpath(profile);
    assert.equal(path.dirname(resolved),tmp);
    assert(path.basename(resolved).startsWith('inkbridge-original-modules-reference-toggle-'));
    await fs.rm(resolved,{recursive:true,force:true,maxRetries:4});
  }
}

main().catch(error => {console.error(error);process.exitCode=1;});
