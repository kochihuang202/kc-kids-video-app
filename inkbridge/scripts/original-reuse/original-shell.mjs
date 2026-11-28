import {searchGraph,searchBlocks} from '/inkbridge-core/original-search.mjs';
import {createSidebarFooter} from './sidebar-footer.mjs';
import {createSettingsFrame} from './settings-frame.mjs';
import {installTooltipTitlebarFix} from './tooltip-titlebar.mjs';
import {createWorkspaceSwitcher} from './workspace-switcher.mjs';
// Original components are loaded unchanged from the private factory registry.
// This module only maps the existing InkBridge database and routing boundary.
import {cardsByFilters,boardPreviews,noteRecord,attachmentRecord,websiteRecord} from '/inkbridge-core/original-catalog.mjs';
import {videoRecord,VIDEO_EXTENSIONS} from '/inkbridge-core/original-video.mjs';
export function connectOriginalShell({sections,requireOriginal:r,React,ReactDOM,redux,router,flush,flushAll,registerModalEditor,writeNote,tags,tagCollections,bookmarks,pdf,video,diary,todos,connections,drawings,mindmaps,switchBoard,showHome,showNote,showPdf,showVideo,writeWhiteboard,writeCatalog,getActiveBoardId,onError}){
  const SidebarFooter=createSidebarFooter(React,r);
  const SettingsFrame=createSettingsFrame(React,r);
  const WorkspaceSwitcher=createWorkspaceSwitcher(React);
  function NativeNavigationControls(){
    React.useLayoutEffect(()=>{
      const host=document.querySelector('#original-navigation-controls'),controls=host.firstElementChild,caption=document.createElement('div');
      caption.id='native-navigation-caption';caption.setAttribute('aria-hidden','true');Object.assign(caption.style,{position:'fixed',zIndex:'2147483647',pointerEvents:'none',WebkitAppRegion:'drag'});
      // Electron includes native no-drag rectangles of offscreen history tabs.
      // Define only the actual empty navigation space after that scroll subtree;
      // keep Windows' own caption drag behavior and original button handlers.
      const measure=()=>{const outer=host.getBoundingClientRect(),inner=controls.getBoundingClientRect(),left=Math.min(outer.right,Math.max(outer.left,inner.right));Object.assign(caption.style,{left:left+'px',top:outer.top+'px',width:Math.max(0,outer.right-left)+'px',height:outer.height+'px'});};
      document.body.appendChild(caption);const observer=new ResizeObserver(measure);observer.observe(host);observer.observe(controls);window.addEventListener('resize',measure);measure();
      return()=>{observer.disconnect();window.removeEventListener('resize',measure);caption.remove();};
    },[]);
    return React.createElement(r(23733).InkBridgeNavigationControls,{onToggleSidebar:()=>redux.dispatch(r(22676).y9(!redux.getState().ui.leftSidebarShow))});
  }
  const sidebarContent=document.querySelector('.original-sidebar'),leftHost=document.createElement('div'),sidebarParking=document.createElement('div');leftHost.id='original-left-frame';sidebarContent.before(leftHost);sidebarParking.hidden=true;document.body.appendChild(sidebarParking);sidebarParking.appendChild(sidebarContent);
  function SidebarContent(){const ref=React.useRef(null);React.useLayoutEffect(()=>{ref.current.appendChild(sidebarContent);return ()=>sidebarParking.appendChild(sidebarContent);},[]);return React.createElement('div',{ref,style:{height:'100%',minHeight:0}});}
  function NativeLeftSidebar(){const shown=r(16125).v9(state=>state.ui.leftSidebarShow);React.useEffect(()=>{document.body.classList.toggle('sidebar-closed',!shown);},[shown]);React.useEffect(()=>{const width=()=>document.documentElement.style.setProperty('--inkbridge-left-width',(localStorage.getItem('sidebar_left_width')||260)+'px');width();window.addEventListener('sidebar-left-width',width);return ()=>window.removeEventListener('sidebar-left-width',width);},[]);return React.createElement(r(1201).yE,{inkbridgeUiOnly:true,inkbridgeRenderContent:()=>React.createElement(SidebarContent)});}
  function NativeRightSidebar(){const shown=r(16125).v9(state=>state.ui.rightSidebarShow),width=r(16125).v9(state=>state.ui.rightSidebarWidth);React.useLayoutEffect(()=>document.documentElement.style.setProperty('--inkbridge-right-width',(shown?width:0)+'px'),[shown,width]);React.useLayoutEffect(()=>{document.querySelector('#original-flow-outline').hidden=!shown;document.body.classList.toggle('outline-open',shown);document.querySelector('#toggle-outline').setAttribute('aria-expanded',String(shown));window.dispatchEvent(new Event('inkbridge:outline-visibility'));},[shown]);return React.createElement('div',{id:'original-card-sidebar',style:{display:'contents'}},React.createElement(r(41).n));}
  const ListView=r(74582).ListView,SidebarTree=r(79509).SortableTree,BottomRightControls=r(46979).ZP,HistoryTabs=r(23733).InkBridgeHistoryTabs,FlowOutline=r(41).InkBridgeFlowOutline;
  const SidebarNavigation=r(78507).InkBridgeSidebarNavigation,NativeFlowUi=r(48626);
  // The original zh-TW bundle lacks these keys, so the original UI fell back to English
  // ("Expand All") or to the simplified-Chinese defaultValue. Fill only missing keys, worded
  // as the original's own defaults; existing translations are never overwritten.
  installTooltipTitlebarFix();
  // Windows folder/file paths can be links in the desktop app (apply-link-path-patches.cjs).
  globalThis.__inkbridgeLocalLinks=true;
  // YouTube (src/main/youtube.cjs): 'get-youtube-shim-origin' is the original IPC name for the
  // local player page. Title and cover replace the original Data API call that used FlexNote's
  // key (apply-youtube-patches.cjs): oEmbed in the main process, cover saved through the original
  // saveVideoScreenshot path (45023) so it becomes a workspace file.
  globalThis.__inkbridgeYoutubeMeta=async videoId=>{const meta=await window.inkbridge.youtubeMeta(videoId);const cover=meta.coverDataUrl?await r(45023).b0(meta.coverDataUrl):'';return {title:meta.title,cover};};
  let translationsFilled=false;
  const fillMissingTranslations=()=>{const i18n=r(1643).ag;if(translationsFilled||!i18n)return;translationsFilled=true;const missing={expandAll:'展開所有',collapseAll:'折疊所有',setCurrentFrameAsCover:'將當前幀設為封面',setVideoCoverSuccess:'當前幀已設為封面',setVideoCoverFailedRetry:'設定失敗，點擊重試'};
   missing['Tag Group']='標籤分組';
   for(const [key,value]of Object.entries(missing))if(i18n.getResource('zh-TW','common',key)===undefined)i18n.addResource('zh-TW','common',key,value);
   // The original zh-TW bundle ships these two in German; replace only those exact values.
   const wrong={collapseChildren:['Unterknoten ausblenden','收合子節點'],expandChildren:['Unterknoten einblenden','展開子節點']};
   for(const [key,[bad,good]]of Object.entries(wrong))if(i18n.getResource('zh-TW','common',key)===bad)i18n.addResource('zh-TW','common',key,good);};

  if(!SidebarNavigation||!NativeFlowUi.InkBridgeCreationToolbar)throw Error('Apply native shell UI export patches first');
  // Open the supported original whiteboard view, through its own saved view key.
  // Collections have a separate native catalog, not the history-tab table.
  if(!localStorage.getItem(r(39641).hS))localStorage.setItem(r(39641).hS,'whiteboards');
  if(!HistoryTabs)throw Error('Apply the original history-tab export patch first');
  const tabActions=r(90561),historyNames=new Set(['getHistoryTabs','createHistoryTab','touchHistoryTab','deleteHistoryTab','updateHistoryTab','updateHistoryTabsOrder']);
  const ImportExportHost=r(64744).InkBridgeImportExportHost;
  const pendingHistory=new Set();
  const history=(method,payload)=>{const task=window.inkbridge.history({method,payload});pendingHistory.add(task);task.then(()=>pendingHistory.delete(task),()=>pendingHistory.delete(task));return task;};
  async function settle(){while(pendingHistory.size)await Promise.all([...pendingHistory]);}
  const actions=r(17070),folderActions=r(39044);
  const records=graph=>graph.boards.filter(board=>!board.attributes?.isTrashed).map(board=>({color:'white',icon:null,...board.attributes,id:board.id,name:board.title}));
  const catalog=graph=>{const boards=records(graph),folders=[...(graph.folders||[])].sort((a,b)=>(a.order||0)-(b.order||0)),ids=new Set(folders.flatMap(folder=>folder.whiteboardInstanceIds)),refs=graph.whiteboardInstances||[],live=refs.filter(ref=>!ref.isTrashed),attached=live.filter(ref=>ids.has(ref.id)||ref.containerType==='whiteboard'),boardIds=new Set(attached.map(ref=>ref.whiteboardId));return {folders,whiteboardInstances:attached,whiteboardList:boards,allWhiteboardInstances:live,allWhiteboards:boards,unAttachedWhiteboards:boards.filter(board=>!ids.has(board.id)&&!live.some(ref=>ref.whiteboardId===board.id))};};
  let tagStateKey='';
  function hydrate(graph){const data=catalog(graph);redux.dispatch(folderActions.Tc(data.folders));redux.dispatch(actions.Dq({boardList:data.whiteboardList,instances:data.whiteboardInstances,allWhiteboardInstances:data.allWhiteboardInstances,allWhiteboards:data.allWhiteboards,unAttachedWhiteboards:data.unAttachedWhiteboards}));const tagData=tags.project(graph),key=JSON.stringify(tagData);if(key!==tagStateKey){tagStateKey=key;redux.dispatch(r(76776).TY(tagData));}}
  const management=new Set(['createWhiteboard','updateBoard','deleteWhiteboard','addBoard','restoreWhiteboard']);
  const catalogServices=new Set(['addFolder','updateFolder','deleteWhiteboardFolder','updateFoldersOrder','createWhiteboardInstance','updateWhiteboardInstance']);
  const libraryReads=new Set(['getAllFiles','batchGetInstanceListByWhiteboardId','getAllWhiteboards','getTagList','getCardsByFilters','getBoardListPreviewByWhiteboardIds']);
  const noteReads=new Set(['getTag','getNoteCardById','getTagsByCardId','getWhiteboardsByCardId','getCardLinks','getTagPropertyList','getCardRemark']);
  const cardInstanceWrites=new Set(['addWebsiteCard','batchCreateWebsiteCardInstances','updateWebsiteCardInstance','deleteWebsiteCardInstance','updateWebsiteCard','restoreNoteCardContentVersion','batchCreateNoteCards','batchCreateNoteCardInstances','addNoteCardInstance','batchDeleteNoteCardInstances','updateNoteCardInstance','batchUpdateCardInstances','batchUpdateMediaCardInstances','deleteNoteCardInstance','addMediaCard','addMediaCardInstance']);
  globalThis.__inkbridgeControlledNoteSaves=true;window.onGlobalModalClose=async()=>{await flushAll();redux.dispatch(r(22676).aV({show:false}));redux.dispatch(r(11473).f4());};
  // fileId -> linked local path, from our own upload boundary until the original
  // 31167 flow creates the card (its newMediaCard call carries no path).
  const linkedVideoPaths=new Map(),isVideoFile=file=>VIDEO_EXTENSIONS.includes(String(file||'').split('.').pop().toLowerCase());
  const mediaRecord=(graph,content)=>content.kind==='video'?videoRecord(graph,content):attachmentRecord(graph,content);
  // Audio and note highlights are not ported yet: the original highlight list shows their
  // sections empty (user decision 2026-11-13).
  const emptyHighlightLists={getAudioList:{success:true,audioList:[],audioHighlights:[]},getNoteHighlightList:{success:true,noteHighlights:[]}};
  // Baidu NetDisk (video record phase three; src/main/baidu-disk.cjs): the original service names
  // and results; the card list comes from this workspace's Baidu video cards.
  // Default cover for Baidu cards: Baidu's own thumbnail, saved as a workspace image when the card
  // is imported, and once at start for Baidu cards that still have none (REG-162).
  const baiduCoverPending=new Set();
  async function fillBaiduCovers(cards){const covers=[];for(const card of cards){if(card?.type!=='video'||card.platform!=='baidudisk'||card.cover||!/^\d{1,20}$/.test(String(card.fileId))||baiduCoverPending.has(card.id))continue;baiduCoverPending.add(card.id);try{const dataUrl=await window.inkbridge.baidu('thumb',String(card.fileId));if(!dataUrl)continue;const cover=await r(45023).b0(dataUrl);if(cover){await globalThis.__inkbridgeServices.call('updateVideoCover',{id:card.id,cover});covers.push(cover);}}catch(error){console.warn('Baidu cover',error?.message);}finally{baiduCoverPending.delete(card.id);}}
    // The board caches each layer's drawing and redraws it only when a card's position, size or
    // lastEditedTime changes, so a cover set later stays undrawn. Bump the original layout epoch
    // (22818 xB) now and again once the cover images are in the original image cache (33158 Yw).
    if(covers.length){const epoch=r(22818).xB,images=r(33158).Yw,url=r(45828).pC;epoch.bumpEpoch();for(let i=0;i<50&&covers.some(cover=>!images.getImage(url(cover)));i++)await new Promise(done=>setTimeout(done,100));epoch.bumpEpoch();}}
  setTimeout(async()=>{try{if(!await window.inkbridge.baidu('accessToken'))return;await flush();const graph=await window.inkbridge.load();await fillBaiduCovers(graph.contents.filter(content=>content.kind==='video').map(content=>videoRecord(graph,content)).filter(card=>card.platform==='baidudisk'&&!card.cover&&!card.isTrashed));}catch(error){console.warn('Baidu covers',error?.message);}},2000);
  const baiduServices={'start-baidudisk-auth':()=>window.inkbridge.baidu('startAuth'),'logout-baidudisk':()=>window.inkbridge.baidu('logout'),'get-baidudisk-access_token':()=>window.inkbridge.baidu('accessToken'),'get-baidudisk-files':dir=>window.inkbridge.baidu('files',typeof dir==='string'?dir:'/'),'search-baidudisk-files':key=>window.inkbridge.baidu('search',key),'get-baidudisk-src':id=>window.inkbridge.baidu('src',String(id)),'get-baidudisk-m3u8-src':file=>window.inkbridge.baidu('m3u8',file),'get-baidudisk-subtitle':file=>window.inkbridge.baidu('subtitle',file),
    'get-all-baidudisk-media-cards':async()=>{await flush();const graph=await window.inkbridge.load();return graph.contents.filter(content=>content.kind==='video'&&graph.cardMetadata?.some(meta=>meta.id===content.id&&meta.platform==='baidudisk')).map(content=>mediaRecord(graph,content)).filter(row=>!row.isTrashed);}};
  globalThis.__inkbridgeServices={has:name=>tagCollections.has(name)||diary.has(name)||todos.has(name)||name in emptyHighlightLists||video.has(name)||drawings.has(name)||mindmaps.has(name)||name==='openStandaloneWindow'||name==='openFileInShell'||name==='openUrl'||name==='get-youtube-shim-origin'||name==='screenshot-embedded-frame'||name in baiduServices||sections.has(name)||['exportNoteCardToMarkdown','saveDocxFromXml','resolveExportImages'].includes(name)||['globalSearch','searchBlocksWithIds'].includes(name)||connections.has(name)||['checkExistingUploadFiles','getMediaCardById','getMediaCardByFileId'].includes(name)||pdf.has(name)||name==='updateTabConfig'||bookmarks.has(name)||tags.has(name)||name==='writeClipboardTextAndHtml'||noteReads.has(name)||cardInstanceWrites.has(name)||['batchInsertCardInstances','batchDeleteCardsByType','addNoteCard','updateNoteCard','upsertCardRemark','getWhiteboardsByCardId','getNoteCardContentVersions','openNoteCardWindow','savePastedImageBuffers','savePureBase64Image','uploadFile','uploadHtmlPage','ensureHtmlPageBundle','getWebsiteCardById','getFileById'].includes(name)||libraryReads.has(name)||['getBoardListByIds','getFolders','getWhiteboard','getTrash','restoreCard','findTargetsByCardIdAndType'].includes(name)||management.has(name)||catalogServices.has(name)||historyNames.has(name),call:async(name,payload)=>{if(tagCollections.has(name))return tagCollections.call(name,payload);if(diary.has(name))return diary.call(name,payload);if(todos.has(name))return todos.call(name,payload);if(name==='screenshot-embedded-frame')return window.inkbridge.screenshotEmbeddedFrame(payload);if(name in baiduServices)return baiduServices[name](payload);if(name==='get-youtube-shim-origin')return window.inkbridge.youtubeShimOrigin();if(name==='openUrl')return window.inkbridge.openLink(typeof payload==='string'?payload:payload?.url);if(name==='openFileInShell')return window.inkbridge.openAttachment(typeof payload==='string'?payload:payload.id);
    if(video.has(name,payload))return video.call(name,payload);
    if(name==='addMediaCard'){
      const cards=(Array.isArray(payload)?payload:[payload]).map(card=>card?.type==='video'&&!card.link?{...card,platform:card.platform||'local',path:card.path??linkedVideoPaths.get(card.fileId)}:card);
      const result=await writeNote(name,cards);for(const card of cards)if(card?.type==='video')linkedVideoPaths.delete(card.fileId);window.dispatchEvent(new Event(r(92344).kB));fillBaiduCovers(cards);return result;
    }
    if(drawings.has(name))return drawings.call(name,payload);
    if(mindmaps.has(name))return mindmaps.call(name,payload);
    if(sections.has(name))return sections.call(name,payload);
    if(['exportNoteCardToMarkdown','saveDocxFromXml','resolveExportImages'].includes(name)){await flushAll();const result=await window.inkbridge.exportArtifact({name,payload});if(name!=='resolveExportImages')r(55153).fz({title:'InkBridge 匯出完成',description:result.zipPath||result.filePath,color:'success'});return result;}
    if(name==='globalSearch'||name==='searchBlocksWithIds'){await flush();const graph=await window.inkbridge.load();return name==='globalSearch'?searchGraph(graph,payload):searchBlocks(graph,payload.keyword);}
    if(connections.has(name))return connections.call(name,payload);
    if(name==='checkExistingUploadFiles'&&payload.files.every(file=>isVideoFile(file.path))){
      // A linked video is identified by its path; never hash a multi-gigabyte file here.
      await flush();const graph=await window.inkbridge.load(),known=new Set((graph.cardMetadata||[]).filter(meta=>meta.type==='video'&&!meta.isTrashed&&meta.path).map(meta=>meta.path.toLowerCase()));
      return {existingPaths:payload.files.filter(file=>known.has(String(file.path).toLowerCase())).map(file=>file.path)};
    }
    if(name==='checkExistingUploadFiles'){await flush();const graph=await window.inkbridge.load(),files=await window.inkbridge.inspectFiles(payload.files);return {existingPaths:files.filter(file=>graph.contents.some(content=>content.kind===payload.cardType&&graph.cardMetadata?.some(meta=>meta.id===content.id&&meta.fileId===file.sha256))).map(file=>file.path)};}
    if(name in emptyHighlightLists)return structuredClone(emptyHighlightLists[name]);
    if(name==='getMediaCardById'||name==='getMediaCardByFileId'){await flush();const graph=await window.inkbridge.load(),content=graph.contents.find(row=>(row.kind==='image'||row.kind==='video')&&(name==='getMediaCardById'?row.id===payload:graph.cardMetadata?.some(meta=>meta.id===row.id&&meta.fileId===payload)));return {success:!!content,mediaCard:content?mediaRecord(graph,content):null};}
    if(pdf.has(name)){const result=await pdf.call(name,payload);if(name==='addPdfCard')window.dispatchEvent(new Event(r(92344).kB));return result;}
    if(name==='updateTabConfig'){
      await flush();const saved=(await window.inkbridge.load()).savedTabs?.find(tab=>tab.id===payload.id);
      if(saved)return bookmarks.call('updateTab',{id:saved.id,config:{...saved.config,...payload.config}});
      const current=(await history('getHistoryTabs',{})).data.find(tab=>tab.id===payload.id);
      return current?history('updateHistoryTab',{id:current.id,config:{...current.config,...payload.config}}):{success:false,tab:null};
    }
    if(bookmarks.has(name))return bookmarks.call(name,payload);
    if(tags.has(name)){const result=await tags.call(name,payload);if(result?.success&&!name.startsWith('get')&&!['addTag','addTagGroup'].includes(name)){const data=tags.project(await window.inkbridge.load());tagStateKey=JSON.stringify(data);redux.dispatch(r(76776).TY(data));}return result;}
    if(name==='writeClipboardTextAndHtml')return window.inkbridge.writeClipboardTextAndHtml(payload);
    if(name==='batchInsertCardInstances'||name==='batchDeleteCardsByType'||name==='addNoteCard'||name==='updateNoteCard'||name==='upsertCardRemark'){const result=await writeNote(name,payload);if(name==='addNoteCard'||name==='batchDeleteCardsByType'||name==='batchInsertCardInstances')window.dispatchEvent(new Event(r(92344).kB));return result;}
    if(cardInstanceWrites.has(name))return writeNote(name,payload);
    if(name==='getNoteCardContentVersions'){await flush();return ((await window.inkbridge.load()).contentVersions||[]).filter(row=>row.noteCardId===payload.noteCardId).sort((a,b)=>b.createdTime.localeCompare(a.createdTime));}
    if(name==='openStandaloneWindow'){await flushAll();try{return await window.inkbridge.openStandaloneWindow(payload);}catch(error){onError(error);throw error;}}
    if(name==='openNoteCardWindow'){await flushAll();return window.inkbridge.openNoteWindow(payload);}
    if(name==='getAllFiles'){await flush();return ((await window.inkbridge.load()).files||[]).map(file=>({...file,metadata:typeof file.metadata==='string'?JSON.parse(file.metadata):file.metadata}));}
    if(name==='savePastedImageBuffers'||name==='savePureBase64Image')return globalThis.__inkbridgeTrackOperation(async()=>{const res=await window.inkbridge[name](payload);await writeNote('registerFiles',{files:res.map(item=>item.fileRecord)});return res;});
    if(name==='uploadHtmlPage')return globalThis.__inkbridgeTrackOperation(async()=>{const result=await window.inkbridge.uploadHtmlPage(payload);const before=await window.inkbridge.load(),known=new Set(before.files?.map(f=>f.id));await writeNote('registerFiles',{files:result.fileRecords.filter(f=>{if(known.has(f.id))return false;known.add(f.id);return true;})});await flush();const graph=await window.inkbridge.load(),content=graph.contents.find(c=>c.kind==='html'&&graph.cardMetadata?.some(m=>m.id===c.id&&m.fileId===result.file.id&&!m.isTrashed));return {...result,websiteCard:content?{...graph.cardMetadata.find(m=>m.id===content.id),id:content.id,title:content.title}:null};});
    if(name==='ensureHtmlPageBundle'){await flush();const file=(await window.inkbridge.load()).files?.find(f=>f.id===payload.fileId);return {success:!!file,file:file?{...file,pageUrl:'flexnote://page.'+file.id+'/'}:null};}
    if(name==='getWebsiteCardById'){await flush();const graph=await window.inkbridge.load(),c=graph.contents.find(c=>c.kind==='html'&&c.id===(typeof payload==='string'?payload:payload.id));return c?{...graph.cardMetadata.find(m=>m.id===c.id),id:c.id,title:c.title}:null;}
    if(name==='uploadFile'){
      const result=await window.inkbridge.uploadFile(payload);
      if(result.linked){
        // Path-linked video: no attachment record. Reuse the card that already links this file.
        await flush();const graph=await window.inkbridge.load(),existing=graph.contents.find(row=>row.kind==='video'&&graph.cardMetadata?.some(meta=>meta.id===row.id&&meta.fileId===result.file.id&&!meta.isTrashed));
        linkedVideoPaths.set(result.file.id,result.file.path);
        return {...result,isAlreadyExist:!!existing,mediaCard:existing?videoRecord(graph,existing):undefined};
      }
      await writeNote('registerFiles',{files:[result.fileRecord]});return result;
    }
    if(name==='getFileById'){await flush();const file=((await window.inkbridge.load()).files||[]).find(f=>f.id===(typeof payload==='string'?payload:payload.id));return {success:!!file,file:file?{...file,metadata:typeof file.metadata==='string'?JSON.parse(file.metadata):file.metadata}:undefined};}
    if(name==='getTag'){await flush();return {data:((await window.inkbridge.load()).tags||[]).find(tag=>tag.id===payload)||null};}
    if(noteReads.has(name)){await flush();const graph=await window.inkbridge.load(),id=typeof payload==='string'?payload:payload.cardId||payload.objectId,content=graph.contents.find(c=>c.id===id),record=content?noteRecord(graph,content):null;if(name==='getNoteCardById')return record;if(name==='getTagsByCardId')return {success:true,data:(graph.tags||[]).filter(tag=>(graph.cardTags||[]).some(link=>link.tagId===tag.id&&link.cardId===id))};if(name==='getWhiteboardsByCardId')return {success:true,data:record?.apprearedInWhiteboards||[]};if(name==='getCardRemark')return (graph.cardRemarks||[]).find(row=>row.id===id)||{content:''};if(name==='getTagPropertyList')return {data:{propertyList:[],propertyValues:[]}};return {whiteboardLinks:record?.apprearedInWhiteboards||[],appearInMindmaps:[],linksInNoteCards:[],linksInDailyNotes:[],linksInMindmaps:[],linksInPdfHighlights:[],linksInVideoHighlights:[],linksInNoteHighlights:[],selfCard:record,fileRecord:null,linksInRelations:[]};}
    if(libraryReads.has(name)){await flush();const graph=await window.inkbridge.load();if(name==='batchGetInstanceListByWhiteboardId')return {list:graph.instances.filter(row=>row.boardId===payload.whiteboardId).map(row=>({...row.attributes,id:row.id,objectId:row.contentId,whiteboardId:row.boardId,x:row.x,y:row.y,width:row.width,height:row.height}))};if(name==='getAllWhiteboards')return {whiteboards:records(graph)};if(name==='getTagList')return {success:true,data:graph.tags||[]};if(name==='getBoardListPreviewByWhiteboardIds')return boardPreviews(graph,Array.isArray(payload)?payload:[payload]);return cardsByFilters(graph,payload);}
    if(name==='getBoardListByIds'){await flush();return {whiteboards:records(await window.inkbridge.load()).filter(board=>payload.includes(board.id))};}
    if(name==='getFolders'){await flush();return catalog(await window.inkbridge.load());}
    if(name==='getWhiteboard'){await flush();const board=(await window.inkbridge.load()).boards.find(board=>board.id===payload);if(!board)throw Error('白板不存在');return {whiteboard:{color:'white',icon:null,...board.attributes,id:board.id,name:board.title}};}
    if(name==='getTrash'){await flush();const graph=await window.inkbridge.load();return {noteCards:graph.contents.filter(c=>c.kind==='text').map(c=>noteRecord(graph,c)).filter(c=>c.isTrashed),mindMaps:[],pdfCards:graph.contents.filter(c=>c.kind==='pdf').map(c=>attachmentRecord(graph,c)).filter(c=>c.isTrashed),highlights:[],videoHighlights:[],audioHighlights:[],noteHighlights:[],mediaCards:graph.contents.filter(c=>c.kind==='image').map(c=>attachmentRecord(graph,c)).filter(c=>c.isTrashed),websiteCards:graph.contents.filter(c=>c.kind==='html').map(c=>websiteRecord(graph,c)).filter(c=>c.isTrashed),whiteboards:graph.boards.filter(board=>board.attributes?.isTrashed).map(board=>({...board.attributes,id:board.id,name:board.title}))};}
    if(name==='restoreCard'){if(['NoteCard','PDFCard','MediaCard','image'].includes(payload.type)){const result=await writeNote(payload.type==='NoteCard'?'restoreNoteCard':'restoreAttachmentCard',payload);window.dispatchEvent(new Event(r(92344).kB));return result;}if(payload.type!=='Whiteboard')throw Error('尚未接入此類型的復原');await writeWhiteboard(payload.id,{restore:true});hydrate(await window.inkbridge.load());return {success:true};}
    if(catalogServices.has(name)){await writeCatalog(name,payload);if(name==='createWhiteboardInstance')return {success:true,relatedWhiteboards:records(await window.inkbridge.load()).filter(board=>board.id===payload.whiteboardId)};return true;}
    if(name==='findTargetsByCardIdAndType'){
      await flush();const graph=await window.inkbridge.load(),ids=new Set(payload.cardIds);
      if(payload.cardType==='File')return (graph.files||[]).filter(row=>ids.has(row.id));
      if(payload.cardType==='NodeGroup')return (graph.sections||[]).filter(row=>ids.has(row.id)&&graph.boards.some(board=>board.id===row.whiteboardId&&!board.attributes?.isTrashed));
      if(payload.cardType==='Whiteboard')return graph.boards.filter(board=>ids.has(board.id)).map(board=>({...board.attributes,id:board.id,name:board.title}));
      if(['PDFCard','MediaCard','image'].includes(payload.cardType))return graph.contents.filter(content=>ids.has(content.id)&&['image','pdf'].includes(content.kind)).map(content=>attachmentRecord(graph,content));
      if(payload.cardType==='video')return graph.contents.filter(content=>ids.has(content.id)&&content.kind==='video').map(content=>videoRecord(graph,content));
      if(payload.cardType==='NoteCard')return graph.contents.filter(content=>ids.has(content.id)&&content.kind==='text').map(content=>noteRecord(graph,content));
      throw Error('尚未接入此引用類型：'+payload.cardType);
    }
    if(management.has(name)){
      try{const result=await writeWhiteboard(name==='addBoard'?payload.board:payload,{create:name==='createWhiteboard'||name==='addBoard',trash:name==='deleteWhiteboard',restore:name==='restoreWhiteboard',folderId:name==='addBoard'?payload.folderId:undefined});hydrate(await window.inkbridge.load());if(name==='deleteWhiteboard'&&payload===getActiveBoardId())await showHome();return name==='addBoard'?{boardInstance:result.boardInstance}:{success:true};}
      catch(error){hydrate(await window.inkbridge.load());onError(error);throw error;}
    }
    if(historyNames.has(name)){await flush();return history(name,payload);}
    throw Error('Unsupported InkBridge service: '+name);
  }};
  // Retain the original row's navigation behavior; map its route into our own
  // workspace only after the previous editor and SQLite have acknowledged save.
  router.push=async destination=>{
    const url=new URL(typeof destination==='string'?destination:destination.pathname+'?'+new URLSearchParams(destination.query),location.origin);
    const id=url.searchParams.get('whiteboardId');
    if(/\/pdf\/?$/.test(url.pathname)){await showPdf(url.searchParams.get('pdfId'));return true;}
    if(/\/(?:tag|tag-collection)\/?$/.test(url.pathname)){await showHome(url.pathname.endsWith('tag-collection')?'tag-collection':'tag',Object.fromEntries(url.searchParams));return true;}
    if(/\/(?:quick-notes|daily-note-detail|todo)\/?$/.test(url.pathname)){await showHome(url.pathname.endsWith('todo')?'todo':'quick-notes',Object.fromEntries(url.searchParams));return true;}
    if(/\/video\/?$/.test(url.pathname)&&url.searchParams.has('date')&&!url.searchParams.has('videoCardId')){await showHome('quick-notes',Object.fromEntries(url.searchParams));return true;}
    if(/\/video\/?$/.test(url.pathname)){await showVideo(url.searchParams.get('videoCardId'),url.searchParams.get('timeStamp'));return true;}
    if(/\/note-detail\/?$/.test(url.pathname)){await showNote(url.searchParams.get('id'));return true;}
    if(/\/home\/?$/.test(url.pathname)){try{await showHome();return true;}catch(error){onError(error);return false;}}
    if(/\/(?:board|card-list|highlight)\/?$/.test(url.pathname)){try{await showHome(url.pathname.endsWith('card-list')?'card-list':url.pathname.endsWith('highlight')?'highlight':'board');return true;}catch(error){onError(error);return false;}}
    if(/\/trash\/?$/.test(url.pathname)){try{await showHome('trash');return true;}catch(error){onError(error);return false;}}
    if(!/\/(?:flow)\/?$/.test(url.pathname)||!id)throw Error('This original route is not connected: '+url.pathname);
    const previousQuery=router.state.query;router.state.query=Object.fromEntries(url.searchParams);
    try{await switchBoard(id);return true;}catch(error){router.state.query=previousQuery;onError(error);return false;}
  };
  // Native 48626.n0 consumes rename=1, then removes it with shallow replace.
  // Keep that lifecycle inside this host; never invoke Next's page loader.
  router.replace=async(destination,as,options)=>{if(!options?.shallow)return router.push(destination);const url=new URL(typeof destination==='string'?destination:destination.pathname+'?'+new URLSearchParams(destination.query),location.origin);if(url.pathname!==router.pathname||url.searchParams.get('whiteboardId')!==getActiveBoardId())throw Error('Unsupported shallow workspace transition');Object.assign(router.state,{query:Object.fromEntries(url.searchParams),asPath:url.pathname+url.search});return true;};
  router.replace=async(destination,_as,options)=>{const url=new URL(typeof destination==='string'?destination:destination.pathname+'?'+new URLSearchParams(destination.query),location.origin);if(options?.shallow&&url.pathname===router.pathname){router.state.query=Object.fromEntries(url.searchParams);return true;}return router.push(destination);};
  function TrashView(){const root=React.useRef(null);React.useLayoutEffect(()=>{const disable=()=>{const t=key=>r(1643).ag.t(key,{ns:'common'});for(const button of root.current.querySelectorAll('button'))if(button.getAttribute('aria-label')===t('deletePermanently')||button.textContent.trim()===t('emptyTrash')){button.disabled=true;button.title='本階段只提供復原，永久刪除尚未接入';}};disable();const observer=new MutationObserver(disable);observer.observe(root.current,{childList:true,subtree:true});return ()=>observer.disconnect();},[]);return React.createElement('div',{ref:root,className:'h-full'},React.createElement(r(69193).default));}
  const createInFolder=folderId=>window.dispatchEvent(new CustomEvent(r(39641).GO,{detail:{folderId}}));
  const pendingUi=component=>React.createElement('fieldset',{disabled:true,title:'UI 已移植；此工具的資料與操作流程將逐項接入',onMouseDownCapture:event=>{event.preventDefault();event.stopPropagation();}},React.createElement(component,{inkbridgeUiOnly:true}));
  function NativeUndo(){const root=React.useRef(null);React.useLayoutEffect(()=>{const history=root.current.querySelector('[aria-label="'+r(1643).ag.t('whiteboardVersionHistory',{ns:'common'})+'"]');if(history){history.disabled=true;history.title='白板歷史版本介面尚未接入';}},[]);return React.createElement('div',{ref:root},React.createElement(NativeFlowUi.InkBridgeUndoControls));}
  function NativeTools(){const root=React.useRef(null),allowed=new Set(['viewControls.create selection','viewControls.pan','canvasNav.title','connectingTips','zoom'].map(key=>r(1643).ag.t(key,{ns:'common'})));
    // Audio is not ported: its entry in the original media popover stays visible, disabled.
    const audioLabel=r(1643).ag.t('shortcuts.audio',{ns:'common'}),isAudio=button=>!!button?.closest('[data-inkbridge-creation-options]')&&button.textContent.trim()===audioLabel;
    const allow=button=>!!button&&!isAudio(button)&&(allowed.has(button.getAttribute('aria-label'))||button.matches('.drawing-trigger')||!!button.closest('.drawing-popover-content')||!!button.querySelector('[data-inkbridge-tool=mindmap]')||button.textContent.trim()===r(1643).ag.t('shortcuts.mindmapShort',{ns:'common'})||!!button.querySelector('[data-inkbridge-tool=whiteboard]')||!!button.querySelector('[data-inkbridge-tool=media]')||!!button.querySelector('[data-inkbridge-tool=text]')||!!button.querySelector('[data-inkbridge-tool=shape]')||!!button.closest('[data-inkbridge-creation-options]')||(!root.current?.contains(button)&&!button.closest('.action-panel-container')));
    React.useLayoutEffect(()=>{const gate=()=>{for(const button of root.current.querySelectorAll('button'))button.disabled=!allow(button);for(const button of document.querySelectorAll('[data-inkbridge-creation-options] button'))if(isAudio(button)&&!button.disabled){button.disabled=true;button.title='音訊尚未接入';button.style.opacity='0.4';button.style.cursor='not-allowed';}};gate();const observer=new MutationObserver(gate);observer.observe(root.current,{childList:true,subtree:true});const popovers=new MutationObserver(gate);popovers.observe(document.body,{childList:true});return ()=>{observer.disconnect();popovers.disconnect();};},[]);
    return React.createElement('div',{className:'native-tools-gate',ref:root,onMouseDownCapture:event=>{const button=event.target.closest?.('button');if(button&&!allow(button)){event.preventDefault();event.stopPropagation();}}},React.createElement(NativeFlowUi.InkBridgeCreationToolbar,{inkbridgeUiOnly:true}));}
  function NativeBottomRight(){const root=React.useRef(null),allowed=new Set([r(1643).ag.t('share.title',{ns:'common'}),r(1643).ag.t('Search',{ns:'common'}),r(1643).ag.t('close',{ns:'common'})||'关闭','关闭',r(1643).ag.t('settings',{ns:'common'})]);
    const allow=button=>!!button&&allowed.has(button.getAttribute('aria-label'));
    const block=event=>{const button=event.target.closest?.('button');if(button&&root.current?.contains(button)&&!allow(button)){event.preventDefault();event.stopPropagation();}};
    React.useLayoutEffect(()=>{const gate=()=>{for(const button of root.current.querySelectorAll('button')){const ok=allow(button);button.disabled=!ok;if(!ok)button.title='UI 已移植；此工具的資料與操作流程將逐項接入';}};gate();const observer=new MutationObserver(gate);observer.observe(root.current,{childList:true,subtree:true});return ()=>observer.disconnect();},[]);
    // The native settings portal connects file-name switches and the complete
    // focus section (switch, opacity and connected-node/edge options).
    React.useLayoutEffect(()=>{const titles=globalThis.__inkbridgeMediaFileNameTitles||[],controls='button,input,select,textarea,[role=slider]',watched=new WeakSet();
      const gatePopover=popover=>{const rows=[];for(const title of titles){const label=[...popover.querySelectorAll('div')].find(element=>element.childElementCount===0&&element.textContent.trim()===title);let row=label;while(row&&row!==popover&&row.querySelectorAll('input').length!==1)row=row.parentElement;if(row&&row!==popover)rows.push(row);}
        let focus=[...popover.querySelectorAll('div')].find(element=>element.childElementCount===0&&element.textContent.trim()===r(1643).ag.t('focusMode',{ns:'common'}));while(focus&&focus!==popover&&!focus.querySelector('[aria-label="focus-mode-opacity"]'))focus=focus.parentElement;if(focus&&focus!==popover)rows.push(focus);
        if(!rows.length)return;const inRows=control=>rows.some(row=>row.contains(control));
        for(const control of popover.querySelectorAll(controls)){if(inRows(control)||control.disabled)continue;control.disabled=true;control.setAttribute('aria-disabled','true');const shown=control.closest('label')||control;shown.style.opacity='0.45';shown.style.cursor='not-allowed';shown.title='此設定尚未接入';}
        if(!watched.has(popover)){watched.add(popover);const stop=event=>{const control=event.target.closest?.(controls+',label');if(control&&!inRows(control)){event.preventDefault();event.stopPropagation();}};for(const type of ['pointerdown','mousedown','click','keydown'])popover.addEventListener(type,stop,true);new MutationObserver(()=>gatePopover(popover)).observe(popover,{childList:true,subtree:true});}};
      const scan=()=>{for(const popover of document.querySelectorAll('[data-slot=content]'))gatePopover(popover);};scan();const bodyObserver=new MutationObserver(scan);bodyObserver.observe(document.body,{childList:true});return ()=>bodyObserver.disconnect();},[]);
    return React.createElement('div',{className:'native-tools-gate',ref:root,onPointerDownCapture:block,onMouseDownCapture:block,onClickCapture:block},React.createElement(BottomRightControls));}
  // Same mount condition as the original app layouts (64744 ox/oE): the complete
  // original 42713.h keyword panel, opened by the original 46979.ZP search button.
  function NativeKeywordSearch(){const show=r(16125).v9(state=>state.ui.keywordSearchPanelParams.show);return show?React.createElement(r(42713).h):null;}
  // Host addition (user decision 2026-11-12): the original static layer hash (66597
  // computeHash) has no keyword term, so an untouched card keeps its cached picture and
  // the original 71560 drawKeywordHighlights is not replayed. Bump the original layout
  // epoch, which that hash does include, whenever the stored highlight changes.
  function NativeKeywordHighlightRepaint(){const highlight=r(16125).v9(state=>state.ui.keywordSearchHighlight),first=React.useRef(true);React.useEffect(()=>{if(first.current){first.current=false;return;}r(22818).xB.bumpEpoch();},[highlight]);return null;}
  function NativeNewCard(){const [open,setOpen]=React.useState(false),{t,i18n}=r(1643).$G('common'),Menu=r(31167),Popover=r(41278).j,Trigger=r(16938).b,Content=r(48933).g,Button=r(17015).A;return React.createElement(Popover,{isOpen:open,onOpenChange:setOpen,placement:'bottom'},React.createElement(Trigger,null,React.createElement(Button,{id:'native-new-card',isIconOnly:true,size:'sm',variant:'light','aria-label':t('newCard'),className:'h-7 min-w-7 w-7 p-0'},'＋')),React.createElement(Content,null,open?React.createElement(Menu.TS,{inFlowPage:false,position:{x:0,y:0},clickPosition:{x:0,y:0},t,i18n,hideActions:Object.values(Menu.wR).filter(value=>!['newNoteCard','newPDFCard'].includes(value)),onClose:()=>setOpen(false),onNewCardCreated:(type,note)=>{setOpen(false);redux.dispatch(r(11473).f4());redux.dispatch(r(22676).aV({show:true,params:{card:{...note,type,autoFocus:true}}}));}}):null));}
  // The original 81072 page selects the subtitle view on mount (22676.lx). The record
  // page opens on the original 79719 highlight panel instead (user decision 2026-11-12).
  // 22676.lx toggles the sidebar closed when asked for the view already shown, so only
  // dispatch for a different (or hidden) view.
  const showVideoSideView=view=>{const ui=redux.getState().ui;if(ui.viewDefaultView!==view||!ui.rightSidebarShow)redux.dispatch(r(22676).lx({view}));};
  // On a whiteboard the original right panel (41.iM) switches on flowSidebarView: highlight
  // list (tU), video with its highlight panel (nA), or the outline for anything else.
  const boardHighlightViews=()=>{const XM=r(22676).XM;return [XM.highlight,XM.media,XM.videoHighlight];};
  const showBoardSideView=view=>{redux.dispatch(r(22676).yn({view}));if(!redux.getState().ui.rightSidebarShow)document.querySelector('#toggle-outline').click();};
  function RelatedCardsToggle(){
    const active=r(16125).v9(state=>state.ui.flowReferenceShow);
    const label='相關卡片';
    return React.createElement('button',{type:'button',className:`inkbridge-related-cards${active?' '+r(59678).chromeTabActive:''}`,
      'aria-label':label,title:label,'aria-pressed':active,'aria-controls':'original-flow-outline',onClick:()=>redux.dispatch(r(22676).ju(!active))},
      React.createElement('span',{'aria-hidden':true,className:'inkbridge-related-cards-icon'}),active&&React.createElement('span',null,label));
  }
  // Original 63526 highlight page. Audio is not ported: its upload button stays in place,
  // disabled, instead of creating a card the host cannot store or play.
  function HighlightHub(){const root=React.useRef(null);React.useLayoutEffect(()=>{const label=r(1643).ag.t('Upload Audio',{ns:'common'}),gate=()=>{for(const button of root.current.querySelectorAll('button'))if(button.textContent.trim()===label){button.disabled=true;button.title='音訊尚未接入';button.style.opacity='0.4';button.style.cursor='not-allowed';}};gate();const observer=new MutationObserver(gate);observer.observe(root.current,{childList:true,subtree:true});return ()=>observer.disconnect();},[]);return React.createElement('div',{ref:root,style:{display:'contents'},onClickCapture:event=>{if(event.target.closest?.('button')?.disabled){event.preventDefault();event.stopPropagation();}}},React.createElement(r(63526).default));}
  function VideoRecordDefaultView(){React.useEffect(()=>{showVideoSideView(r(22676).VU.videoHighlight);},[]);return null;}
  // Host control: the original header buttons that switch the video side panel are not
  // ported. Highlight is the default; subtitles stay reachable (user decision 2026-11-12).
  function VideoRecordViewSwitch(){const view=r(16125).v9(state=>state.ui.viewDefaultView),VU=r(22676).VU,{t}=r(1643).$G('common');
    const tab=(key,label)=>React.createElement('button',{type:'button',role:'tab','aria-selected':view===key,'data-inkbridge-video-view':key,onClick:()=>showVideoSideView(key),style:{height:24,padding:'0 10px',borderRadius:6,fontSize:12,lineHeight:'24px',cursor:'pointer',color:view===key?'#111':'#e5e5e5',background:view===key?'#fff':'transparent'}},label);
    return React.createElement('div',{role:'tablist','aria-label':'影片側欄',id:'inkbridge-video-view-switch',style:{position:'absolute',left:10,top:10,zIndex:5,display:'flex',gap:2,padding:2,borderRadius:8,background:'rgba(0,0,0,.55)'}},tab(VU.videoHighlight,t('Highlight')==='Highlight'?'高亮':t('Highlight')),tab(VU.videoSubtitles,'字幕'));}
  // A local video is linked by path only. When the file is not at that path on this
  // computer the highlights and notes still open; playback needs the user to point at
  // the file again. The card keeps its fileId, so existing highlights stay attached.
  function VideoRecordPage(){
    const cardId=router.query.videoCardId,[version,setVersion]=React.useState(0),[missing,setMissing]=React.useState(null),[checked,setChecked]=React.useState(false),[busy,setBusy]=React.useState(false);
    // Check the path before mounting the player, so a missing file is never requested. Only
    // local videos: a Baidu card's path is its NetDisk path and streams from Baidu (REG-163).
    React.useEffect(()=>{let cancelled=false;setMissing(null);setChecked(false);(async()=>{const result=await globalThis.__inkbridgeServices.call('getMediaCardById',cardId),card=result?.mediaCard;if(cancelled)return;if(card&&!card.link&&(card.platform||'local')==='local'){const state=card.path?await window.inkbridge.inspectVideoFile(card.path):{exists:false};if(cancelled)return;if(!state.exists)setMissing({path:card.path||''});}setChecked(true);})().catch(error=>{if(!cancelled)setChecked(true);onError(error);});return()=>{cancelled=true;};},[cardId,version]);
    // The side panel is wider than its stored width (resize handle and border); follow the
    // rendered element so the video area never runs underneath it.
    React.useLayoutEffect(()=>{const side=document.querySelector('#original-flow-outline'),root=document.documentElement,measure=()=>root.style.setProperty('--inkbridge-video-right',(side.hidden?0:Math.ceil(side.getBoundingClientRect().width))+'px');const observer=new ResizeObserver(measure);observer.observe(side);window.addEventListener('inkbridge:outline-visibility',measure);measure();return()=>{observer.disconnect();window.removeEventListener('inkbridge:outline-visibility',measure);root.style.removeProperty('--inkbridge-video-right');};},[]);
    const relink=async()=>{setBusy(true);try{const picked=await window.inkbridge.pickVideoFile();if(picked.canceled)return;await globalThis.__inkbridgeServices.call('updateMediaCard',{id:cardId,updates:{path:picked.file.path,fileId:picked.file.id,fileSuffix:picked.file.type,platform:'local'}});await showVideo(cardId);setVersion(value=>value+1);}catch(error){onError(error);}finally{setBusy(false);}};
    return React.createElement(React.Fragment,null,
      checked&&!missing?React.createElement(r(81072).default,{key:cardId+':'+version}):null,
      // Re-run after the original page mounts: its own mount effect selects subtitles.
      React.createElement(VideoRecordDefaultView,{key:'view:'+cardId+':'+version+':'+(checked&&!missing)}),
      React.createElement(VideoRecordViewSwitch),
      missing?React.createElement('div',{id:'inkbridge-video-missing',role:'alert',style:{position:'absolute',inset:0,zIndex:4,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,padding:24,textAlign:'center',color:'#e5e5e5',background:'rgba(0,0,0,.88)'}},
        React.createElement('div',{style:{fontSize:15,fontWeight:600}},'在這台電腦找不到影片檔案'),
        React.createElement('div',{style:{fontSize:12,color:'#a3a3a3',maxWidth:'80%',wordBreak:'break-all'}},missing.path||'尚未指定位置'),
        React.createElement('div',{style:{fontSize:12,color:'#a3a3a3'}},'右側的高亮與筆記仍可查看；重新指定位置後即可播放。'),
        React.createElement('button',{type:'button',id:'inkbridge-video-relink',disabled:busy,onClick:relink,style:{height:32,padding:'0 14px',borderRadius:8,background:'#fff',color:'#111',fontSize:13,cursor:busy?'wait':'pointer'}},'重新指定位置')):null);
  }
  function AddToWhiteboard(){const state=r(16125).v9(state=>state.ui.addToWhiteboard);return state.show?React.createElement(r(84974).Z,{show:true}):null;}
  function NativeCardOverlays(){const pinned=r(16125).v9(state=>state.ui.pinnedGlobalModalCard)||[];return React.createElement(React.Fragment,null,React.createElement(r(34060).GZ),...pinned.map((card,index)=>React.createElement(r(64744).InkBridgeCardModal,{key:card.id,isPinned:true,pinnedCard:card,floatingIndex:index,onBeforeClose:flushAll,onEditorReady:registerModalEditor,inkbridgeNoAi:true})));}
  function ShellPortals({home,page}){fillMissingTranslations();const [outlineOpen,setOutlineOpen]=React.useState(false);
    // On the record page the side panel is the highlight list, not the whiteboard outline.
    const sideView=r(16125).v9(state=>state.ui.viewDefaultView),flowView=r(16125).v9(state=>state.ui.flowSidebarView),flowDetailOpen=r(16125).v9(state=>state.ui.flowDetailShow),onVideo=home&&page==='video',boardHighlight=!home&&boardHighlightViews().includes(flowView);React.useEffect(()=>{const update=()=>setOutlineOpen(!document.querySelector('#original-flow-outline').hidden);window.addEventListener('inkbridge:outline-visibility',update);return ()=>window.removeEventListener('inkbridge:outline-visibility',update);},[]);return React.createElement(React.Fragment,null,
    React.createElement(r(55153).VW,{toastOffset:50,maxVisibleToasts:1,placement:'top-right',regionProps:{className:'flexnote-global-toast-region'}}),
    React.createElement(r(64744).InkBridgeCardModal,{onBeforeClose:flushAll,onEditorReady:registerModalEditor,inkbridgeNoAi:true}),
    React.createElement(NativeCardOverlays),React.createElement(ImportExportHost),
    React.createElement(r(64744).InkBridgeTagManager),
    React.createElement(r(64744).InkBridgeCollectionPicker),
    React.createElement(r(64744).InkBridgeImageGallery),
    React.createElement(r(64744).InkBridgeCardPopover),
    ReactDOM.createPortal(React.createElement(SidebarFooter),document.querySelector('#sidebar-footer-ui')),
    React.createElement(SettingsFrame),
    document.querySelector('#inkbridge-workspace-switcher') && ReactDOM.createPortal(React.createElement(WorkspaceSwitcher),document.querySelector('#inkbridge-workspace-switcher')),
    ReactDOM.createPortal(React.createElement(NativeLeftSidebar),leftHost),
    ReactDOM.createPortal(React.createElement(NativeRightSidebar),document.querySelector('#original-flow-outline')),
    React.createElement(AddToWhiteboard),
    home?ReactDOM.createPortal(React.createElement(NativeNewCard),document.querySelector('#original-new-card-launcher')):null,
    ReactDOM.createPortal(React.createElement(NativeNavigationControls),document.querySelector('#original-navigation-controls')),
    ReactDOM.createPortal(React.createElement(SidebarNavigation,{selectedKey:home?(['card-list','board','highlight','quick-notes','todo','tag'].includes(page)?page:''):'',enabledKeys:['board','card-list','highlight','quick-notes','todo','tag'],onNavigate:key=>{if(['board','card-list','highlight','quick-notes','todo','tag'].includes(key))showHome(key).catch(onError);}}),document.querySelector('#original-sidebar-navigation')),
    ReactDOM.createPortal(React.createElement('div',{className:'inkbridge-top-views'},
      React.createElement(SidebarNavigation,{horizontal:true,keys:['board','card-list','highlight','quick-notes'],selectedKey:(home?outlineOpen:flowDetailOpen)?(onVideo?(sideView===r(22676).VU.videoHighlight?'highlight':''):boardHighlight?'highlight':'board'):'',enabledKeys:onVideo?['highlight']:home?['board']:['board','highlight'],onNavigate:key=>{if(onVideo){if(key==='highlight')showVideoSideView(r(22676).VU.videoHighlight);}else if(key==='highlight'){if(boardHighlight&&flowDetailOpen)document.querySelector('#toggle-outline').click();else showBoardSideView(r(22676).XM.highlight);}else if(key==='board'){if(boardHighlight&&flowDetailOpen)redux.dispatch(r(22676).yn({view:r(22676).XM.whiteboard}));else document.querySelector('#toggle-outline').click();}}}),
      !home&&React.createElement(RelatedCardsToggle)),document.querySelector('#original-top-views')),
    !home?ReactDOM.createPortal(React.createElement(React.Fragment,null,React.createElement(NativeTools),React.createElement(NativeBottomRight)),document.querySelector('#original-native-tools')):null,
    !home?React.createElement(NativeKeywordSearch):null,
    React.createElement(NativeKeywordHighlightRepaint),
    !home?ReactDOM.createPortal(React.createElement(NativeUndo),document.querySelector('#original-undo-controls')):null,
    !home?ReactDOM.createPortal(React.createElement(NativeFlowUi.InkBridgeBoardCaption,{isReadOnly:false}),document.querySelector('#original-board-caption')):null,
    ReactDOM.createPortal(React.createElement('div',{onClickCapture:event=>{const button=event.target.closest('[aria-label]');if(button?.getAttribute('aria-label')===r(1643).ag.t('newTab',{ns:'common'})){event.preventDefault();event.stopPropagation();document.querySelector('#board-navigation-status').textContent='新增分頁的其他卡片服務尚未接入；可從清單開啟白板。';}}},React.createElement(HistoryTabs)),document.querySelector('#original-history-tabs')),
    React.createElement(r(64744).InkBridgeCreateWhiteboard),
    React.createElement(r(64744).InkBridgeCreateFolder),
    home?ReactDOM.createPortal(React.createElement('div',{className:'flex h-full min-h-0 flex-col',id:page==='video'?'inkbridge-video-record-page':undefined,style:page==='video'?{position:'absolute',top:0,bottom:0,left:0,right:'var(--inkbridge-video-right,var(--inkbridge-right-width,0px))',zIndex:300,overflow:'hidden',background:'#000'}:{position:'absolute',inset:0,zIndex:300,overflow:'auto',background:'white'}},page==='tag'?React.createElement(r(82138).default):page==='tag-collection'?React.createElement(r(14656).default,{key:router.query.id}):page==='quick-notes'?React.createElement(r(55411).default):page==='todo'?React.createElement(r(23997).default):page==='trash'?React.createElement(TrashView):page==='note-detail'?React.createElement(r(58439).default,{onEditorReady:registerModalEditor}):page==='pdf'?React.createElement(r(89091).default):page==='video'?React.createElement(VideoRecordPage,{key:router.query.videoCardId}):page==='highlight'?React.createElement(HighlightHub):React.createElement(page==='card-list'?r(57152).default:r(13177).default)),document.querySelector('#original-board-home')):null,
    ReactDOM.createPortal(React.createElement('div',{className:'flex h-full min-h-0 flex-col'},React.createElement(SidebarTree)),document.querySelector('#original-board-list')));
  }
  function homeSelected(page='home',query={}){Object.assign(router.state,{pathname:'/'+page,route:'/'+page,query,asPath:'/zh-TW/'+page+'?'+new URLSearchParams(query)});}
  async function selected(){router.query.whiteboardId=getActiveBoardId();Object.assign(router.state,{pathname:'/flow',route:'/flow',asPath:'/zh-TW/flow?whiteboardId='+encodeURIComponent(getActiveBoardId())});const graph=await window.inkbridge.load(),board=graph.boards.find(board=>board.id===getActiveBoardId());
    const value=r(19281).YH.newTab({title:board.title,type:r(81638).R.Whiteboard,sourceId:board.id,parentTabId:'',tabGroupId:'default',icon:'',color:''});
    const result=await history('createHistoryTab',value);if(result.deletedTabId)redux.dispatch(tabActions.ff(result.deletedTabId));redux.dispatch(tabActions.AO(result.tab));
  }
  const ready=history('getHistoryTabs',{}).then(result=>redux.dispatch(tabActions.AY(result.data)));
  async function selectedNote(id,title,type=r(81638).R.NoteCard){const value=r(19281).YH.newTab({title,type,sourceId:id,parentTabId:'',tabGroupId:'default',icon:'',color:''}),result=await history('createHistoryTab',value);if(result.deletedTabId)redux.dispatch(tabActions.ff(result.deletedTabId));redux.dispatch(tabActions.AO(result.tab));}
  return {ShellPortals,FlowOutline,hydrate,selected,selectedNote,homeSelected,ready,settle,modules:{sidebar:79509,list:74582,zoom:46979,service:58850,tabs:23733,outline:41}};
}
