// Media file names per board and per kind (user decision 2026-11-14; REG-157).
// The original has one global switch (showMediaFileNameOnCanvas, localStorage + UI slice).
// InkBridge keeps that switch as the default and stores a board's own choice in the board's
// attributes as inkbridgeMediaFileNames {image, video}. The first change on a board saves both
// kinds, so later changes to the global default no longer affect that board.
// Drawing: apply-media-file-name-patches.cjs (176). Settings rows: prepare-sharing.cjs (46979).
export function installMediaFileNames({ React, r, getBoard, save, rename, onError, canRename }) {
  const h = React.createElement, events = new EventTarget();
  const globalDefault = () => !!r(63268).Z.getState().ui?.showMediaFileNameOnCanvas;
  const own = (kind, board = getBoard()) => { const value = board?.attributes?.inkbridgeMediaFileNames?.[kind]; return typeof value === 'boolean' ? value : null; };
  const value = kind => own(kind) ?? globalDefault();
  const redraw = () => { const canvas = r(66597).L; canvas.clearCache?.(); canvas.requestRender?.(); events.dispatchEvent(new Event('change')); };
  globalThis.__inkbridgeMediaFileName = (kind, ctx) => own(kind) ?? !!ctx?.showMediaFileNameOnCanvas;
  async function set(kind, next) {
    const board = getBoard(); if (!board) return;
    const choice = { image: value('image'), video: value('video'), [kind]: !!next };
    await save(board.id, choice); redraw();
  }
  const rows = [['image', '顯示圖片檔名', '在圖片卡片上方顯示檔名'], ['video', '顯示影片檔名', '在影片卡片上方顯示檔名']];
  globalThis.__inkbridgeMediaFileNameRows = function MediaFileNameRows({ Row, Switch, className }) {
    const [, tick] = React.useState(0);
    React.useEffect(() => { const update = () => tick(n => n + 1); events.addEventListener('change', update); return () => events.removeEventListener('change', update); }, []);
    return h(React.Fragment, null, rows.map(([kind, title, description]) => h(Row, { key: kind, title, description, className, hideLine: true, 'data-inkbridge-media-file-name': kind },
      h(Switch, { className: 'scale-75 origin-top-right', size: 'sm', isSelected: value(kind), 'aria-label': title, onValueChange: next => { set(kind, next).catch(error => console.error(error)); } }))));
  };
  globalThis.__inkbridgeMediaFileNameTitles = rows.map(row => row[1]);
  installNameEditor({rename,onError,canRename});
  return { value, set, redraw };
}

function installNameEditor({rename,onError,canRename}) {
  const regions = new Map();
  globalThis.__inkbridgeResetMediaNames = () => regions.clear();
  globalThis.__inkbridgeCaptureMediaName = (id,title,matrix,width,height) => {
    const points = [[0,-height-6],[width,-height-6],[0,-6],[width,-6]].map(([x,y]) => [
      matrix[0]*x + matrix[1]*y + matrix[2], matrix[3]*x + matrix[4]*y + matrix[5],
    ]);
    const xs=points.map(point=>point[0]),ys=points.map(point=>point[1]);
    regions.set(id,{id,title,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)});
  };
  let editor;
  document.addEventListener('pointerdown', event => {
    if(editor||!canRename()||event.button!==0||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return;
    const canvas=event.target;
    if(!(canvas instanceof HTMLCanvasElement)||!canvas.closest('#board'))return;
    const rect=canvas.getBoundingClientRect(),scaleX=rect.width/canvas.width,scaleY=rect.height/canvas.height;
    if(!scaleX||!scaleY)return;
    const x=(event.clientX-rect.left)/scaleX,y=(event.clientY-rect.top)/scaleY;
    const hit=[...regions.values()].reverse().find(box=>x>=box.left-3/scaleX&&x<=box.right+3/scaleX&&y>=box.top-3/scaleY&&y<=box.bottom+3/scaleY);
    if(!hit)return;
    event.preventDefault();event.stopImmediatePropagation();
    const input=document.createElement('input');editor=input;
    input.type='text';input.value=hit.title;input.maxLength=255;input.className='inkbridge-media-name-editor';
    input.setAttribute('aria-label','編輯白板檔名');
    const maxWidth=Math.min(innerWidth-12,Math.max(145,(hit.right-hit.left)*scaleX+22));
    input.style.width=`${maxWidth}px`;
    input.style.left=`${Math.max(6,Math.min(rect.left+hit.left*scaleX-4,innerWidth-maxWidth-6))}px`;
    input.style.top=`${Math.max(36,rect.top+hit.top*scaleY-4)}px`;
    let cancelled=false;
    function finish(){
      if(editor!==input)return;
      editor=null;input.remove();
      const title=input.value.trim();
      if(!cancelled&&title&&title!==hit.title)rename(hit.id,title).catch(onError);
    }
    input.addEventListener('keydown', key => {
      if(key.isComposing||key.keyCode===229)return;
      if(key.key==='Enter'||key.key==='Escape'){
        key.preventDefault();key.stopPropagation();cancelled=key.key==='Escape';finish();
      }
    });
    input.addEventListener('blur', finish,{once:true});
    document.body.append(input);input.focus();input.select();
  },true);
}
