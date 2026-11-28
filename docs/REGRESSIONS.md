## REG-192 — Edit a media card's visible filename directly on the whiteboard

- Click the displayed filename above an image or video card to edit it in place. Enter or leaving the field saves the card title. Escape cancels. Empty names leave the current title in place.
- Hit testing follows the canvas drawing transform. The original attachment and its catalog entry stay intact, and the existing per-board filename visibility settings control which labels are editable.
- Electron regression `inkbridge/scripts/original-reuse/check-media-file-names.cjs` clicks a rendered image label, saves a Chinese title, cancels an edit, repeats after moving and zooming the canvas, and checks the title after restart. `check-real-image-paste.cjs` covers related image attachment and clipboard behavior.

## REG-191 — A Windows desktop shortcut must open InkBridge without a command window

- A shortcut that targets the BAT inherits Windows console startup. The GUI launcher starts the same Electron host and profile. Its portable entry runs the existing recovery script with console creation disabled and waits for its exit before checking and opening the application. The signed launcher lives under `runtime/` so the previous portable updater accepts it. The BAT remains available for diagnostic and compatibility entry points.
- The 0.9.8 upgrade acceptance additionally opens the new Windows GUI entry against a signed interrupted-update fixture, restores a missing editor registry before startup and checks that the visible Electron process has no attached Windows console. The low-zoom mindmap and Related Cards checks also run against the packaged build.

## REG-190 — Related cards need an independent close and reopen control

- The board's right-click menu opened the native reference pane, but the header only controlled the board list and highlights. The top-bar Related Cards control now follows and toggles `flowReferenceShow`. The board list and highlight selection follow `flowDetailShow` while on a board.
- `check-related-cards-toggle.cjs` opens a note through its actual context menu, closes and reopens the reference pane without clearing the reference, and checks that each pane can remain open independently and the source note is retained.
- Follow-up verified against the installed FlexNote window. The control occupies one icon slot when closed, with a tooltip and accessible name. It reveals 「相關卡片」 alongside the collapse icon only while open. The focused test checks both states. The titlebar spacing test includes the new control in the same compactness checks as its neighbors.

## REG-189 — A Rainbow mind map must render below 10% and after reopening at that zoom

- The Windows diagnostics captured a `TypeError` through the XMind drawing adapter at about 9.3% zoom. The native rich-text drawer uses a simplified paint below 10%. The custom Rainbow path bypassed the native entry that initializes that paint, so CanvasKit threw while drawing. Restoring the saved camera triggered the same draw on the next launch.
- Initialize the existing drawer's paints before custom drawing. `check-mindmap-zoom-skeleton.cjs` reproduces the exception before the fix and checks actual rendered pixels after wheel zoom out, wheel zoom back, and reopening at the saved zoom.
- `check-mindmap-appearance.cjs` passes. The older unit assertion that the global default is `branch` already fails on the baseline, where the default is `xmind`.

## REG-188 — A crash or unresponsive InkBridge process leaves local diagnostics

- InkBridge keeps per-launch JSONL under the computer's `Logs/Diagnostics` directory. The log contains process reasons and exit codes, sanitized exception types and stack locations, and heartbeat gaps. It stays outside notes, backups and program packages. A new launch reports an interrupted previous session with its last known contact time. Clean quit and workspace relaunch record a normal end.
- `node scripts/original-reuse/check-runtime-diagnostics.cjs` opens the settings entry, verifies renderer exception redaction, blocks and releases the real main process, forces a renderer crash and abrupt main exit in a dedicated profile, then checks recovery and clean-exit classification on fresh launches.
- Pass the portable build directory as the first argument to exercise the packaged Windows executable and confirm the settings action resolves to that profile's `Logs/Diagnostics` folder. The 0.9.8 packaged run passed all checks.

## REG-187 — Copy image pixels from the canvas and editor without dropping structured Ctrl+C

- The canvas image menu and local images in an open note expose `複製圖片`. Both use the original-resolution workspace attachment and write a Windows bitmap through the same clipboard IPC. Image-only commands leave the structured card marker out of the clipboard. Ctrl+C on a selected image card retains its HTML marker and accompanying image in one clipboard item.
- `node scripts/original-reuse/check-real-image-paste.cjs` checks real Windows clipboard format, bitmap size and first pixel, structured canvas re-paste, and right-click copying in the note modal and standalone editor.

## REG-186 — Switch local workspaces without mixing notes or discarding drafts

- FlexNote 1.1.72 installed package and workspace handlers show a named, ordered list and close/open switching. InkBridge implements the same workflow with a green sidebar picker and its own workspace catalog. The original database remains the default workspace. Other workspaces have separate database, attachment, settings and sync directories. The program updater keeps its application-wide state.
- Switching waits for all editors, drains writes and closes SQLite before saving the active selection. A failed restart request restores the previous selection and resumes editing. Workspace selection and order are local to this Windows profile.
- Run `node scripts/original-reuse/check-local-workspaces.cjs` from `inkbridge`. It drives the Electron picker through create, rename, reorder, failure recovery and switching, and verifies that stored notes remain isolated across launches.
- Run `node scripts/original-reuse/check-workspace-relaunch.cjs <portable-build-directory>` on Windows. The 0.9.6 candidate completed two native relaunches from a single initial launch. The original workspace UUID, original note and last Chinese text entered before switching survived. The new workspace did not expose the note. The separate 0.9.5 → 0.9.6 test applied the signed delta through the actual update button and confirmed healthy restart, preserved settings and the last Chinese edit.

## REG-185 — Verified delivery must clear superseded program packages and release-test scratch

- CLI requires the exact portable upgrade receipt and signed full/delta build IDs. Verify both OneDrive copies before cleanup. Keep the current and tested base builds, and remove only recognized older program artifacts and registered successful release-test scratch.
- Release delivery tests cover missing receipts, wrong delta bases, known superseded artifacts, unknown files, failed tests, note snapshots, and latest local build pointers.

## REG-184 — Cross-board card cut and shared canvas parity

- Ctrl+X marks selected note placements. Ctrl+V commits the move and affected connections in one transaction and retains the original content IDs. Undo/redo share the destination board history and validate only the moved placements and connections.
- Keep the exported parent ID for grouped card placement. The readonly reader loads the desktop mindmap appearance rules before initial layout.
- check-clipboard-history drives actual shortcuts, same ID after board switch, repeated paste, move undo/redo and reopen. check-browser verifies nested group coordinates, branch colors and spacing in the actual share reader. Persistence tests check failed explicit batches are not automatically retried.

## REG-183 — Mindmap note mentions have low contrast and the picker loses Enter

- Extend the canvas mention style to note cards and other inline mentions. The mindmap Enter handler defers to the native picker while it is open.
- check-mindmap-xmind types @, verifies Up/Down select the native preview, inserts the selected note with Enter, and verifies Enter still finishes editing after the picker closes. Screenshot pixels cover both note and board link styling.

## REG-182 — Whiteboard mentions blend into colourful mindmap topics

- The native canvas renderer uses the contrasting black or white foreground for inline whiteboard mentions, including their existing icons and underlines. The format is applied only to the display layout.
- check-mindmap-xmind samples real CanvasKit pixels for dark and teal topics, inherited fills, icons and underlines before and after restart. It also follows the native board link.

## REG-181 — Use a fixed 20-colour palette for mindmap main branches

- User requested a fixed shared palette for both sides. Keep the first six colours and add 14 curated colours before cycling. Children and edges inherit their branch colour.
- check-mindmap-xmind covers 20 different colours, wrap at 21, child and edge inheritance, custom colours and restart.

## REG-180 — Mindmap main branches on opposite sides repeated the same default colours

- Use the saved main-topic order across both sides. Assign extra hues after the original six instead of repeating the palette.
- check-mindmap-xmind exercises a dual-side map with nine branches, matching child and edge colours, and stable colours after restart.

## REG-179 — Mindmap descendants used a lighter fill than the rest of their branch

- All levels use the resolved branch fill. Explicit sub-branch colours still apply to the selected topic and its descendants.
- check-mindmap-xmind samples rendered node backgrounds in Electron and checks that sibling branches retain distinct colours.

## REG-178 — Group refresh hides mind maps and the toolbar cannot delete canvas tables

- Group operations now invoke the current scene hydrator, including mindmap nodes and edges, for creation, move, ungroup and failure recovery. The previous closed-over base hydrator removed those nodes from the live scene.
- The native selection toolbar passes the canvas instance ID. Route standalone tables and other text elements to the existing text-element deletion service so deletion commits to SQLite.
- Extended check-native-groups and check-text-shape-tools. Both reproduced the bug before the fix and passed afterward, including drag, toolbar deletion and reopen.

## REG-177 — Complete tag page depends on canonical state, collections and lazy factories

- Port the full 1.1.70 tag parents and collection renderers; sidebar/service existence alone did not establish a usable feature. A missing host ESM route blocked startup, and an unregistered native lazy chunk requested 84840.undefined.js instead of rendering the table. Recover complete selected factories plus their original chunk IDs; repeated preparation retains dependencies from the same overlay.
- Confirmed UI regressions: matching a grandchild discarded its ancestors, and renaming only updated a local tree while canonical Redux remained stale. Preserve the matching ancestor path without writes; refresh canonical state after update/delete, while leaving native add actions in charge to prevent duplicate tags/groups.
- Pure reads do not initialize shared revisions. Stable workspace-derived built-in IDs avoid duplicates across windows; legacy missing system collections use original constructors as virtual read defaults, materialized only by a valid edit. New native notes and explicit tag targets save their association in the same transaction. Invalid batches stage nothing.
- Recursive tag deletion preserves notes/shared properties and removes dependent memberships and collection records. Merge safety now covers tag cycles, groups, collection/view references and property references; real delete/edit conflicts remain reviewable. Shared-window preconditions cover new property metadata.
- Related Node suite: 50 passed. Added exact SQLite/CAS snapshot transfer assertions for tags/groups/collections/views/properties/values. Real check-tag-page and maintained check-native-tags passed in isolated Electron profiles; the latter now explicitly seeds its sample card. Source ABI: 1085 identified export uses, zero missing; runtime tests cover dynamic exports for the exercised flows. See inkbridge/docs/TAGS_PORT.md.

## REG-WJ-004 — 新增註解後，原詞卡仍須能點開

- 第 004 集改標題與長詞標註後，原有 15 個點擊入口消失，即使詞庫仍有原文。
- 重新產生頁面時保留原詞義，並檢查原有入口都還在。原詞因改字或長詞包住而無法在正文點到時，列入篇末補充詞語。

## REG-WJ-003 — 第 003 集標題及插圖要與正文同一幕

- 第 3 集曾在引導語與對話中間換節，畫戟、神鐵、金箍棒及龍王密謀也出現在錯誤的小節。
- 七節應各有一張原圖；兩題動動腦在相關情節之後。重新編譯時保留已審校的正文、注音及互動詞卡。

## REG-WJ-002 — 西遊記插圖須遵守道具與人物的登場順序

- 第 11 集與第 12 集前兩節，悟空頭上只有金毛。第 12 集第 3 節試戴花帽，第 4 節才畫出緊箍。
- 八戒在第 17 集高老莊篇登場。前面的插圖不能出現八戒，高老莊篇要依每節情節區分回憶、喬裝與實際在場人物。
- 逐節審圖，並在正式站確認第 11～20 集各有七節、每節一張可載入的插圖。編譯設定保留小節標題與插圖的對應。

## REG-WJ-001 — 西遊記第 001、002 集每個故事小節都必須有插圖

- User-approved scope (2026-11-20): finish episodes 001 and 002 only, preserving their existing seven story sections each. Keep the original six episode-001 illustrations; add its missing departure scene and all seven episode-002 illustrations in the same watercolor picture-book style.
- Baseline browser check reproduced episode 001 section 7 with zero images; episode 002 had zero images in all seven sections. The source only had six artwork files. This is missing artwork and build integration, not broken URLs.
- Manifest-based rendering must preserve story text, Zhuyin, vocabulary and interactions, retain existing artwork, remain idempotent, reject section-heading drift, and leave episodes 003–070 unchanged.
- Checks: `xiyouji-illustrations/test_manifest.py` and `xiyouji-illustrations/reader-flow.js`. The browser flow follows the existing reader control regression and additionally decodes each illustration and checks desktop/mobile bounds. Scope vocabulary close to `#vocabModal`, because the reader now also has a separate notebook close button.

## REG-176 — Old client lineage caches omit new merge metadata and block startup

- Actual report (2026-11-20): after reopening 0.8.0, startup reports version relationship record conflict. Read-only comparison reproduced it: one local cached record omitted mergeDigest while shared lineage and the manifest retained it; database SHA-256, byte count and both parents were identical. A pre-0.8 reader had projected away the extension.
- Reconcile missing merge/authority extensions only when all original causal fields and the immutable database identity match. Preserve richer metadata in the in-memory graph without rewriting immutable records. Defined extension mismatches, changed parents and changed database hashes still fail closed; no note or snapshot is overwritten.
- Regression: snapshot-lineage.test.cjs covers mixed-version records and true conflicts; sync-merge.test.cjs exercises the real index/startup path, later peer edits and unsynced local Chinese. Maintained check-auto-merge.cjs now restarts Electron with a stripped legacy cache before continuing automatic updates and conflict protection.
- Real profile was replayed read-only: the formerly failing records scan now succeeds and retains mergeDigest. No formal restore or authority command was issued.

## REG-175 — Merge independent edits and review real conflicts without losing unsynced changes

- User-approved behavior (2026-11-18): merge different boards/cards and independent fields of a card; review real conflicts individually. Later explicit addition: publish this computer's whole current workspace as authoritative, align peers once, first back up their unsynced edits, then resume normal synchronization.
- Three-way comparison uses a unique verified common ancestor, semantic rich-text/body pairs, per-field objects and atomic positions. Ignore revision/view bookkeeping, reconcile native geometry mirrors, preserve independently added records and immutable assets; review delete/edit, dangling relationships, cycles and duplicate diary dates. Verified equivalent concurrent merges converge. Never guess a base removed by an older release.
- Persist review choices locally; revalidate changed heads before Finish. Stage a schema-1 SQLite checkpoint with both parents; use existing window reload/rollback and add main-process late-write/attachment gating. Rollback restores the old merge-base along with the old DB/head. Sparse retention pins each device's needed common base without rewriting unchanged watched files.
- Explicit authority generations are causal, not timestamp winners. Unknown old-generation edits are backed up before replacement and remain visible as saved backups; they cannot silently reappear in new merges. Future edits inherit the generation. Concurrent authority commands require another explicit command. Both computers need the new client.
- Related Node tests: 60 passed. Actual Electron: check-auto-merge (two-item review/navigation, final Chinese, reopen, stale decisions), check-authority (two apps/separate simulated OneDrive caches, unknown edits backed up, one-time alignment, later edits and main-window close), check-sync-settings (final unflushed Chinese before restore), check-seamless-sync with HTML (composition/stale IPC/window preservation). check-seamless-sync now expects the user-approved per-item notice instead of the old whole-workspace conflict notice; persistence assertions remain.
- See inkbridge/docs/SYNC_MERGE_AND_AUTHORITY.md. Formal profiles and notes were not changed. Real second-machine and actual OneDrive transport latency are not claimed as tested.

## REG-174 — HTML snapshots falsely reported incomplete by automatic sync

- Report (2026-11-18): this computer marked v2149 as files missing although its SQLite and all 126 CAS assets existed and passed read-only full SHA-256 validation. HTML was added to the full validator, but the actual lightweight live-sync index still only accepted image/PDF extensions. The prior HTML transfer test exercised the older snapshot publisher instead of createSyncSnapshots.
- Share the strict CAS asset-path validator between full validation, automatic index and read-only diagnostics, retaining directory/hash binding and traversal rejection. Pass manifest byte lengths into durable-outbox publication so legitimate empty CSS/JS resources are copied and verified. No snapshot data/schema or branch policy changes; missing or corrupt files still fail closed.
- Added html-sync-index.test.cjs: real HTML collector and durable outbox, empty CSS both absent/present, latest candidate, unsynced Chinese retained, missing-file rejection, direct isolated restore and every supported extension. Extended maintained check-seamless-sync.cjs with INKBRIDGE_HTML_SYNC=1: actual Electron startup/live auto-load with HTML/empty CSS, native window and multiwindow retention, composition barrier, stale IPC rejection and genuine conflict preservation.
- Related HTML/sync/snapshot/retention/order suite: 15 passed. ZIP/full/delta/update rollback suite: 5 passed. Formal profiles/exchange inspected read-only; no restore or republish of user notes. Final portable HTML live-sync also passed. A copied real 0.7.7 install upgraded through the ZIP-only update button to 0.7.8, restarted healthy and retained final Chinese edits/settings. check-portable-update now accepts INKBRIDGE_UPDATE_BASE and does not swallow failed clicks. Physical second computer not operated; its separate reported update error still needs its exact message.

## REG-173 — HTML drops must retain the complete page and resource closure

- Older drop97101 converted HTML into a note, discarding full-page layout, CSS and scripts. Port complete FlexNote1.1.70 drop28416/61186, helper78784, WebsiteCard constructor and backend71891 collector; retain existing native10764 canvas/iframe renderer and shared Redux singleton.
- Persist a hash-bound HTML bundle and every local dependency in CAS; publish via the existing coordinator, snapshots and restore validation. Share only the selected bundle closure, retain relative resource paths, MIME and current-publication membership. No source paths or publisher keys enter the public graph.
- Native iframe rules are retained, including browser storage needed by interactive pages. Desktop page.<hash> has a separate origin and cannot access the desktop preload; sharing remains a public read-only origin. No new wildcard CORS policy was added.
- check-html-pages uses trusted OS file drops, CSS imports, Chinese/space filenames, image/font/module imports, actual clicks, source-independent restart and no view revisions. html-pages.test covers complete peer restore, empty/uppercase CSS, private scope, actual local workerd/R2 publication, revocation and missing-resource refusal. check-html-share and check-html-cloud cover real browser offline/live rendering and fixed URL replacement. Related PDF drop and attachment/protocol/snapshot/catalog/share regressions pass; see inkbridge/docs/RELEASE_0_7_7.md.

## REG-172 — Checklist indentation must match between editing and canvas paint

- Reproduced the same synthetic heading/checklist card before and during editing. Generic bullet CSS overrode the checklist padding, adding 20 world pixels of indentation and changing wrapping. FlexNote 1.1.70 excludes checklists from that selector.
- Port the verified selector exclusion and editing-only NoteCard stroke (black in light theme, white in dark; native 2.5 screen pixels), retaining existing renderer lifecycle and selection colours.
- Real Electron check-edit-layout fails on 24px padding before the fix; passes 4px padding, native/DOM text advances and insets, actual black frame pixels, Chinese Ctrl+S/restart and no content version from viewing. Related check-editor-169 and check-content-blocks pass. The former now uses F2 as required by REG-150: Enter creates a sibling; all original persistence assertions remain.
- See inkbridge/docs/RELEASE_0_7_5.md. Formal notes and FlexNote profile are unchanged.

## REG-171 — Native focus settings must drive actual Canvas paint

- User requested FlexNote focus mode: complete original section, opacity and independent connected-node/edge options. Previously the host disabled the section and omitted focus props at the Canvas boundary.
- Reuse native79790 selected-ID calculation and native10764/66597/60647 rendering. View settings remain device-local; no shared revision or content changes.
- check-focus-mode fails before fix and passes after, including real raster comparisons, selection/clear, 0/100 opacity, separate connected options, board switch and restart. Related check-media-file-names passes before/after. Its old two-controls expectation is explicitly replaced by the user-authorized focus switch; per-board file-name expectations remain unchanged. See inkbridge/docs/RELEASE_0_7_4.md.

# REG-170: Diary and Todo navigation must persist through the shared workspace

- Latest FlexNote 1.1.70 complete diary 55411 and todo 23997 parents are connected with reviewed dependencies. Specialized diary service wrappers must use the same isolated SQLite bridge; editor registration participates in the existing flush and composition barrier.
- Empty/read/reopen must not create content versions. Checklist changes preserve source AST; diary and todo catalogs retain shared-window preconditions and travel in validated workspace snapshots.
- Related checks: original-diary, original-todos, diary-snapshot, workspace-window-sync, catalog, original-catalog, native-attachments-connections; real Electron check-diary-todos and affected shell navigation. See inkbridge/docs/RELEASE_0_7_3.md.

# Regression Memory

## REG-169 — Joining a common latest checkpoint must not create a restore branch

- Evidence: two actual checkpoints had equal boards, contents, instances and meta rows, yet the recipient read created a new restore UUID. The sender's later background edit then appeared as a sibling; passive recipient was reported as modified.
- Fix: after editor flush, clean joins of current/successor/equivalent versions adopt the received ID. Only ancestor rollback or explicit local-content resolution creates a forward restore. Recognise legacy fake restores only with causal-direction proof plus SHA-verified exact shared-state comparison; persist hash-bound equivalence records independently of large payloads. Genuine edits/rollbacks remain distinct.
- Tests: new filesystem/SQLite regression fails branches before fix and passes newer afterwards, including dirty recipient, proof across restart/pruning, real rollback. Actual Electron seamless test joins same checkpoint with no added UUID then observes independent peer editing update in original window; conflict and IME/late IPC/view protections retained. Settings restore/Chinese protection regression passes. No unrelated suite.

## REG-168 — Background snapshot scans flicker and prevent restore selection

- Report: settings repeatedly flashes searching and disables every control, preventing selection of a specific backup. Background scans used run(scanSnapshots), toggling native modal busy state, disabling all buttons, and replacing every row on each poll.
- Fix: background scans are nonblocking; unchanged keyed rows retain identity. Preserve details/focus/scroll, ignore stale closed-view results, defer paints during real operations. Separate metadata-only history from restorable/pending payloads and show counts independently.
- Test: actual Electron check-sync-settings gates scan IPC; old code fails enabled assertion. New code passes pending-scan controls, unchanged DOM/detail/scroll, arrival refresh, targeted restore and latest Chinese text protection. No data/schema/retention behavior changes.

## REG-167 — Sync checkpoint retention, restore protection and ZIP-only latest updates

- Separate immutable lineage from disposable full payloads; a lagging device can traverse retained metadata and load one latest checkpoint. Preserve dirty content, pending payloads and true branches. Sparse backup retention follows verified FlexNote hourly/daily/weekly/monthly union.
- Settings automatically scan and refresh, sort stable newest-first, and validate only selected payloads. Explicit restore preserves all editor content then creates a forward restore checkpoint. Concurrent checks await the same result instead of returning undefined.
- Failed preservation fixture had typed into the computer-name field rather than the actual note. Use the native child card editor, assert Chinese text exists first, then prove it remains in backup SQLite after restore. Keep content assertions, wait actual restore commit, and identify main window by object instead of enumeration order.
- ZIP-only v2 signed per-file envelope supports direct delta or full latest fallback, rejects damaged/extra/duplicate payloads and restores failed launches. Delivery verifies every ZIP payload and copied package before clearing old full program archives; never deletes notes/assets/user reports.
- Related Node groups and Electron seamless/entry/settings flows pass; packaged checks and final delivery recorded in inkbridge/docs/RELEASE_0_7_0.md. Physical other-PC transfer remains external; broken legacy ancestry is not guessed from dates.

## REG-166 — A lagging computer mistakes retained history for sync branches

- Report (2026-11-16): another computer still blocks at the version list after switching to 0.6.2. The local exchange has 42 snapshots with 12 disconnected tips after retention. Remote device state remains uncollected, so this is a reproduced cause, not proof that all remote cases are resolved.
- Reproduction: prune A→B→C history while a second device is based at a retained daily snapshot. The filesystem regression expects newer but got branches. Existing retention recognised old snapshots only from the newest device, not the reverse direction.
- Fix: when the local base is explicitly certified as an ancestor of an available retention anchor, recognise the anchor and descendants as successors; mark other certified history superseded without pretending to order it against the local base. Unlisted branches, local content changes and uncertified deleted bases still block automatic loading. First-time pairing excludes certified superseded tips.
- Tests: related Node tests 10/10, actual Electron check-sync-entry with a retention gap and missing DB arrival, check-seamless-sync (live same-window load, multiwindow, composition, late IPC, true conflict preservation) pass. Read-only diagnostic excludes note bodies, database content and credentials. No unrelated full suite or formal data changes.

## REG-165 — Repeated "正在同步，等待資料到齊" warning with nothing to sync

- Report (2026-11-15): a yellow warning "正在同步，等待資料到齊／點左下角燈號處理" kept popping up at the top right and the lamp showed the same, with "查看版本／保留本機版本". Read-only check of the real exchange folder: all 53 snapshots of the paired workspace were the current one and its ancestors; the startup status was `other-workspace` because of an old test workspace (2026-11-02, revision 2) in `snapshots/`. `live-sync.cjs` mapped every result other than incomplete/unavailable to the decision state, and every title other than conflict/branches to "等待資料到齊", so each periodic check raised the warning again.
- Change: `live-sync.cjs` treats `other-workspace` as ready (status is computed only for the paired workspace; retention already leaves other workspaces alone) and gives `unknown` and `pairing` their own titles. With the user's approval the old test workspace was moved (not deleted) out of the exchange folder to `01_Home\InkBridge-舊測試工作區-7e967fbe`; the read-only check then reports `current`.
- Test: `check-seamless-sync.cjs` adds another workspace's snapshot to the exchange folder: the check answers ready and the lamp has no attention notice; a real two-computer conflict still shows "兩台都有新版本". Its waits for remote content now retry while the window reloads (an existing race). Passes twice; `check-sync-entry`, `tests/startup-snapshot-status.test.cjs`, `tests/sync-outbox.test.cjs` pass.

## REG-164 — Region layout and view tabs like FlexNote

- Request (2026-11-15, three FlexNote screenshots): the right-top view icons are spread out, and in FlexNote the canvas is a separate rounded area with a thin white strip between it and the tabs. Causes: `compact-shell.css` fixed the view tab slot at 286 px (the original tab list stretches its tabs across it), and the canvas filled the area edge to edge, running under the right panel.
- Change: view tabs sized to their content and placed together with the card-list toggle before the window controls; below the tab bar the window is white (the original folder-shaped active tabs run into it); the canvas is a grey rounded board 6 px inside the white surround and ends 6 px before the right panel, so all four corners show; the native canvas tools no longer offset for the panel. Two intermediate attempts the same day (grey surround, pill tabs) were replaced after the user's screenshots.
- Test: layout screenshots; `check-shell`, `check-native-resize-lod` (board x is the sidebar width plus the 6 px strip), `check-tooltip-titlebar`, `check-highlight-image-mode` (panel measured before it widens), `check-video-highlight-board`, `check-youtube`, `check-baidu` pass. `check-shell-parity` had been failing before this change: it opened the outline on an empty workspace and expected a row, and it measured the panel during its opening animation. Updated (user request, same day): it adds one card first, waits for the panel to settle, expects the history tabs at 260 px and the view tabs together before the window controls instead of aligned with the panel, checks the white strip and the rounded canvas ending before the panel, and checks the closed sidebar through the closed state and the board position (the sidebar element keeps its size inside its collapsed container). It passes twice in a row.

## REG-163 — Record page for Baidu cards

- Report (2026-11-15): pressing 紀錄 on a Baidu card shows "在這台電腦找不到影片檔案" with the NetDisk path. The record page's InkBridge check (local videos linked by path) also ran for Baidu cards, whose path is the NetDisk path.
- Change: `original-shell.mjs` VideoRecordPage checks the local file only for platform local; Baidu cards go straight to the original player, which streams through `/baidu-media/`.
- Test: `check-baidu.cjs` step 4b (紀錄 on the playing board card opens the record page, the video plays, no missing-file message). Regression: `check-video-record` passes.

## REG-162 — Default cover for Baidu cards

- Report (2026-11-15): of four Baidu cards some stay black (also after restart), and a card that showed a picture turns black when another is played; the user expected the agreed default picture. Cause: a Baidu card had no cover until the original first-frame capture (42454) succeeded while it played, and that capture of an HLS stream often times out when the next video starts. Local videos get a cover at 10% through a hidden copy, which an HLS stream cannot give.
- Change: `baidu-disk.cjs` `thumb` (Baidu's own thumbnail through filemetas thumb=1, as a data URL); `original-shell.mjs` saves it as the card cover right after `addMediaCard`, and once at start for Baidu cards that still have none. The board caches each layer's drawing and redraws only on position/size/lastEditedTime changes, so after setting covers the original layout epoch (22818 xB.bumpEpoch) is bumped, and again once the images are in the original image cache (33158 Yw).
- Test: `check-baidu.cjs` (cover from the thumbnail right after import; the panel starts on the cover and the marker starts the player); a four-card run (covers at import, one filled at the next start, cards keep their covers while others play). Regression: `check-video-highlight-board`, `tests/baidu-disk.test.cjs` pass.

## REG-161 — 紀錄 button above YouTube cards

- Report (2026-11-15): on a YouTube card the 紀錄 button above the card cannot be pressed (and is hard to see). The original overlay (47766) calls the toolbar slot with variant "local" (inside the black frame of a local video) or "web" (the row of white buttons above a link video, which ignores the pointer except for its buttons). The InkBridge button was styled only for "local", so above a YouTube card it had no pointer events.
- Change: `board.mjs` `videoToolbarMore` uses the variant: "web" looks like the original white buttons and takes the pointer; for a YouTube player the record page opens at the iframe's current time (28931 Ym getCurrentTime). Button positions per video type are the original layout (link videos above the card, local videos inside the frame).
- Test: `check-youtube.cjs` step 6 (real click on 紀錄 above the playing card opens the record page). Regression: `check-video-record` passes.

## REG-160 — Baidu NetDisk video cards (video record phase three)

- Request (2026-11-14): Baidu NetDisk only (no Quark/Aliyun, no upload/sync), with the user's own Baidu Open Platform app. The original logs in with FlexNote's built-in Baidu app through `flexnote://baidudisk`; InkBridge uses the user's keys (encrypted with Windows safeStorage in `Profile/baidu-app.json`) and Baidu's device-code login (token encrypted in `Profile/baidu-token.json`, refreshed on expiry).
- Change: `src/main/baidu-disk.cjs` (original service results: list, search, filemetas, ad-token M3U8 stream, SRT subtitles); `host.cjs` IPC `inkbridge:baidu`, CSP connect/media for the Baidu stream hosts, request filter, pan.baidu.com Referer for segment hosts, CORS header for the page origin; `original-shell.mjs` original service names; `apply-baidu-patches.cjs` (67569 keeps local/remote/baidu tabs; 80716 skips the first-frame cover on a render without card data, which threw for Baidu cards). Search results keep `fs_id` (the original's did not, so importing from search saved fileId "undefined"). The preload `invoke` sends one payload, so the method and argument travel as one object. Follow-up 2026-11-15 (user: list works, playback fails on a real account; FlexNote plays it): the stream is relayed by the main process through local `/baidu-media/<id>` addresses (playlist rewritten, segments with the pan.baidu.com Referer, token never in the page), a first answer that is already the playlist (no ad wait) is accepted, the page keeps its own-origin-only policy, and failures go to `Logs/baidu.log` without query strings.
- Test: `check-baidu.cjs` (local fake Baidu + ffmpeg HLS; tabs, device-code login, list, search, import, ad-token stream, automatic cover, marker screenshot, restart keeps login, encrypted storage, logout); `tests/baidu-disk.test.cjs`. Regressions: `check-video-highlight-board`, `check-youtube`, `check-shell`, `tests/youtube.test.cjs` pass.

## REG-159 — Video highlight panel: large-image mode

- Request (2026-11-14): a third display mode in the video highlight panel where the screenshot width follows the right panel. Not in the original (61453 toggles standard ↔ compact, kept in localStorage `videoHighlightCompact`; 79719 shows a fixed 78×44 thumbnail); agreed with the user: the same button cycles standard → large → compact, the same key also stores `large`, no height limit (video frames are landscape), time/title/note stay below the image.
- Change: `inkbridge/scripts/original-reuse/apply-highlight-image-mode-patches.cjs` (61453 state, tooltip, image icon for the large mode, `data-inkbridge-highlight-view`; 79719 passes `inkbridgeLargeImages` and draws the screenshot at the panel width with its own aspect ratio).
- Test: `check-highlight-image-mode.cjs` (standard 78 px, large follows the panel width, compact hides it, back to standard, large remembered after restart). Regression: `check-video-highlight-board` passes.

## REG-158 — YouTube video cards (video record phase three)

- Request (2026-11-14): YouTube and Baidu NetDisk for the video record; settings stay as the original. The original adds a YouTube card from the link tab, plays it through a local player page (`get-youtube-shim-origin`), reads time with postMessage and captures marker frames with `screenshot-embedded-frame`; its title/cover lookup calls the YouTube Data API with FlexNote's own key.
- Change: `src/main/youtube.cjs` (own player page with the same protocol, embedded-frame screenshot, key-free oEmbed metadata and thumbnail download); `host.cjs` starts the player page before serving, adds it to `frame-src`, and allows only the YouTube player hosts; `apply-youtube-patches.cjs` routes the 84539 lookup to InkBridge (cover saved as a workspace file through 45023 b0); `apply-video-record-patches.cjs` lets the phase-two marker and 📍 logic accept the YouTube iframe (28931 Ym) and upgrades the already applied phase-two insertions in place. While making this change, a separate once() that edited text inside an earlier insertion made that insertion apply a second time; fixed by folding the edit into the insertion with an in-place upgrade (each block now appears once and re-running changes nothing).
- Test: `check-youtube.cjs` (network; title/cover, cover file, local player, marker at 4.9 s with frame, 📍 at that time, restart); `tests/youtube.test.cjs`. Regressions: `check-video-highlight-board`, `check-video-toolbar-insert`, `check-shell` pass.

## REG-157 — Image and video file names: separate switches, per board

- Request (2026-11-14): split 顯示圖片和視頻檔名 into image and video switches, and let each whiteboard keep its own choice. The original has one global switch (`showMediaFileNameOnCanvas`, localStorage and UI slice) read by the media drawer (176) and the names pass (66597). User decisions: only the file-name switches are per board; a board without its own choice follows the current global switch.
- Change: `media-file-names.mjs` stores a board's choice in its attributes as `inkbridgeMediaFileNames {image, video}` (through the existing `updateBoard` service; the first change saves both kinds) and answers `__inkbridgeMediaFileName(kind, ctx)`. `apply-media-file-name-patches.cjs` makes 176 decide per card kind (name above the card, placeholder title) and lets the 66597 names pass run when either kind is on. `prepare-sharing.cjs` replaces the 46979 settings row with two rows built from the original row and switch components; the settings gate in `original-shell.mjs` enables both.
- Test: `check-media-file-names.cjs` (two rows, only they enabled; image on for one board saves `{image:true, video:false}` and draws the name above the image card; another board keeps the default and its own video switch does not change the first; restart keeps both). `check-video-highlight-board` updated to the video row and passes; `check-shell` passes.

## REG-156 — Windows folder/file paths in notes could not be opened

- Report: a pasted path such as `C:\Users\ji3cp\Documents\ESS` could not be opened (2026-11-14). Same as the original FlexNote 1.1.70: its auto-link recognises only web addresses, e-mail and `flexnote://` (73866), and its link editor turns every other address into `about:blank` (91362). User decision: add it in the desktop app.
- Fix: `apply-link-path-patches.cjs` (chained from apply-integration-patches): with `globalThis.__inkbridgeLocalLinks` (set by the desktop main and standalone windows, not the web reader) auto-link recognises `C:\…` and `\\server\…` up to the next space, and the link editor keeps such paths. A click reads the stored address and goes through `openUrl`; `open-links.cjs` opens folders in Explorer without asking, asks before opening files, and only reports a path missing on this computer. A relative link resolved to InkBridge's own address is refused. The link node's DOM href stays sanitised.
- Test: `tests/open-links.test.cjs`; `check-note-links.cjs` (pasted folder path becomes a link and opens directly; pencil link editor accepts a path; missing path reported; local file asks; web links click/Ctrl+click). Regressions: `check-standalone-windows`, `check-shell`, `check-browser` (web reader) pass. `check-content-blocks` "legacy callout migration" failed in some runs: opening the old note migrates its callout in an editor update that rewrites the title input; when the test typed before that update (about 50 ms after opening) the text was overwritten. The test now waits 400 ms before typing; not re-run after that change.

## REG-155 — Links in note cards did nothing

- Report: a Teams/SharePoint link pasted into a card showed its short name but could not be opened (2026-11-14). Cause: the original opens a web link with a click while editing (service `openUrl`) or Ctrl+click (`window.open`); FlexNote 1.1.70's main process hands both to `shell.openExternal`. InkBridge had no `openUrl` service and its window-open handler denied everything without handing off. 複製鏈接 in the card menu copies the card's own `flexnote://` link by original design; the URL itself is in the link editor (pencil).
- Fix: `src/main/open-links.cjs` (user decision): web, mail and app links (Teams, Office, Zoom…) go to the system; local files, Windows/UNC paths and `search-ms:`/`ms-msdt:`/`shell:`/`ms-settings:` ask first with the full path; script and in-browser schemes are refused; nothing opens inside InkBridge. Used by the main and standalone windows' window-open handlers, IPC `inkbridge:openLink`, and the shell's `openUrl` service.
- Test: `tests/open-links.test.cjs`; `check-note-links.cjs` (real Electron, system calls recorded: click and Ctrl+click open the web link once, local file asks first, cancel opens nothing, no in-app window). Regressions: `check-shell`, `check-standalone-windows` pass; `check-content-blocks` failed in some runs while test windows lost focus and passed 8 of 8 alternating runs with and without the change.

## REG-154 — Pasting an image made the mindmap disappear

- Report: pasting an image on a board with a mindmap removed the map from the canvas (2026-11-14). Data stayed in SQLite; a restart brought it back. Cause: the note/media writer was created with `hydrateScene: sections.hydrate` before `board.mjs` wrapped `sections.hydrate` to also redraw mindmaps and video highlight cards, so its refresh after a media card replaced the scene without them. A closing render after the pasted image loaded also hit the mindmap paints freed on `beforeunload`.
- Fix: pass `hydrateScene: () => sections.hydrate()` so the current refresh is used; do not free the mindmap paints on `beforeunload`. Also restores LF endings in four files that 23fb88e had converted to CRLF.
- Test: `check-mindmap-xmind.cjs` (paste a synthetic PNG with a topic selected: media card added, every topic still on the canvas; no page errors through restart; run twice). Regressions: `check-video-toolbar-insert`, `check-video-highlight-board`, `check-mindmap-appearance`, `check-drawing-mindmap-menu` pass.

## REG-153 — Mindmap colour menu did nothing in the XMind style; custom colour picker under the menu

- Report: picking a colour from a topic's right-click menu did not recolour its branch (2026-11-14), and the "+" custom colour picker opened under the menu. Cause: the XMind drawing took colours only from the main topic's position and never read the original `color`; the picker's portal had z-index 100000 and the menu 1000000000.
- Fix: branch colour is the nearest chosen `color` (one that differs from its parent's; white means default), else rainbow; the root uses its own colour as fill. On update, descendants still carrying the old colour take the new one (the original copies the parent's colour into new children). While a context menu is open, overlays added to `<body>` are raised above it.
- Test: `check-mindmap-xmind.cjs` (blue on 麥當勞 colours its branch, other branches unchanged; a copied child colour follows a change to red; custom picker usable above the menu; white restores rainbow; restart). Regressions: `check-mindmap-appearance`, `check-drawing-mindmap-menu`, `check-mindmap-keyboard` pass.

## REG-152 — Right panel header tooltips hidden under the window buttons

- Report: hovering 折疊所有 in the right 高亮 panel showed a tooltip cut off by the minimise/maximise buttons (2026-11-14). The earlier fix only translated it. Cause: original tooltips open above their button, and InkBridge windows draw the native buttons over the top 36px (`titleBarOverlay`).
- Fix: `scripts/original-reuse/tooltip-titlebar.mjs`, installed by the shell. A `[role=tooltip]` that overlaps the native button area (`navigator.windowControlsOverlay`) moves just below its trigger (`translate`). Other tooltips are unchanged.
- Test: `check-tooltip-titlebar.cjs` (synthetic video with one marker; hovers each top-right button; 折疊所有 and 緊湊模式 moved, none covered). Regressions: `check-shell`, `check-video-highlight-board` pass.

## REG-151 — Mindmap toolbar on every click; context menu covered it; German labels

- Request: a click on a topic should not pop the floating toolbar; its tools belong to the right-click (user chose "toolbar + original menu", 2026-11-14). Reproduction after the first version: the original context menu opened at the pointer over the toolbar, Escape cleared the selection but left the menu open, and toolbar popovers (節點標記) opened under the still-open menu. The original zh-TW bundle labels the collapse/expand-children buttons in German.
- Fix: `installMindmapContextToolbar` (hide while only topics are selected, show on right-click, move the menu below the toolbar with `translate`, close it on a toolbar press); exact-value zh-TW label correction.
- Test: `check-mindmap-xmind.cjs` (hidden on click, shown on right-click without overlap, 收合子節點 label, toolbar press closes the menu and the marker panel is usable, hidden after reselecting); appearance and drawing checks now right-click before using the toolbar; check-card-toolbar-menu unchanged.

## REG-150 — Mindmap drop beside a topic reordered it instead of nesting it; root Enter and cut/paste did nothing

- Reproduction: dragging A to the right of sibling C showed the original "insert after C" marker (10764 only offered before/after outside a node), so A could become C's child only when dropped exactly on C. Enter on the central topic only started editing; editing Enter immediately created a sibling (not XMind's two steps); Ctrl+X/Ctrl+V did nothing for topics; a "+" sat beside every selected topic.
- Fix (user-approved XMind parity, docs/MINDMAP_XMIND.md): child-side drop zone patch in 10764; "+" drawing and hit area removed in 53861; key layer re-dispatching original keys; subtree clipboard with `inkbridgePasteMindmapNodes`; original whole-map copy/paste left to the original paste.
- Test: `check-mindmap-xmind.cjs`; older checks updated for the new Enter semantics. A pasted whole map (root copy) must still create a second placement (`check-canvas-undo-kinds`), which the first paste handler broke and was fixed by leaving canvas copies, images and files to the original.

## REG-149 — Video covers blank (frame 0); media filename setting unreachable

- Reproduction: the original 42454 automatic cover calls 79719 `Hz(fileId, video, 0)`, but `Hz` ignores the time for a `<video>` and draws whatever frame the live player shows on first load, normally frame 0. Videos that open on a white or black frame got a white or black cover, which is what the card shows after restart until it plays. Separately, the original 顯示圖片和視頻檔名 switch lives in the bottom-right whiteboard settings popover (46979), whose button the host gate disabled.
- Fix (user decisions 2026-11-13): the cover is captured at 10% of the duration from a separate hidden `<video>` with the same source, so the video being watched is never seeked; on missing duration, a load error or an 8s timeout it falls back to the original live capture. The settings button is enabled; inside its portal popover only the filename switch is connected, and every other control stays visible but disabled and inert.
- Test: `check-video-highlight-board.cjs` asserts the automatic cover is the 3s frame of the 30s fixture with no hidden video left behind. It then asserts the settings popover has exactly one enabled control, that a disabled background option changes nothing, and that turning the filename switch on survives a restart. A manual cover per card remains the original record page 字幕 → 將當前幀設為封面.

## REG-148 — Highlight list shows "Expand All" in English; cover button in simplified Chinese

- Reproduction: the original zh-TW bundle has no `expandAll`/`collapseAll` (highlight list header, 41 component q) nor `setCurrentFrameAsCover`/`setVideoCoverSuccess`/`setVideoCoverFailedRetry` (95823 subtitle panel), so the original UI fell back to English or to its simplified-Chinese defaultValue.
- Fix: `original-shell.mjs` fills only those missing zh-TW keys when the shell first renders (the i18n instance does not exist when the shell connects); existing translations are never overwritten.
- Test: hovering the panel header button shows 展開所有; the record page subtitle tab's 將當前幀設為封面 changes the stored cover.

## REG-147 — Clicking a playing video card does not select it; its toolbar appears only after a drag

- Reproduction: once a video card plays, the original 47766 overlay covers it and its root stops mousedown, and the player inside stops it first; the canvas never selects the card, so its toolbar stays hidden until the card is dragged. The original FlexNote behaves the same (user report 2026-11-13, fix requested).
- Fix: the overlay root selects its own node in the capture phase (`__inkbridgeSelectVideoNode`; Shift/Ctrl adds to the selection) and still stops the event, so playback controls behave as before.
- Test: `check-video-toolbar-insert.cjs` deselects, clicks the playing overlay and asserts the card is selected and its toolbar visible.

## REG-146 — Side-panel video markers stored as 00:00 and a highlight card's 📍 lost its time

- Reproduction: whiteboard → right panel 高亮 → a video. The original embedded player (80716) shows only its cover until clicked, so there is no `<video>` and the original 79719 stored the marker at 0 (the 00:00 rows in FlexNote too). A dragged highlight card's 📍 (original openVideoInSidebar, 84539) decided from `window.location` whether a board was showing; this host's URL never contains /flow, so it added the video to the reference list instead and the time was lost. Even in the media view the player stayed on its cover and ignored the time.
- Fix (79719 / 84539 patches in `apply-video-record-patches.cjs`): a marker first starts the embedded player and waits for its metadata, then reads the exact time (a local video that cannot load adds no marker); 84539 asks the host (`__inkbridgeOnWhiteboard`); opened with a time, the panel starts the player at that time and focuses and scrolls to that highlight with its own focus state. The time effect re-runs when the video card finishes loading.
- Test: `check-video-highlight-board.cjs` marks before the player exists (time equals the started player's), marks at 7.36s, drags to the board, clicks 📍 and asserts the side player is within 0.3s of the highlight and the row is in view.

## REG-145 — Highlight card left on the board after Delete; toolbar media button greyed out

- Reproduction: Delete on a dragged highlight card removed its `video-highlight-instance` row (original 94700 batch delete) but the node stayed; the host canvas only drops node types it rebuilds itself. Separately, the left toolbar's media button was disabled by the host tool gate although its popover worked, and its image entry hit the same missing-dialog problem as REG-143 (toolbar child 7).
- Fix: the delete service also removes the nodes; undo's instance lookup includes video highlight placements. The media button is identified (`data-inkbridge-tool=media`) and allowed; toolbar child 7 (original image dialog) is mounted; the audio entry (not ported) stays visible but disabled.
- Test: `check-video-highlight-board.cjs` deletes a card (highlight kept), undoes (card back), deletes again; `check-video-toolbar-insert.cjs` asserts the media button is enabled, 圖片/視頻 on and 音頻 off, and an uploaded 320×200 image is stored. A 2×2 image is still rejected with "Invalid width" (not examined).

## REG-144 — Video record tab has no icon

- Reproduction: 紀錄 opens the record page, but its tab shows no icon. The host created the history tab with type `MediaCard`; the original 23733 strip keys the /video page, its icon and its tab routing on type `video`.
- Fix: create the tab with `video`, and answer the strip's `findTargetsByCardIdAndType` for `video` from the video cards. Existing tabs keep their stored type until closed and reopened.
- Test: `check-video-toolbar-insert.cjs` asserts the tab icon and that switching away and clicking the tab returns to the video page; `check-video-record.cjs` restart has no page errors.

## REG-143 — Toolbar video placement leaves a blank unsaved video card

- Reproduction: left creation toolbar → 媒體 → 視頻 → click the board. The original 48626 places a pending MediaCard and calls its video dialog setter, but the host's UI-only toolbar composition omitted toolbar child 6 (the original 67569 video dialog). Result: a black, file-less card with the record button, never written to SQLite and gone after restart.
- Fix: include child 6 in the UI-only toolbar (`apply-integration-patches.cjs`). The original dialog then opens after placement; cancel removes the pending card through the original `t8`.
- Test: `check-video-toolbar-insert.cjs` places via the toolbar, cancels (no card left), then creates with a synthetic MP4 and asserts one stored path-linked card that plays. Toolbar 圖片／音頻 placements were not examined in this fix.

## REG-104 — Video highlight markers recorded at 00:00 or up to one second late

- Original 79719 marks with a time polled once per second, and binds its `<video>` only two seconds after mounting (never in the embedded sidebar player when the load callback is missed). A marker pressed before binding was stored as 0; others could be up to 1s stale. A linked local video also tainted the capture canvas, so screenshots failed.
- Fix (user approved): resolve the player at press time and read its exact `currentTime`; bind after 300ms; load local video with `crossorigin`. Patches in `apply-video-record-patches.cjs`.
- Test: `check-video-record.cjs` marks at 7.36s while paused and while playing and asserts the stored time equals the player's, plus a stored PNG screenshot. Sidebar-embedded marking (second phase) is not yet covered.

## REG-103 — Original sidebar needs its parent, content identity and shared editor updates

- Mount full41.n instead of substituting a modal. Original95077 sidebar action spreads instance data after the content ID and overwrites it; match19395's working call contract by placing content ID last and passing cardInstanceId separately. Reference ordering uses updateTabConfig, which checks saved tabs then history tabs and merges config, matching the original background.
- Register actual75000 sidebar/view-reference editors for save/IME/close ACK. Track editors by editor object, not content ID, so multiple views do not replace each other's registration. Own content acceptance also updates the native flow reducer and other live editor states with the native editor-force-update tag, preserving the originating selection and ongoing IME. Native recent-typing prop suppression alone otherwise leaves the peer visibly stale.
- Further reproduction: an unchanged older editor was unconditionally re-read during Flush; the native73866 deferred onChange snapshot could also survive an external update and run during unmount. Track each live editor's observed document, accept only new edits, and cancel superseded native deferred snapshots on editor-force-update. Peer updates commit through Lexical's discrete boundary, not a sleep. The initial pass was insufficient; the regression includes composition followed by actual normal close and a closed-database content assertion.
- check-native-sidebar drives the native menu, real reference editor, SQLite ACK, whiteboard-to-sidebar updates, composition-blocked Flush, reference ordering, normal close and exact SQLite restart. Chromium composition simulation is not physical Chinese IME certification. Related native note-page/history/floating and real image-paste flows pass. Independent Windows note windows remain separate unfinished work.

## REG-102 — Native favorites require target-source reads, durable ordering and independent deletion

- Full64744.rf picker and79509/48206 tree call initTabSource and getTabReferencesObjectCards in addition to saved-tab CRUD. A silent null service caused allWhiteboards/noteCards exceptions despite successful link writes. Preserve original reply shapes and query actual own records.
- saved-tab and tab-group meta records are distinct from history tabs and tag Collections. Link creation stores its parent ordering in the same transaction; recursive removal removes links only. Normal close can emit an editor history snapshot: compare restart against the actual closed SQLite graph, while asserting content and favorites match the last acknowledged edits.
- check-native-bookmarks drives native add, duplicate prevention, tree navigation, Chinese editing, normal close, exact SQLite reopen and tree read. original-bookmarks unit tests nested ordering, reference DTOs, invalid parent without writes and deletion preserving contents/boards. Host uses a new localhost origin per launch; UI-only localStorage view preferences are not claimed persistent.

## REG-101 — Native tag management must persist its dependencies and reject whole invalid batches

- Port full64744.am; its addTag creates both collection and view DTOs. Reuse them and original tag service contracts at the own SQLite boundary, including System bootstrap names/order verified in original initTagState; own workspace IDs stay independent.
- Validate all assignment targets before staging. Otherwise a valid first target followed by a missing card could leave a partial pending update that autosaves after the service rejects. Flush drains an already-reported failed navigation promise without suppressing pending SQLite save failures, so validation errors do not permanently block window close.
- Actual check-native-tags creates a Chinese tag through the native menu, attaches/detaches/re-attaches, checks collection/view consistency, rejects a mixed valid/missing-card batch, flushes with graph unchanged, closes normally and reopens with exact graph. Related18 database/catalog/persistence/query cases pass. Full Collection properties/table and inline-tag extraction are not claimed.

## REG-098 — Original card menu closes when its Canvas ancestor scrolls on focus

- Reproduction: original10969 trace onOpenChange(false) enters the React-Aria ancestor-scroll handler while document remains focused; Canvas react-flow pane scrollLeft becomes280. It intermittently prevents even Copy Link clicks. Earlier presence-only Gemini tests missed it.
- Fix: own host makes the Canvas root an overflow:clip viewport rather than an HTML scroll container; native Canvas pan and native overlay dismissal logic remain intact. Portal controls are no-drag to avoid the36px Electron titlebar region. No forceclick or arbitrary stabilization delay.
- Test: actual check-card-toolbar-menu drives36 native swatches, exact color commit/restart, header/height/fold/pin, clipboard copy/paste, remove-instance and delete-card. Correct original onDeleteNode(objectId,instanceId) and updates payload; ACK precedes cache mutation.

## REG-099 — Image paste tests must exercise clipboard, real decode and immutable publication

- Earlier Gemini test manually called file services and constructed AST, used UUID files without hashes/overwrite protection, invented400x300 dimensions and directly advanced renderer revision after external DB commits.
- Fix: preserve original rG/Lexical handlers; own SHA-256 immutable store with actual dimensions, hash and hash.ext protocol validation, one SQLite coordinator for file metadata and cards. Restore full native converters/fileId after restart. Flush/close track pending native paste before final ACK. Optional native fields normalize to JSON at the boundary.
- Tests: check-real-image-paste uses OS clipboard/Ctrl+V, real CanvasKit SkImage cache and DOM image, file bytes/hash/dimensions, cross-location deduplication and restart. CAS unit covers corruption, no overwrite, URL boundaries and invalid decode. JS/React errors fail the flow. Failure cleanup restores clipboard and exits only the synthetic test.

## REG-100 — Original note-page and history restore need their real lifecycle

- Full58439 note-detail page needs its own route and editorReady registration; fake openNoteCardWindow→modal did not create a window. Native info/floating overlays also need their parent mounts. Reuse full original modules; unsupported independent window now reports unavailable instead of fake success.
- Restore snapshots and live editors through the single coordinator; synchronize opened Lexical states before beforeFlush so stale editor state cannot overwrite restored data. Native whiteboardLinks represents connections, not membership; wrong DTO caused sourceList.map crash in original backlinks UI.
- Tests: check-native-note-page drives new-tab editing/commit, return to board, original info, history restoration and floating editor/commit; original-history unit uses real SQLite/coordinator. Existing shell/library regression flows pass. Remaining unrelated menu dependencies are documented, not reported complete.

## REG-095 — Original card-library refresh, modal saves and shared placements must persist

- Source: full57152 page,64744.nC modal chain,31167.TS creation,84974 picker and94700.sE placement. Native refreshCardList only updates IDs already loaded; flexnote:cards-changed reloads the query.
- Fix: reuse full original UI; adapt its DTOs to InkBridge SQLite, read actual Lexical state, await composition/COMMIT before closing, remove only the host's uncancellable trailing throttle, and issue native reload after successful membership/create/delete/restore commits. Catalog keys include kind so card metadata and remark with the same ID cannot replace each other.
- Tests: check-library uses real Electron/SQLite for Chinese modal edit, standalone creation, search, grid/list, empty filter, soft trash/restore, add-to-board, original duplicate rejection/Toast, exact restart. Database/catalog/query/persistence18/18. Physical Windows IME, all rich content types, properties/history/backlinks and full filter GUI coverage are not claimed. Existing check-compact-shell now asserts missing-tag null from the new real read service, replacing the earlier intentional absence-of-service assertion; its layout/exclusion checks remain intact.

## REG-096 — Deleted-folder restoration must not hide the restored board

- Confirmed source bug:885255 removes folder and trashes its boards/references; original restore untrashes then dereferences missing folder without transaction, allowing orphan live references to hide the board.
- Fix: atomic folder/board/reference delete transaction; missing-folder references remain trashed on restoration, so the board reappears at root. Card contents/placements are preserved. Multiple-folder restore remains guarded.
- Tests: catalog transaction failure leaves the entire graph unchanged; check-board-dashboard drives original grouped creation, rename=1 breadcrumb rename, inline folder editing (Enter moves to description; blur commits), cancel/delete, root restoration and exact restart. Existing check-folders-trash passes its normal-folder restore and drag assertions. No claim that all dashboard drag operations are crash-atomic.

## REG-097 — Empty workspaces must not regenerate demonstration cards

- Reproduction: after all card placements are deleted, the host's !instances.size initializer would create a new demonstration card on every reopen.
- Fix: demonstration seeding only for a new revision=0 workspace with no contents or instances.
- Test: check-library deletes both cards using the original context menu/confirmation, requires zero placements with retained trashed contents, closes normally and compares the complete graph after reopen; no new content/revision appears.

## Playback restoration status — 2026-10-23

The user ended the temporary September 6 comparison and approved restoring the pre-comparison playback version `d1e3d2a`. The three player files are restored exactly to that commit; configured learning-repeat advancement, range enforcement, player preferences and REG-063/064/065 paths are active again. No database, viewing history, learned/favorite state, downloads, service-worker logic or unrelated workspace files are rolled back. The temporary baseline tests are preserved unchanged (apart from an archival comment) in `e2e/archive/playback-september6-baseline.ts`; they describe the retired experiment, not current behavior. All modern regression assertions remain active and unchanged. See `docs/PLAYBACK_BASELINE_2026-09-06.md` for the experiment and its closure. Neither this restoration nor the user's improvement after an iPhone update proves the native audio root cause or guarantees physical-device sound.

Only important bugs that have occurred in the real app belong here.

## REG-001 — Playback time jumps back while a video is playing

- Problem: A local video played normally, but its timeline periodically jumped backward to the saved resume position.
- Reproduction: Open a previously watched local video, start playback, keep it playing across the 15-second access-state refresh, and observe the displayed and native playback positions.
- Correct behavior: Playback time must remain monotonic while playing. Refreshing access limits must not reload the video or reapply the resume position.
- Root cause: The access polling effect depended on the freshly loaded `video` object and called the full video loader again. Each load replaced the object and reapplied `lastPositionSeconds`, creating a reload/reset loop.
- Regression test: `e2e/regressions/playback-position-stability.spec.ts`

## REG-002 — Local Mac/Tailscale media sometimes fails on the first connection

- Problem: A local video occasionally showed “目前連不到家裡的影片”, but repeatedly pressing “再試一次” eventually connected.
- Reproduction: Open an authorized local-media watch page while the first media requests fail transiently, without reloading the whole app.
- Correct behavior: The player automatically reloads the media source every four seconds for at most 60 seconds, stops immediately after a successful load, and only then leaves the manual retry option.
- Root cause: Native media errors were terminal in the UI; recovery required a full-page manual reload even when the Mac/Tailscale path became reachable moments later.
- Regression test: `e2e/regressions/media-auto-retry.spec.ts`

## REG-003 — Parent route repeatedly appends `/rules`

- Problem: Opening the management center could produce a URL such as `/parent/today/rules/rules/rules/...` and leave the page unusable.
- Reproduction: Enter a malformed legacy nested parent route and let the authenticated parent router apply its fallback.
- Correct behavior: The fallback uses one absolute destination. Since the Today/history page was explicitly restored, malformed parent routes now redirect exactly once to `/parent/today`.
- Root cause: A relative fallback navigation appended `rules` to the current nested URL each time the fallback rendered.
- Regression test: `test/parent-routing.ui.tsx`

## REG-004 — D1 Row Reads spike from playback polling

- Problem: The project consumed tens of millions of D1 Row Reads in one day even though it had only one child and a few hundred videos.
- Reproduction: Leave a watch page open, then inspect D1 Insights. The video/category/settings queries repeat far more often than their 15-second poll interval, every access-state call scans today's heartbeat history, the video-to-category lookup scans all mappings, and authenticated requests repeatedly write `child_devices.last_used_at`.
- Correct behavior: Loading a video happens once; access polling reads one indexed daily rollup row; a heartbeat updates that rollup idempotently while preserving learning/leisure overlap rules; video-first category lookup uses its covering index; device activity is written at most once per 15 minutes.
- Root cause: A React effect used a freshly replaced video object as a dependency and recursively reloaded the route. Independently, the server rebuilt the whole day's usage on every poll, lacked a reverse `category_videos` index, and touched the device row on every request.
- Regression tests: `e2e/regressions/playback-position-stability.spec.ts`, `test/d1-cost-regressions.spec.ts`, and the overlapping-rollup flow in `test/learning-leisure.spec.ts`

## REG-005 — Long recent-video titles make thumbnail cards wider

- Problem: Cards in the “最近看過” row had visibly different widths; longer titles produced much larger thumbnails.
- Reproduction: Load the child home page with recent videos whose labels range from a short title to “第13季【可愛巧虎島】飛吧！SUPER YA！”.
- Correct behavior: Every recent card remains 150px wide and long labels are truncated with an ellipsis.
- Root cause: The card used a 150px flex basis but retained the flex item default `min-width: auto`. Its no-wrap heading therefore became the min-content width and expanded the entire card.
- Regression test: `e2e/regressions/recent-card-width.spec.ts`

## REG-006 — Learned videos are not visually distinct and have no completion time

- Problem: After marking a video learned, it only moved to the end with a subtle color change, making it difficult to distinguish from videos that were still being learned; the child could not see when it was completed.
- Reproduction: Open a category, mark its first video learned, and compare it with the remaining cards.
- Correct behavior: Unlearned and learned videos appear in separate labeled groups. Learned cards have a strong completion treatment and show the actual `Asia/Taipei` completion date and time; cancelling learned restores the original ordering.
- Root cause: The category page rendered one grid and the child content DTO discarded the existing `video_learned_state.learned_at` value.
- Regression tests: `e2e/features/learning-leisure-flow.spec.ts` and `test/learning-leisure.spec.ts`

## REG-007 — Local-video placeholder shows the wrong course name

- Problem: Opening DeepEng before its R2 thumbnails were generated showed “泉靈的語文課” in the middle of every video card.
- Reproduction: Open the DeepEng category while its self-hosted videos use `/local-media-placeholder.svg`.
- Correct behavior: The placeholder displays the current category name, such as “DeepEng”; it must not contain a course name hard-coded for another category.
- Root cause: The shared static placeholder SVG contained the text “泉靈的語文課”.
- Regression test: `e2e/regressions/local-thumbnail-category-label.spec.ts`

## REG-008 — Player keyboard arrows do not follow the visible 10-second controls

- Problem: On a Mac browser, the player offered visible 10-second back/forward buttons but the keyboard left/right arrows could not perform the same action.
- Reproduction: Open a watch page, leave focus on the page, then press the left or right arrow key.
- Correct behavior: Left seeks backward 10 seconds and right seeks forward 10 seconds. Inputs, textareas, selects, and editable text retain their native arrow-key behavior.
- Root cause: The custom player only wired seeking to pointer button handlers and had no page-level keyboard handler.
- Regression test: `e2e/regressions/player-keyboard-seek.spec.ts`

## REG-009 — Per-category daily viewing limits disappeared

- Problem: The management center previously allowed a viewing cap for each category, but later playback only enforced the shared leisure allowance.
- Reproduction: Set a category to 10 minutes, use all 10 minutes, then start another video from that category.
- Correct behavior: Video mode is blocked when that category reaches its cap, while pure listening remains available. Access polling reads a compact per-day category rollup instead of rescanning heartbeat history.
- Root cause: The newer learning/leisure allowance flow stopped enforcing the existing `daily_limit_seconds` category setting.
- Regression tests: `test/phase3.spec.ts` and `test/d1-cost-regressions.spec.ts`

## REG-010 — Authorized device list disappeared from parent settings

- Problem: The parent Settings page no longer showed authorized family devices, so the parent could not see the current device, rename devices, revoke access, or authorize the current browser.
- Reproduction: Log in as a parent, open `/parent/settings`, and look below the timezone section.
- Correct behavior: Settings loads and displays all family devices with current-device status and last-used time. Active devices can be renamed or revoked, and an unauthorized current browser can be authorized.
- Root cause: A parent-page rewrite left the device API, repository methods, styles, and row component intact, but removed the `parentRepository.devices()` call and the device section from `SettingsPage`.
- Regression test: `e2e/regressions/parent-device-list.spec.ts`

## REG-011 — Portrait local videos are cropped on desktop

- Problem: A portrait self-hosted video looked correct on iPad, but desktop playback expanded beyond the viewport and the top and bottom were missing.
- Reproduction: Open a portrait local-media watch page at a 1194×834 desktop viewport and start playback.
- Correct behavior: Both the local-video poster and the video element preserve the full frame with letterboxing when their aspect ratio differs from the player stage.
- Root cause: The native video used `object-fit: contain`, but its replaced-element intrinsic ratio still expanded the CSS Grid row (a real 720×960 video produced a 1920×2560 element). The fixed-height page then clipped that oversized row. The poster also inherited the shared YouTube `object-fit: cover` rule. Local video and poster now stay absolutely constrained to the player stage, with `contain` preserving the full frame.
- Regression test: `e2e/regressions/portrait-local-video-fit.spec.ts`

## REG-012 — Pure listening stops when an iPad screen locks

- Problem: A self-hosted leisure video played in pure-listening mode, but locking the iPad screen paused it.
- Reproduction: Open a self-hosted MP4 in pure-listening mode, start playback, and lock the iPad screen.
- Correct behavior: Pure-listening mode uses the browser's audio playback path so iPadOS can keep playing while the screen is locked. A leisure playlist advances in category order, loops from the final item to the first, remains in listening mode after every transition, and creates a distinct listening Session for each item even after viewing time is exhausted.
- Root cause: Pure listening only covered the visible `<video>` with CSS. The underlying media element was still a video, which Safari may suspend when it becomes invisible or the screen locks. Playlist navigation also passed `autoplay=1` while the native player forcibly reset its autoplay property to false. Finally, playback mode lived only in a route query and WatchPage retained the previous video's capability when React reused the route component, so advancing could lose listening intent or write through the previous Session.
- Regression test: `e2e/regressions/listen-background-audio.spec.ts`

## REG-013 — Phone portrait player controls overlap and are clipped

- Problem: On a phone in portrait orientation, the speed selector overlapped the play button, the right-side controls were clipped, and the back button wrapped awkwardly.
- Reproduction: Open a pure-listening watch page at a 390×844 viewport after the speed and next-item controls were added.
- Correct behavior: The scrubber, playback buttons, back/speed group, and volume slider all remain completely inside the viewport without overlapping.
- Root cause: The mobile grid tried to fit two wide utility groups in one row. A later desktop `.player-left-group` rule also overrode the earlier mobile row assignment due to cascade order, placing it back on top of the playback buttons.
- Regression test: `e2e/regressions/mobile-player-controls-fit.spec.ts`

## REG-014 — YouTube pure listening pauses after advancing to the next episode

- Problem: Qiaohu advances to the next episode in pure-listening mode, but the next episode remains paused.
- Reproduction: Start a Qiaohu YouTube episode in pure-listening mode, let it end, and wait for the playlist to advance automatically.
- Correct behavior: The next episode stays in pure-listening mode and starts playing automatically, including when the leisure viewing allowance is exhausted. Each episode still creates its own listening Session.
- Root cause: Every route-level `videoId` change destroyed the YouTube iframe and created a new one. Mobile Safari treated the replacement iframe as a new autoplay request and blocked it. The player now remains mounted and switches episodes through `loadVideoById()` so the active media session is preserved.
- Regression test: `e2e/regressions/youtube-listen-continuation.spec.ts`

## REG-015 — Self-hosted audio pauses after advancing to the next episode

- Problem: A leisure series backed by self-hosted audio, notably 神奇圖書館, advances to the next item in pure-listening mode but leaves it paused.
- Reproduction: Start a 神奇圖書館 item, let it finish in pure-listening mode, and wait for the next item.
- Correct behavior: The same native audio element changes source and continues playing automatically. Self-hosted MP4 pure listening follows the same path, and leaving the watch page still releases the media resource.
- Root cause: The native player's source-change effect ran its cleanup on every `src` update. That cleanup paused the element, removed its source, and called `load()`, breaking the user-started iOS media session before the next item could autoplay.
- Regression test: `e2e/regressions/listen-background-audio.spec.ts`

## REG-016 — iPhone stops self-hosted video sound when the screen locks

- Problem: Wow English keeps playing after an iPhone screen lock in pure-listening mode, but stops when it was started in viewing mode.
- Reproduction: Start a self-hosted Wow English MP4 in viewing mode on an iPhone, then lock the screen.
- Correct behavior: While the screen is visible, video and sound play normally. On iPhone/iPad the sound is driven by a synchronized audio master, so locking the screen may stop visual rendering but does not stop the lesson audio; unlocking resynchronizes the picture. Desktop playback remains on the normal single-video path.
- Root cause: iOS intentionally suspends background `<video>` playback. Pure listening already worked because it used `<audio>`, but viewing mode still used the video element as its only media session.
- Regression test: `e2e/regressions/ios-video-background-audio.spec.ts`

## REG-017 — iPad cannot resume by tapping the paused player

- Problem: After pausing on iPad, repeatedly tapping the video area did not resume playback.
- Reproduction: Play beyond two seconds, tap the player to pause, then tap one of the visible reminder questions instead of the small continue button.
- Correct behavior: The reminder remains visible while paused, but tapping anywhere on it resumes playback; the explicit continue button still performs exactly one play action.
- Root cause: The full-screen pause reminder was above the shared player tap target and intercepted every pointer event, while only its dedicated continue button called `togglePlay`.
- Regression test: `e2e/regressions/ipad-pause-overlay-resume.spec.ts`

## REG-018 — Playback mode and saved position leak into unrelated entry points

- Problem: Recent cards did not remember whether the session was viewing or pure listening; Home and category mode selectors drifted apart; selecting a regular video or auto-advancing could resume near the end and immediately skip again.
- Reproduction: Listen to a video, leave it near the end, switch a series mode inside its category, return Home, then enter through Recent, a normal video card, and automatic next.
- Correct behavior: Recent and explicit continue links preserve both the saved mode and position. Home/category selectors share one preference per learning/leisure series. Every other entry point, including normal cards, direct URLs and automatic next, starts at `0:00`; automatic next still preserves the current mode.
- Root cause: `view_sessions.playback_mode` was stored but omitted from resume/recent DTOs. Series preferences were only written by Home into `sessionStorage`, and WatchPage implicitly used the latest saved position whenever no `t` parameter was present.
- Regression tests: `test/phase2.spec.ts`, `e2e/features/learning-leisure-flow.spec.ts`, `e2e/regressions/recent-card-width.spec.ts`, `e2e/regressions/playback-position-stability.spec.ts`, and `e2e/regressions/youtube-listen-continuation.spec.ts`

## REG-019 — YouTube pure listening advances in the background with no audio

- Problem: After an iPad user resumes a Qiaohu episode from the lock screen, the current episode finishes, but the next episode appears to advance without sound; pausing from the lock screen can show the new item at 0:00.
- Reproduction: Start Qiaohu in pure-listening mode, lock the iPad, resume from the lock-screen media control, and let the episode advance.
- Correct behavior: The next YouTube episode is already queued in the same player before the initial user play gesture. Advancing must not issue a new `loadVideoById()` autoplay request, and the route, title, listening mode, and listening Session follow the video that YouTube advances to.
- Root cause: Keeping one iframe fixed REG-014, but the app still called `loadVideoById()` only after each episode ended. iPadOS treated that background call as a fresh scripted autoplay: production diagnostics showed the previous episode ending normally at 538 seconds, followed by the next episode stuck in `BUFFERING` at 0 seconds with `AUTOPLAY_NOT_STARTED`. A second race let the new route's `autoplay=1` parameter briefly reload the previous video before its content record finished loading.
- Regression test: `e2e/regressions/youtube-listen-continuation.spec.ts`

## REG-020 — Learning audio reports playback but does not restart after screen lock

- Problem: DeepEng pure listening continues while an iPad is locked, but after the lesson repeats the progress display appears active with no sound; unlocking shows either 0:00 or the final second.
- Reproduction: Start a self-hosted learning video in pure-listening mode, lock the iPad, wake the still-locked screen near the end, and let the same lesson repeat. The timing is intermittent and may also occur without waking the display.
- Correct behavior: The same native audio media session loops from the beginning and its real current time continues advancing with sound while the screen remains locked. Per the later parent-configurable learning rule, it uses native loop for the configured number of plays, then advances within the currently selectable lessons; after the last selectable lesson it returns to the first.
- Root cause: The React `ended` handler synchronously called `seekTo(0)` and `play()`. Production diagnostics showed iPadOS emitting a new `playing` event within 0.1–0.2 seconds while the underlying timeline remained fixed at either 0 or 902 seconds. Learning audio now uses the media element's native `loop` behavior, so iPadOS performs the transition inside the already-authorized media session.
- Regression test: `e2e/regressions/listen-background-audio.spec.ts` (native loop stability and configured repeat-count wraparound)

## REG-021 — A play request made before local media is ready becomes a false connection error

- Problem: DeepEng viewing mode can briefly show the connection-error and retry screen even though the Mac, Tailscale and media request are healthy.
- Reproduction: Open a self-hosted video, press Play while metadata is still loading, and press Play again before the player becomes ready.
- Correct behavior: The first user gesture remains the pending play request; becoming ready must not pause it, duplicate taps must not create duplicate play promises, and an app-initiated `AbortError` must not start the 60-second network retry flow.
- Root cause: The ready handler always paused non-autoplay media, cancelling the pending user `play()` promise. Its expected `AbortError` was then handled as a Mac/Tailscale connection failure.
- Regression test: `e2e/regressions/media-auto-retry.spec.ts`

## REG-022 — Directly opening the downloaded-media page returns Worker 404

- Problem: Navigating from the home page to `/downloads` works, but typing or reloading that URL returns a JSON `Not Found` response in production.
- Reproduction: Deploy the Worker and directly request `/downloads` instead of reaching it through React Router.
- Correct behavior: Every non-API GET/HEAD route is resolved by Cloudflare's SPA asset binding and returns the app shell; `/api/*` routing remains handled by the Worker.
- Root cause: The Worker handled every request first and rejected non-API paths before Cloudflare's SPA fallback could serve `index.html`.
- Regression tests: `test/index.spec.ts` and `e2e/features/download-series.spec.ts`

## REG-023 — Downloaded video stays forever on “preparing player” when the network is unusable

- Problem: A downloaded DeepEng lesson remains on「正在準備播放器」when the phone has a network interface but cannot reach the Worker.
- Reproduction: Download a series, keep `navigator.onLine=true`, make content/device API requests remain pending without resolving or rejecting, and open the downloaded lesson.
- Correct behavior: Links from「已下載」read device, video and category snapshots immediately without requesting the network. Other entry points wait at most 1.2 seconds per cached request before using the snapshot; the player mounts with a local Blob URL.
- Root cause: Offline fallback ran only when `navigator.onLine=false` or `fetch()` rejected. iOS can keep `navigator.onLine=true` while an unreachable request remains pending indefinitely.
- Regression test: `e2e/features/download-series.spec.ts`

## REG-024 — Downloaded DeepEng reports playing but remains at 0:00 on iPhone

- Problem: After downloading DeepEng, opening it in viewing mode on an online iPhone changes the player to a playing state, but the picture and timeline remain at `0:00`.
- Reproduction: Download the DeepEng series, open a downloaded lesson in viewing mode on iPhone, and press Play.
- Correct behavior: Downloaded viewing uses the local file without contacting the Mac, one native video timeline advances, and a stalled timeline never consumes allowance or creates learning credit.
- Root cause: The iOS viewing path opened the same large OPFS-backed `blob:` URL in both an audio master and a visual video. WebKit could resolve `play()` and emit `playing` while the audio master's timeline stayed at zero. Heartbeats then incorrectly converted elapsed wall-clock time into played time without confirming media progress.
- Regression test: `e2e/regressions/downloaded-video-playback.spec.ts`

## REG-025 — Downloaded series loses its thumbnails offline

- Problem: DeepEng media plays after the phone goes offline, but every video thumbnail disappears.
- Reproduction: Download a self-hosted series while online, turn off all networking, and reopen the category.
- Correct behavior: The download operation saves each non-placeholder thumbnail, the offline category displays it through the Service Worker, retrying fills missing thumbnails without re-downloading completed videos, and deleting the series removes unused cached thumbnails.
- Root cause: Phase 1 of offline downloads stored MP4/MP3 files and metadata only. Thumbnail URLs still pointed to R2, while the Service Worker deliberately ignored all cross-origin image requests.
- Regression test: `e2e/features/download-series.spec.ts`

## REG-026 — Installed Web App waits too long before opening offline

- Problem: After networking is disabled, reopening the installed iPhone Web App shows a blank/loading state for a noticeable time before the downloaded UI appears.
- Reproduction: Open the installed Web App once online so its shell is cached, disable all networking, fully close it, then launch it again from the Home Screen.
- Correct behavior: A controlled launch returns the cached app shell immediately; downloaded data then renders from local snapshots without waiting for a failed navigation request.
- Root cause: The Service Worker used network-first navigation. iOS can take a long time to reject an unreachable `fetch()`, even though a valid app shell is already cached.
- Regression test: `test/offline-shell.spec.ts`

## REG-027 — Lock-screen pause then play advances silently in pure listening

- Problem: Pure listening works while an iPhone is locked, but pausing and resuming from the still-locked screen can advance the timeline with no sound.
- Reproduction: Start a self-hosted item in pure-listening mode, lock the phone, press Pause in the lock-screen media controls, then press Play without unlocking.
- Correct behavior: The lock-screen controls explicitly pause and resume the app's audio element at the previous position. While hidden, resume preserves the loaded source and buffer (REG-063); the existing source-rebind repair is restricted to the foreground.
- Root cause: The app relied on WebKit's default Media Session action. A WebKit failure mode allows `HTMLMediaElement.play()` to resolve and time to advance while the PWA's audio output remains silent after a system-level pause.
- Regression test: `e2e/regressions/listen-background-audio.spec.ts`

## REG-028 — Learning-series pure listening is recorded but absent from accumulated time

- Problem: WowEnglish can be played for hours in pure-listening mode and the Sessions/Heartbeats exist in D1, but the learning total and the category card appear not to increase.
- Reproduction: Start a learning-series item in pure-listening mode, play for at least one heartbeat, then inspect the child access state, the category card, and the parent daily summary.
- Correct behavior: Pure listening accumulates in the pure-listening total and the category's displayed activity time. When the category is a learning series, the same time also counts as learning time. It never consumes leisure/category viewing limits and never earns leisure bonus time.
- Root cause: The usage classifier treated `listen` as mutually exclusive from `learning`, and category rollups deliberately queried and updated only video-mode Sessions.
- Regression test: `test/learning-leisure.spec.ts`

## REG-029 — Opening video management loads every video before a category is chosen

- Problem: Entering the parent video-management page immediately loads nearly two thousand video records, thumbnails, and every category mapping even though the parent only intends to edit one series.
- Reproduction: Open `/parent/videos` and inspect network/D1 activity before selecting any category.
- Correct behavior: The initial page requests only categories and their counts. It requests videos only after a category is selected, loads thumbnails lazily, and fetches category mappings only for the returned videos. A thumbnail visibly shows whether its playback range is unchanged or configured.
- Root cause: The page used `category=all` as its initial state, while the Worker unconditionally queried the complete `videos` and `category_videos` tables.
- Regression test: `e2e/features/parent-video-category-loading.spec.ts`

## REG-030 — Large categories fail to open in parent video management

- Problem: A small category such as 泉靈語文 loads normally, while a large category such as 可愛巧虎島 shows「伺服器暫時發生問題」instead of thumbnails.
- Reproduction: Create or open a category containing more than D1's allowed number of SQL bind variables, then select it in `/parent/videos`.
- Correct behavior: Categories of any current project size load successfully without constructing one SQL placeholder per video.
- Root cause: The optimized mapping query generated `WHERE video_id IN (?, …)` with every returned video ID. At 112 videos the real D1 runtime reproducibly raised `D1_ERROR: too many SQL variables`; 巧虎 contains about 284 videos.
- Regression test: `test/learning-leisure.spec.ts` (`loads a large parent category without exceeding D1 bind limits`)

## REG-031 — Global YouTube health check is misleading inside one category

- Problem: While viewing a small category, the video-management page reports hundreds of abnormal videos because its bulk health check silently scans every active YouTube video in the app.
- Reproduction: Open `/parent/videos`, select 泉靈語文, then press the global health-check action and compare the checked count with the selected category count.
- Correct behavior: Video management does not expose the misleading global bulk action. A parent can still refresh Metadata for an individual YouTube video from that video's controls.
- Root cause: The category-scoped management UI retained a legacy account-wide health-check button, and temporary YouTube API failures were also counted as abnormal videos.
- Regression test: `e2e/features/parent-video-category-loading.spec.ts`

## REG-032 — Fifth learning lesson links into the locked sixth lesson

- Problem: Pressing「下一集」from the fifth currently selectable learning video opens the locked sixth video, then shows「請先從前五部學習影片中選擇」with a retry button that can never succeed.
- Reproduction: Open the fifth unlearned item in a learning category that has at least six unlearned videos, then press「下一集」.
- Correct behavior: A locked adjacent lesson is not offered as the next item and is excluded from the playback queue. Opening a locked URL directly shows a clear locked explanation with navigation away, not a retry loop. Once learning progress makes the sixth lesson selectable, the fifth lesson may offer it normally.
- Root cause: `WatchPage` and the session playback queue used raw category order without checking each video's server-provided `isSelectable` flag; the generic load-error component also treated an authorization rule as a transient network failure.
- Regression test: `e2e/regressions/learning-next-track-lock.spec.ts`

## REG-033 — A lesson shown in today's first five is blocked when it also belongs to another category

- Problem: WowEnglish lessons 005 and 006 appear in「今天的學習開始囉」but opening either lesson shows「這一步還沒開放」.
- Reproduction: Put an unlearned video inside the first five available items of its course, and also add the same video later than fifth place in another learning category such as「我最喜歡」; open it from the course.
- Correct behavior: A video is playable when it is currently within the first five unlearned items of at least one of its active learning categories. It is locked only when none of its learning categories currently exposes it.
- Root cause: The detail API treated every category membership as a veto, so a later rank in「我最喜歡」overrode the valid first-five rank in WowEnglish. The category list and video-detail endpoint therefore disagreed.
- Regression test: `test/learning-leisure.spec.ts` (`opens a video that is in the first five of one learning category even when another category ranks it later`)

## REG-034 — Favorites incorrectly inherits the five-lesson learning lock

- Problem:「我最喜歡」is intended as an unrestricted shortcut, but items after its first five are shown as locked and can also cause an otherwise available course lesson to be rejected.
- Reproduction: Add more than five unlearned videos to「我最喜歡」and open an item after the fifth position.
- Correct behavior: Every active item in「我最喜歡」is selectable. Original learning-course categories still expose only their first five unlearned lessons.
- Root cause: The shared learning-category selection code applied the course progression limit to every category whose `series_type` was `learning`, without recognizing the system favorites category as an unlimited collection.
- Regression test: `test/learning-leisure.spec.ts` (`does not apply the first-five lock to the favorites learning category`)

## REG-035 — Per-video favorites hearts disappear from category pages

- Problem: The heart at the upper-right of every learning-video card disappears, so a child cannot add a video to or remove it from「我最喜歡」.
- Reproduction: Open a learning category such as WowEnglish and inspect a video card; no favorite control is available. Open「我最喜歡」and there is likewise no way to remove an item.
- Correct behavior: Every learning-video card has an empty or filled heart reflecting its D1 membership. Tapping it adds or removes that video, persists across devices, and immediately refreshes the current list.
- Root cause: The current Git version retained the `learning-favorites` category and its D1 memberships but had neither a committed child favorite endpoint nor the per-card heart UI. A page-level shortcut was briefly added after misinterpreting the report, then removed when the intended behavior was clarified.
- Regression tests: `test/learning-leisure.spec.ts` (`adds and removes a learning video from favorites through the child API`) and `e2e/regressions/favorites-shortcut.spec.ts`

## REG-036 — Favorites is incorrectly presented as course progress

- Problem:「我最喜歡」splits saved videos into「今天的學習開始囉」and「已學會」and shows learned controls, even though favorites is a collection rather than a course.
- Reproduction: Favorite a video already marked learned, then open the favorites category.
- Correct behavior: Favorites shows one collection ordered by favorite order, with no learned grouping, learned badge, learned timestamp, or learned toggle. Removing a favorite does not alter that video's learned state in its original course.
- Root cause: The generic learning-category page and SQL ordering were reused for the special favorites category without separating collection behavior from course-progression behavior.
- Regression tests: `e2e/regressions/favorites-shortcut.spec.ts` and `test/learning-leisure.spec.ts` (`adds and removes a learning video from favorites through the child API`)

## REG-037 — Player volume and speed reset after returning to a series

- Problem: A child changes the player volume or speed, presses「回去」and opens another episode, but the controls return to 100% and 1.0x.
- Reproduction: Open the first video in a series, choose 35% volume and 0.8x speed, return to the series, then open its second video.
- Correct behavior: Every device remembers one volume and speed pair for each series. Episodes in the same series reuse it after navigation or reopening, while another series keeps its own independent settings.
- Root cause: `WatchPage` stored both controls only in component state, which was destroyed whenever the route left the player.
- Regression test: `e2e/regressions/player-series-preferences.spec.ts`

## REG-038 — Multi-child dashboard totals disagree with quota enforcement

- Problem: The parent dashboard can show a child has used 0 minutes and still has leisure time remaining even though the same page's detailed summary shows about one hour of leisure viewing; playback is already blocked by the quota rule.
- Reproduction: Preserve existing Sessions and Heartbeats, enable the two-child migration, then view 阿云's daily dashboard when the new `child_daily_usage` rollup is absent or stale. Also compare category limits and simultaneous playback for 阿云 and 阿涵.
- Correct behavior: Each child independently accumulates quota, category viewing time, learned state, favorites, and history across all authorized devices. Overlapping devices for one child count once; two different children watching simultaneously each count. Dashboard summaries and playback enforcement show the same per-child total.
- Root cause: The multi-child migration did not rebuild existing per-child daily rollups, category rollups remained account-wide, and new heartbeats reused an account-wide overlap delta when updating the current child's row. The all-children dashboard also deduplicated simultaneous playback across different children.
- Regression test: `test/multi-child.spec.ts` (`MC 07`, `MC 08`, and `MC 09`)

## REG-039 — Learned markers disappear after enabling multiple children

- Problem: Videos marked learned shortly before the multi-child release, including 43 lessons in `斑馬英語 S1 (第01-12周)`, no longer appear learned after the release.
- Reproduction: Apply the multi-child schema migration while the old Worker is still live, mark more videos learned through that Worker, then deploy the multi-child Worker and open the same category as 阿云.
- Correct behavior: Every completion created before the multi-child Worker deployment remains assigned to 阿云 with its original completion timestamp. 阿涵 remains independent, and a repair must not overwrite newer per-child state.
- Root cause: Migration `0015` copied `video_learned_state` to `child_video_learned` once on 2026-09-27, but the old Worker continued writing only to the legacy table until the multi-child Worker was deployed on 2026-10-06. The new Worker correctly reads the per-child table, leaving records created in that deployment window invisible.
- Regression test: `test/multi-child.spec.ts` (`MC 10`)

## REG-040 — Long picturebook guides expand beyond the iPad instead of scrolling

- Problem: Opening a rich mother reading guide produces a content area taller than the viewport, so setting its scroll position has no effect and returning restores the top.
- Reproduction: Open picturebook 001 page 4, open「媽媽陪讀指南」, scroll, return to the picturebook, then reopen the guide.
- Correct behavior: The guide content scrolls inside the available viewport; navigation remains visible and each page restores its independent position. Guide previews never change picturebook progress.
- Root cause: Vertical auto margins on the nested guide grid let it grow with its content instead of occupying the bounded reader grid row. Explicit row height and bounded overflow restore the internal scroll container.
- Regression test: `picturebooks/test/guide.spec.ts` (`guide scroll position survives closing and page navigation`) in Chromium and WebKit, iPad landscape and portrait.

## REG-041 — Picturebook slow speech is too close to normal to help with listening

- Problem: The user reports no perceptible difference between normal and slow reading.
- Reproduction: Listen to the same guide sentence with normal rate 1.0 and the original slow setting 0.8.
- Correct behavior: Slow uses rate 0.6 to request a stronger difference; selecting speed cancels playback, and tapping the same sentence again speaks with the selected rate. Previously saved slow selections migrate to 0.6 without losing favorites or scroll positions. Actual acoustic timing still depends on the device voice.
- Root cause: The original 0.8 setting offered only a modest separation from 1.0. Automated tests verified the API value, not perceptual audibility on the user's device.
- Intended behavior update: In response to the user's 2026-10-11 report, slow-rate expectations change from 0.8 to 0.6; normal remains 1.0 and selecting a speed never starts speech automatically.
- Regression test: `picturebooks/test/guide.spec.ts` (`legacy preference migrates to a clearly slower rate and the same sentence can be compared`), plus existing speech switching, persistence and error/stop flows in Chromium/WebKit iPad layouts.

## REG-042 — Image-only picturebooks show a guide button despite having no guide

- Reproduction: Load a catalog book explicitly marked `guide: false`, open it, turn a page and reload.
- Correct behavior: Image-only books hide the guide button and preserve ordinary reading/progress; switching to an existing guided book restores the button.
- Root cause: The reader previously assumed every book offered a guide, so image-only books exposed a button that would load missing content.
- Intended behavior update: The user requested new books without guides on 2026-10-12 and confirmed uploading new source images on 2026-10-14. Guide coverage tests now apply to guide-enabled books; the original 18 books/244 guided pages remain required. New books 19–28 are explicitly image-only, not silently missing guides.
- Regression test: `picturebooks/test/reading.spec.ts` (`image-only books hide the guide, turn pages and resume while existing guides remain available`), with all-book matching in `guide.spec.ts` and explicit release coverage in `guide-content.test.mjs`.
- Release coverage update (2026-10-23): User requested uploading the next source batch, books 29–90 (62 books/724 pages), with the existing image-only preference. Catalog coverage now requires 90 books/1,093 pages, retaining the original 19–28 batch's 125 pages and all 18 guided books/244 pages. The all-book browser test allows 120 seconds for checking 90 books, including image decoding over the production network.

## REG-043 — Novel reading position shifts when changing text size

- Scope: Independent private Sites reader, maintained source backup in `storybooks/super-ya-novel/`.
- Reproduction: Read the guide quotation around first-chapter blocks 37–38, leave only a sliver of the preceding paragraph below the toolbar, then choose「特大」or toggle phonetics.
- Correct behavior: The readable paragraph keeps its screen position. Reopening resumes a text-block anchor, including after viewport changes; old five-chapter pixel positions remain a migration fallback.
- Root cause: Choosing the first paragraph with any remaining pixels below the toolbar anchors the mostly hidden preceding paragraph; its new line wrapping pushes the paragraph actually being read down the page.
- Fix: Ignore that trailing sliver and preserve the chosen block's offset relative to the compact toolbar. Store block anchors with chapter, map progress and preferences.
- Intended behavior update: On 2026-10-15 the user explicitly approved removing supplementary chapter-end conversations. Original five-chapter prose and embedded questions remain exact; old choice/reply expectations are replaced with quotation, screenshots and spoiler-aware story-map checks.
- Regression test: `storybooks/super-ya-novel/tests/reader-flow.js` — changing font keeps the current paragraph anchored; annotation toggle preserves the reading anchor; reopening resumes the exact saved text anchor; existing five-chapter pixel position remains a migration fallback. Run with the independent reader's local server on port 4178.
- 2026-10-16 intended entry-point update: The user explicitly requested retaining both stories with links. The root URL now opens a two-book shelf; this historical reader flow opens `?book=super-ya` and retains all 103 expectations. `tests/library-flow.js` additionally verifies separate per-book positions/preferences, exact Kiki source rendering, cross-book links and storage-blocked reading.
- 2026-10-16 settings UI update: The user requested one fixed button containing all settings. Font size and phonetics now share the bottom-right disclosure. Historical flows open that disclosure before adjusting phonetics; every original reading-position and persistence expectation remains. `tests/settings-flow.js` additionally covers fixed positioning, both settings inside the panel, keyboard/focus dismissal and viewport bounds.

## REG-044 — Reading progress disappears when reloading during upload

- Scope: `storybooks/super-ya-novel/public/cloud.js`, independent Cloudflare reader.
- Reproduction: Change font size, hold the save request before acknowledgement, reload, then reconnect.
- Correct behavior: Pending progress stays durable until the server acknowledges it. Reload overlays pending changes on the cloud snapshot; reconnect eventually saves them.
- Root cause: Clearing the local queue when starting a request discarded its only durable copy before the server confirmed the write.
- Fix: Persist in-flight patches together with newer pending changes until acknowledgement.
- Regression test: `storybooks/super-ya-novel/tests/cloud-recovery-flow.js` (4 checks, local Worker/D1 only).
- Intended behavior update: On 2026-10-16 the user requested one child's shared cloud progress and parental review, with separate comprehension and complete whispers modes. Existing source text, reading anchors and independent per-book settings remain covered by REG-043 flows.

## REG-045 — Settings disappear on episode entry and phonetics reset across modes

- Reproduction: Open `?book=kiki` before starting; the old fixed settings control is absent. Turn phonetics off in whispers, then navigate to comprehension or another episode; its separate saved/default preference turns phonetics back on.
- Correct behavior: Episode entry and both reading modes expose the same left tools drawer. Font, phonetics, vocabulary hints and voice rate are one shared cloud preference; reading location and question history remain separate.
- Root cause: The settings markup was mounted only inside the whisper reader, and each book/mode independently owned display preferences.
- Fix: Reuse the drawer markup and a dedicated `reading:settings` document with a durable pending queue. Seed the first shared value from the current mode's existing cloud/local preferences. Both modes show direct switches that preserve the matching chapter/scene.
- Intended behavior update: On 2026-10-16 the user explicitly requested a left drawer containing progress/settings/navigation, keeping phonetics off while changing pages, using the whispers reading layout for comprehension, and direct switching between modes. Library flow expectations now share display preferences while preserving every original per-book position/content assertion. Modal drawer flows dismiss the drawer before using background navigation.
- Tests: `tests/settings-entry-flow.js`, `tests/drawer-flow.js`, `tests/shared-settings-flow.js`, `tests/mode-switch-flow.js` under `storybooks/super-ya-novel/`; existing settings/reader/library/learning flows remain in use.

## REG-046 — Root bookshelf lacks tools and duplicate toolbars distract from reading

- Reproduction: Open the actual entry URL `/` instead of an episode URL; no settings control is present. Episode-only coverage missed the root route.
- Correct behavior: Root shelf, episode entry and both reading modes share the tools drawer and global preferences. Root actions update only shared settings; existing per-book progress is preserved.
- Root cause: `shelf()` did not mount the shared drawer, and the settings handler assumed a selected book.
- Fix: Reuse a single controls renderer on the shelf and episode pages; guard shelf saves so they cannot create an undefined book key or write chapter progress.
- Intended behavior update: The user requested top placement and less interference with reading on 2026-10-16. Entries use a labeled top button; reading uses a 48px menu in the existing navigation row, without an extra toolbar or large mode cards. Header and drawer links preserve corresponding mode switches.
- Tests: `storybooks/super-ya-novel/tests/shelf-settings-flow.js` (root route, 30 checks, touch viewport simulation at 820x1180, 1180x820 and 390x844); `tests/mode-switch-flow.js` checks quiet reading layout and mode navigation. Existing settings/reader/library flows preserve their behavior checks.

## REG-047 — Scroll capture stops on changing thumbnails despite valid scrolling content

- Scope: `picpick-replacement/Stitching.cs`, `ScrollCapture.cs`, `Native.cs`.
- Reproduction: Capture scrolling video suggestions; a thumbnail changes between frames and the old RGB-wide score rejects a real 100px displacement.
- Correct behavior: Match unchanged content with an exact strip, then the recovered PicPick brightness comparison; append the measured displacement, retain accepted pixels on Esc and confirm the bottom across repeated unchanged frames.
- Evidence: Local 539×720 failure replay selects 100px at 0.9158805912 using the recovered formula. Standard scroll input and wheel fallback are retained; each displacement is revalidated and low-confidence results stop with recovery data.
- Tests: `picpick-replacement/tests/Program.cs` (changing-thumbnail replay through the complete scroll coordinator, Esc/bottom and unrelated-frame rejection); `research/test_scroll_model.py`. The optional `--replay <local-recovery-directory>` check uses local user images without committing them.
- Desktop target regression: Resolve the selected window before closing the overlay, since modal close can reactivate a different application. The hollow green frame is outside the capture rectangle. User confirmed long capture OK on 2026-10-16; broad cross-application equivalence remains unproven.

## REG-048 — Drawing tools only add objects and paste opens an unwanted document

- Scope: `picpick-replacement/ImageCanvas.cs`, `Annotations.cs`, `WorkbenchForm.cs`.
- Reproduction: Place a stamp or rectangle, then try to drag it without choosing Select; the old handler adds another object. Ctrl+V always opens a new tab.
- Correct behavior: Existing objects and handles take priority over creating another object. New objects are immediately selected, number stamps are centered and increment only when placed, and blank space remains available for the next stamp. Paste creates a selected image object in the current document, with independent movement and proportional corner resize.
- Fix: Separate persistent objects from the bitmap background, retain per-document history, use geometric hit tests and eight handles (two endpoints for lines/arrows), and distinguish paste-in-document from explicit paste-to-new-tab.
- Tests: `picpick-replacement/tests/CanvasUserFlows.cs` runs number placement → direct drag → next number → rectangle drag → image paste → image move/resize → arrow endpoint → select all → save/close. `tests/Program.cs` covers object persistence, per-tab isolation and saving failures. Desktop Ctrl+A/C/V/S and drag/resize checks are recorded in `tests/UI-VERIFICATION.md`.
- Intended behavior updates, 2026-10-16: User explicitly changed autosave from every edit to capture-only during editing, then added automatic final save on closing and a fresh workspace at startup. Historical edit/undo tests now require no disk writes until explicit save; close tests require final pixels to be saved and `Open=false`. This is a requested change, not a weakened expectation for broken behavior.

## REG-049 — Minimizing to the notification area loses the capture shortcut

- Scope: `picpick-replacement/WorkbenchForm.cs`.
- Reproduction: Hide the editor while changing ShowInTaskbar, then use the registered capture shortcut; no selection overlay appears.
- Root cause: Changing ShowInTaskbar recreates HWND and discards the hotkey registered to the old handle.
- Fix: Hide the existing window without changing ShowInTaskbar; restore that window from NotifyIcon or the single-instance open channel. Share one custom icon between the executable, window and notification area.
- Regression flow: `picpick-replacement/tests/UI-VERIFICATION.md`: minimize → Ctrl+Alt+2 from another app → top mode strip → switch region/scroll. The selection dialog remains discoverable by accessibility tools. Windows login startup uses a quoted executable plus `--tray`, with its command checked by `tests/Program.cs`.

## REG-050 — Pasting a large image into a small canvas silently loses resolution

- Scope: `picpick-replacement/ImageCanvas.cs`, `WorkbenchForm.cs`, `NewCanvasForm.cs`, `CanvasSizeForm.cs`.
- Reproduction: Paste an 800×600 image into a 200×150 document. The previous insertion calculation shrank the floating object to 160×120, even though its encoded source retained 800×600 pixels.
- Correct behavior: Paste preserves original pixel dimensions, leaves the existing output canvas unchanged, and allows the floating image to move outside its bounds. Merge keeps only pixels within that canvas; undo restores the complete movable object. Canvas resize adds/crops space without resampling; image scaling remains a separate command.
- Intended behavior clarification, 2026-10-16: The user explicitly rejected automatic canvas enlargement. New blank documents may instead use clipboard dimensions, or clipboard content may directly create a matching-size document. These are distinct from pasting into an existing document; REG-048 direct object editing remains required.
- Fix: Remove insertion fit scaling, retain integer pixel placement, include floating objects in the scrollable workspace, and add Merge plus separate outer canvas handles and size dialog. Default the new-image dialog to clipboard dimensions with separate blank/content actions.
- Tests: `picpick-replacement/tests/CanvasUserFlows.cs`: `LargePasteKeepsPixels`, `PasteMergeAndResizeCanvas`, `ClipboardCanvasSize`, plus the existing complete editor flow. The merge flow verifies saved dimensions and an exact one-pixel red stripe after negative-position dragging, merge/undo, transparent expansion, outer-handle drag and shrink. Desktop Ctrl+C/V, merge, save, canvas drag and both new-document choices are recorded in `tests/UI-VERIFICATION.md`.

## REG-051 — Canvas cannot be resized from the left or top

- Scope: `picpick-replacement/ImageCanvas.cs`.
- Reproduction: Try dragging the left, top or top-left outer frame. Only right, bottom and bottom-right controls existed; resizing always anchored the top-left origin.
- Intended behavior update, 2026-10-16: The user explicitly requested left/top resizing. Dragging any of eight handles grows/crops from that edge, with the opposite edge fixed during preview. Numeric canvas sizing continues to anchor top-left.
- Fix: Track a preview rectangle instead of only width/height, add all eight directional handles/cursors, and translate the background and floating objects together when the output origin changes. Pixel dimensions are never resampled; merge retains its existing bounds-clipping behavior.
- Tests: `CanvasUserFlows.CanvasAllEdges` drives all eight handles at 100% and 50%, growing and shrinking (32 cases), then checks output dimensions, exact one-pixel lines, floating object positions, saved dimensions, a single undo step, undo restoration and cancelled-drag stability. Existing REG-048/050 editor and paste/merge flows remain required.

## REG-052 — Explorer image files cannot be dropped into the editor

- Scope: `picpick-replacement/ImageFileDrop.cs`, `ImageCanvas.cs`, `WorkbenchForm.cs`.
- Reproduction: Drag PNG files from Explorer to an existing image or the empty workspace; the old controls did not register a file-drop target.
- Correct behavior: Copy supported images into the current canvas as original-size editable objects; leave its output bounds unchanged. With no document, create a matching-size document for each image. Multiple image files are supported and unrelated file types are ignored.
- Fix: Register native WinForms file-drop targets on the canvas and workspace, share file filtering/loading, and isolate per-file loading errors. Retain immediate object selection and direct dragging from REG-048.
- Tests: `CanvasUserFlows.ExplorerImageDrop` delivers native `DataObject(FileDrop)` through the actual canvas DragEnter/DragDrop handlers, checks multiple sizes, filtering, dirty state and direct dragging, and covers the empty workspace binding. Desktop evidence and the automation limitation are recorded in `tests/UI-VERIFICATION.md`.

## REG-136 — Ctrl+C after a canvas click attempts to clone a zero-area selection

- Scope: `picpick-replacement/ImageCanvas.cs`, `WorkbenchForm.cs`.
- Reproduction: In Select mode, click `(1391,509)` without dragging, then copy. The old code throws exactly `Rectangle '{X=1391,Y=509,Width=0,Height=0}' cannot have a width or height equal to 0.` Horizontal/vertical zero-area drags trigger the same path. A selection left over after reducing image dimensions can also exceed the new bitmap.
- Root cause: `Rectangle.IsEmpty` recognizes the all-zero rectangle; a zero-area rectangle at another coordinate passes `!IsEmpty`. Copy cloned the unchecked selection directly.
- Fix: Normalize zero-area selection gestures to `Rectangle.Empty`. At the copy boundary, intersect with the current image and require positive width and height before cloning. Otherwise retain selected-object/full-image fallback. All three copy cases share the same clipboard writer; no pixel/history/save-state mutation is introduced.
- Tests: `CanvasCopyUserFlows.EmptyArea`, `ValidAndClipped`, `ObjectCopy` drive actual canvas mouse handlers, the form copy action and Ctrl+C/Ctrl+A command routing. They verify the exact reported coordinates, horizontal/vertical drags at 100%/50%, reverse selection, shrink/clipping/outside fallback, dimensions, pixels/alpha and floating-image copy. The zero-area and out-of-bounds cases failed before the fix; all 41 native checks pass afterward. The copy tests inject only the clipboard writer, preserving the user's actual clipboard; they do not claim physical keyboard or OS clipboard end-to-end verification.

## REG-072 — Bulk and tab-header close must save the intended document and retain failed tabs

- Scope: `picpick-replacement/DocumentTabs.cs`, `WorkbenchForm.cs`.
- User-requested flow, 2026-10-29: Add a toolbar close-all button and a right-edge X on every tab, retaining the existing close-time autosave rule.
- Correct behavior: Close the clicked document, preserving the active tab when another tab's X is clicked. Apply pending typed style before closing the selected document. Close all saves each document, stops and selects the first failed one while retaining pending content and remaining tabs, and leaves a reusable empty editor after success. Titlebar X/minimize still hide to the notification area.
- Implementation regression: Removing an earlier tab before native handle creation can leave the cached selected index outside the remaining collection. Guard canvas lookup and explicitly preserve/select a valid page after removal. Intercept the X before the native tab control changes selection; release outside X or a rapid double-click must not close the next tab underneath.
- Tests: `TabClosingUserFlows.CloseAll`, `HeaderX`, `FailureAndRetry`, `PendingStyle` exercise the actual toolbar handler, native mouse messages, inactive/active/last-page close, cancellation, saved PNG pixels/open metadata, Ctrl+W, locked-file failure/retry and pending width. All 38 native checks pass, including REG-048/049/062/067. Isolated control rendering is available via `--render-tabs`; no user images are used or published.

## REG-067 — Checked login startup retains an obsolete executable or a missing Run entry

- Scope: `picpick-replacement/StartupRegistration.cs`, `WorkbenchForm.cs`, `Program.cs`, `StartupLog.cs`.
- Reproduction: Save `StartWithWindows=true`, move to another executable location (or remove the Windows Run entry), then save the still-checked setting. Previously the checkbox comparison skipped all registry writes, leaving the old command or no command at all.
- Local evidence, 2026-10-24: The user runs `artifacts/release/CaptureWorkbench.exe`, while the actual current-user Run entry referred to `artifacts/edge-drop-build/captureworkbench.exe`. The old file still existed and had the same SHA256 as release; no matching Windows disabled entry or crash event was found. This proves a synchronization defect but does not establish the sole reason for the reported missing tray icon after login.
- Fix: Compare the desired quoted command plus `--tray` against Windows every time settings are saved; reconcile on launch when enabled. Read back writes, report failures and roll back registration when preference saving fails. Keep bounded local startup evidence for the next real login, without uploading it or recording images.
- Tests: `StartupUserFlows.ReapplyEnabled`, `StartupRepair`, `FailedRegistration` exercise the actual form settings handler with isolated registry delegates, unchanged checked preferences, absent/stale/correct entries, moved executable paths, disabled preferences, ignored/throwing writes and settings-save rollback. The old condition was observed failing the missing/stale command assertion before the fix. All 34 native checks pass. No reboot/logoff is performed during diagnosis; actual next-login success remains to be confirmed.

## REG-062 — Titlebar close exits instead of retaining the editor in the notification area

- User-approved behavior change, 2026-10-19: Window X, Alt+F4 and minimize hide to the tray, retaining the current tabs and pending edits. Only the explicit tray Exit action ends the session and saves/forgets tabs. This supersedes REG-048's earlier interpretation of titlebar close; explicit document close and final-save tests remain unchanged.
- Fix: Separate hiding from an explicit exit request, cancel UserClosing unless exit was requested, and retain the existing HWND/hotkey. Exit during capture requests cancellation and completes after capture cleanup. Failed final saving retains the window. The related editor request adds a separate rounded-frame tool, typed decimal line widths with validation, and 6px averaged mosaic cells instead of 12px single-point sampling.
- Compatibility: Append the rounded-frame enum value, preserving numeric identities in existing document histories. Keep independent editable marks, custom stroke persistence, undo and selected-region mosaic boundaries.
- Tests: `EditorPolishFlows.TrayLifecycle`, `ManualWidth`, `RoundedFrames`, `FineMosaic` exercise actual form-close and tray-exit handlers, pending disk state, preset/manual input and rejection, rounded-corner pixels/direct dragging, saved geometry, fine-cell means/edges and undo. The existing REG-048/049/050 editor, hotkey, paste and close flows remain required. Desktop evidence is recorded in `picpick-replacement/tests/UI-VERIFICATION.md`.

## REG-061 — Arrow keys do not nudge the capture cursor by one pixel

- Requested behavior, 2026-10-17: While the capture magnifier is visible, arrow keys move the actual cursor by one screen pixel. During a mouse drag, nudge the endpoint while keeping the initial anchor fixed; preserve Esc and modified shortcuts.
- Fix: Intercept plain arrows before WinForms dialog navigation, move the OS cursor with SetCursorPos in physical desktop coordinates, read its actual resulting position, and update the magnifier and active selection. Clamp to virtual desktop bounds, including negative monitor coordinates. Regular mouse-up still uses the final pointer position.
- Tests: `OverlayUserFlows.ArrowKeys` exercises the actual command-key handler with deterministic cursor IO for region and scroll modes, all four directions, exact one-pixel deltas, magnifier synchronization, all desktop boundaries, modifier preservation and the final nudged capture rectangle. Existing REG-060 magnifier, reverse-drag and Esc flows remain required.

## REG-060 — Capture selection lacks pixel magnification around the cursor

- Requested behavior, 2026-10-17: Show a cursor-following pixel magnifier while choosing capture endpoints, including before dragging. Preserve the region/scroll mode strip and existing successful capture/clipboard behavior.
- Fix: Render a nearest-neighbor 8× preview of 17×17 original screen pixels, with a center-pixel outline, crosshair, global coordinates and selection dimensions. Place it within the current monitor, avoiding the cursor and toolbar; clamp sampling at desktop edges and preserve the immutable background used for final capture.
- Tests: `OverlayUserFlows.HoverMagnifier`, `PixelsAndEdges`, `SelectAndCancel` cover the actual overlay paint/mouse handlers, exact pixel centers and edge padding, negative desktop coordinates, all screen corners, reverse selection, last mouse-up position, scroll mode/minimum size and Esc cancellation. Existing REG-047/049/057 scroll, shortcut and clipboard tests remain required. Real desktop evidence is in `picpick-replacement/tests/UI-VERIFICATION.md`.

## REG-057 — Captured images are not automatically available in the clipboard

- Scope: `picpick-replacement/AppSettings.cs`, `CaptureCompletion.cs`, `WorkbenchForm.cs`.
- Requested behavior, 2026-10-17: Add an optional capture-to-clipboard setting. It defaults on for new and existing settings, persists opt-out, and applies to both region capture and the complete scrolling result. Ordinary editing/import/paste does not automatically replace the clipboard.
- Fix: Add the general-settings checkbox and route both successful capture branches through shared completion: save PNG, open its document, then copy the full saved bitmap using the existing PNG/bitmap clipboard writer. Clipboard errors only affect the completion status; the saved image stays open and editable. Cancelled selection never enters completion, and saving failure does not copy incomplete output.
- Tests: `picpick-replacement/tests/Program.cs` covers missing/legacy settings, opt-out round trip, the actual settings checkbox save handler, standard/long bitmap completion, exact pixels and alpha, disabled copying, clipboard contention retaining a saved editable document, and failed saving not opening/copying an incomplete capture. All historical capture, scroll, editor and canvas flows remain required.

## REG-053 — Reading navigation labels and URLs disagree with the displayed page

- Scope: `storybooks/super-ya-novel/public/app.js`, `practice.js`, `drawer.js`.
- Reproduction: Choose a chapter/scene, switch to extra reading, return to all scenes, then reload or use browser Back. The old UI changed without updating the URL. Practice header and drawer whisper links could also lead to different places, while two differently labeled header links both returned to the cover.
- Correct behavior: Back-to-cover always opens the selected episode entry; mode links in the header, cards and drawer agree on the corresponding scene; root shelf links stay at `/`. The URL identifies the active chapter/scene/level, reload stays in that view, and browser Back/Forward follows navigation.
- Fix: Synchronize browser history with whisper and comprehension navigation. Clear deep-link parameters on cover/list views. Use the existing chapter anchors and preserve the exercise phase on reload. Align opposite-mode links and render the current whisper mode as a non-link marker in its drawer.
- Intended behavior update: On 2026-10-16 the user asked to carefully review inconsistent top links. Reload now opens the current reading view directly rather than adding a cover/resume step. Historical reader/library/recovery flows wait for the reading view after reload; every saved-anchor, settings and original source assertion remains required.
- Regression test: `storybooks/super-ya-novel/tests/navigation-flow.js` (both episodes; 38 checks). Also verifies the requested Kiki hint removal and source-only footer character counts. Maintained reader/library/mode-switch/settings/shelf/drawer/learning/shared-settings/cloud-recovery flows remain required.

## REG-054 — Child navigation exposes mode and parent shortcuts and mixes legacy exercise progress

- Scope: `storybooks/super-ya-novel/public/{app,practice,drawer,parent,parent-gate}.js`, content registry, build and Worker progress validation.
- User-approved behavior change, 2026-10-17: one fixed settings/shelf/cover header replaces all earlier cross-mode links. A neutral episode cover is the only mode-switch entry. The former extra-reading tab and two questions per unit are retired; original extra records remain visible only as parent history. This supersedes REG-053's earlier requirement for matching opposite-mode links and level=extra routes.
- Fix: shared header uses viewport-based width so scrollbar appearance does not shift its columns. Modes have separate routes, resumes, reading anchors and catalog counts. Legacy extra URLs normalize to the same comprehension unit; archived attempts and notes survive without contributing to the current denominator.
- Parent gate: hold three seconds, cancel on release/move, direct old parent URLs show the gate, background removes parent DOM and requires a new hold, and return-child preserves route/anchor. No unlock is persisted. Statistics distinguish location, answer attempts, hint layers, retries, explanations and ungraded notes.
- Authoring: Kiki manuscript remains byte-for-byte unchanged; new authoring spec, separate passages/questions/answers, original source evidence, schema checks and draft importer preserve the approved story distinctions. A 2-whisper/3-practice test book verifies independent bounds and routes without publishing a fixture. Preview has isolated storage and makes no progress API calls.
- Tests: new `edition-flow.js` (91 checks), `practice-position-flow.js` (3), `preview-flow.js` (7), authoring and independent-count Worker tests. Maintained reader/library/settings/settings-entry/shelf-settings/drawer/navigation/mode-switch/learning/shared-settings/cloud-recovery flows all pass with explicitly requested selectors/routes/count changes; original manuscript, annotation, anchor and cloud durability checks remain. Node suite: 17 tests. iPad sizes are Chromium simulations, not physical Safari tests.

## REG-055 — Resume-card typography scatters Bopomofo and locked answers lose contrast

- User-approved entry change, 2026-10-20: both cover cards now expose exactly one primary link to their own contents. Start/resume remains on the corresponding contents page. Historical reader/library/navigation/edition/mode-switch/preview/iPad/cloud flows now take that extra contents step while retaining every saved-position, independent-mode and source assertion. `polish-flow.js` additionally requires one action per card and contents-only primary URLs.

- Scope: reader UI, `public/styles.css`, ruby renderer, shared navigation and mode entry cards.
- Reproduction: A broad `.resume-panel span` rule overrides the spans inside phonetic markup, scattering the annotation vertically; every disabled answer inherits opacity .4, including the correct answer. Cover links and buttons have different box models, and the last comprehension scene labels a no-op as the next story.
- Fix: scope metadata styles to direct children; replace custom phonetic-span layout with the pinned Han.css 3.3.0 Zhuyin component and bundled font (MIT, self-hosted). Only an isolated ruby wrapper/white-space adapter remains. Answer locking keeps full opacity and a textual correct-answer marker. Cover primary/secondary actions share dimensions, own-mode contents are directly reachable, and the final scene returns to its contents.
- User-approved updates, 2026-10-17: remove visible production statements; polish cover, navigation, contents and question hierarchy; add direct own-mode contents in the fixed header. Keep episode-cover mode switching and independent saved positions. Formatting work must research appropriate packages/standards first; decision record is `storybooks/super-ya-novel/docs/UI-DEPENDENCIES.md`.
- Regression: `polish-flow.js` reproduces the collapsed cover action and scattered resume annotations before fixes, then covers matching action dimensions, real glyph bounds, answer contrast, own-mode TOCs and the last-unit destination. `zhuyin-flow.js` measures actual glyph Range bounds for vertical alignment across both readers and cover/contents at multiple sizes. `ipad-flow.js` adds WebKit touch/HiDPI portrait/landscape interactions and screenshots. These are browser simulations, not physical iPad Safari verification. Existing source, anchor, settings, parent gate and cloud durability flows remain required.

## REG-056 — Duplicate drawer contents collapse into narrow vertical columns

- User-approved behavior update, 2026-10-17: remove the entire duplicate reading-tools area (progress card, mode marker and contents), retaining only settings and the parent gate. The fixed header already provides own-mode contents. This supersedes the historical drawer-flow expectation that the drawer contain navigation and progress; all setting persistence, backdrop, size and parent checks remain.
- Fix: stop generating the duplicate content in either mode or the shelf. Use one reading-settings heading. On natural speech completion remove the status bubble instead of announcing completion; clear stale speech status when cancelling or starting another utterance.
- Regression: `settings-trim-flow.js` reproduces the duplicate section before the fix, checks both readers at 333px, retained settings/parent entry, active speech stop control, natural completion with no bubble or highlight. Related `drawer-flow.js` and settings flows retain persistence checks.
- Historical test timing correction: `mode-switch-flow.js` now reads article and question rectangles in one browser evaluation. Its original below-article assertion is unchanged; separate asynchronous measurements were comparing two different native smooth-scroll frames.
- Requested navigation migration: `reader-flow.js` and `library-flow.js` select chapters from the fixed header's own-mode contents instead of the removed drawer contents. Original source fidelity, chapter selection, saved maps and reading-anchor assertions stay intact.

## REG-058 — Fourth and fifth exercise positions cannot reach cloud storage

- Scope: `storybooks/super-ya-novel/worker/progress.mjs`, approved three-book publication and phonetic data.
- Reproduction: the UI accepts variable question counts, but saving `positions.s4:story=4` or completed position 5 is rejected because practice positions were bounded to 3. The old attempt validator already used catalog question counts, so a correct fifth answer could coexist with rejected navigation state.
- Fix: bound current/completed positions by the selected unit's generated question count, retaining original three-question limits and legacy-extra compatibility. New Node test first fails against the hardcoded bound; `publish-cloud-flow.js` performs the actual fifth-question flow against isolated local D1, then resumes from a fresh browser and reloads its completed state.
- User-authorized update, 2026-10-17: publish all three approved drafts alongside the two originals. Shelf/catalog expectations change from 2 to 5 books and parent rows from 14 to 36. Original Kiki/SUPER YA identities, source paragraphs, all 42 original questions and historical cloud recovery assertions remain intact; new books add 85 questions with independent progress keys.
- Phonetic correction: the historical `擅長` fixture incorrectly expected ㄓㄤˇ. The user's Taiwan-Bopomofo requirement is implemented with ㄔㄤˊ per the Ministry of Education Concised Dictionary, https://dict.concised.moe.edu.tw/dictView.jsp?ID=34555&la=0&powerMode=0 . Sentence-level overrides additionally cover 園長、答應、倒地、空手道、背包、當成、捨不得. `published-episodes.test.mjs` checks every occurrence in the delivered annotation dictionary, not just one example. The older expectation is corrected to the source-backed pronunciation rather than dropping the assertion.

## REG-059 — Reading settings exclude playback actions

- User-approved behavior update, 2026-10-17: remove full-text speech and stop buttons from both reading-settings panels. Preserve speech speed, paragraph/word speech, and the active playback stop control outside settings.
- The existing `settings-trim-flow.js` gained two assertions per mode and failed against the old panels before the change. It now checks removed controls and retained speech speeds alongside all prior completion/stop/parent checks (18 checks). `drawer-flow.js` retains shared-setting persistence and portrait/landscape checks (11).

## REG-060 — Completed exercise button hides Chinese text until hover

- Scope: `storybooks/super-ya-novel/public/styles.css`, completion actions in `practice.js`.

- Reproduction: Finish or skip the three questions in a Kiki unit. The green next-unit button shows phonetics but its Chinese label blends into the background until the mouse hovers.
- Root cause: `.practice-panel > button` overrides `.primary` with dark green text. The more specific `.primary:hover` restores white only while hovering. Measured normal Chinese contrast was 1.02:1 while annotation contrast was 6.92:1.
- Fix: scope the explicit white foreground and green border to `.practice-panel > button.primary`, retaining existing Han.css annotation rendering. Normal Chinese contrast is now 7.40:1.
- Regression: `tests/primary-label-flow.js` follows an actual completed unit, tests normal/hover/focus contrast for Chinese and phonetics, and opens the next unit. It failed before the fix. `ipad-flow.js` also checks the white Chinese label in touch mode without hover. Existing cover/navigation/preview/source and reading-anchor flows remain required.

### 2026-10-20 authorized SUPER YA edition replacement

The user requested completing all SUPER YA event reflections and replacing the first SUPER YA on the formal shelf. The active edition now has forty pieces, including the unchanged five approved trial pieces. The duplicate shelf card is hidden; all original sources, comprehension data and cloud documents remain retained. Old five/seven-part completion must not count as reading the new forty-part text. A separate `super-ya-events:whisper` document stores the new progress, and parent mode distinguishes old records. Old seven-part whisper links return to current contents instead of assigning an unrelated chapter number. Comprehension deep links remain usable.

`tests/library-flow.js` and `tests/production-flow.js` now expect four visible shelf cards, as explicitly requested. `tests/reader-flow.js` retains every historical five-document source, image, map, anchor and migration assertion against the archived edition via a local catalog fixture; it no longer asserts that the replaced prose is the active child entry. `tests/events-edition-flow.js` checks the real current root entry, all forty manuscripts, settings, parent gate, legacy isolation and old links. `tests/events-cloud-flow.js` checks actual isolated local D1 writes and fresh-browser resume at piece forty, with unchanged old document revision/time/state. No production-child writes occur during verification.

## REG-061 — Two-digit chapter numbers gain an extra zero

Test-harness correction during this release: tracing the fifth-question test showed that its async `waitForFunction` predicate could finish while a promise resolved false, before the position had reached D1. The resume assertion itself was correct and remains unchanged. `publish-cloud-flow.js` now polls the actual local API until the required position/answer is present and prepares its interrupted local fixture's starting position. All seven checks pass, including fresh-browser resume and completion. `events-cloud-flow.js` uses the same explicit API polling. No product behavior was changed to accommodate the test.

- Scope: `storybooks/super-ya-novel/public/app.js`, whisper contents.
- Trigger: expanding beyond nine pieces exposes the existing `0${i+1}` formatter, yielding 010, 011, etc.
- Fix: reuse the reader heading's native `String(i+1).padStart(2,'0')`; no layout or phonetic dependency change.
- Regression: `tests/events-edition-flow.js` opens the real forty-piece contents and verifies 10 and 40, full source rendering, and large annotated layouts at 820×1180, 1180×820 and 390×844. `tests/events-edition.test.mjs` verifies stable IDs, approved opening and cloud bounds.

## REG-062 — iOS playback failures enter an unbounded reload loop and appear recovered

- Problem: An iPad repeatedly fails to start a listening episode while Mac/Tailscale probes are healthy. Production captured 23 retries in 3.772 seconds at position zero; background episode changes can also remain at zero until the page becomes visible.
- Reproduction: Open a listening episode whose metadata loads but playback fails, allow automatic retries, and observe the retry deadline and media-element identity. Separately reject `play()` with `NotAllowedError` and inspect the child controls and diagnostic export.
- Correct behavior: An automatic recovery cycle has one 60-second deadline and reuses the native media element. For an existing play request, recovery requires real timeline advancement; metadata alone cannot reset the deadline. A never-started paused item may finish preparation at `canplay`. Expiry requires an explicit new retry. `play()` permission/format rejections retain their original names and are not treated as transient Mac connection failures. Diagnostics preserve visibility, source kind, buffer state, system media actions and episode transitions, and only label a modern session recovered after recovery evidence following its last error.
- Root cause: `loadedmetadata` invoked the retry-success callback, clearing the deadline before playback started. The subsequent rejection began another cycle and changed the component key, repeatedly destroying the iOS media session. The play rejection discarded the original exception; diagnostic ingestion marked any session with an error as recovered even when playback never advanced.
- Regression tests: `e2e/regressions/media-auto-retry.spec.ts` (fixed budget, same element, manual retry and permission denial), `e2e/features/playback-diagnostics.spec.ts`, `e2e/regressions/youtube-listen-continuation.spec.ts` (actual autoplay-blocked event and resume) and `test/diagnostics.spec.ts` (sanitized evidence and recovery ordering). Existing native-loop and lock-screen flows remain in `e2e/regressions/listen-background-audio.spec.ts`.

## REG-063 — Lock-screen resume discards buffered audio and stalls in the background

- Problem: Self-hosted pure listening pauses correctly on an iPad, but pressing Play while still locked leaves it silent, with the system playback timeline appearing to run.
- Reproduction: Start a self-hosted item in pure listening, lock the screen, pause from the system media controls, then press Play without unlocking. Repeat the pause/resume sequence.
- Correct behavior: Resume the same loaded audio element at the paused position without reloading its source or clearing buffered data while hidden. An explicit pause must remain paused when the screen is unlocked. Preserve the separate foreground repair from REG-027.
- Root cause: REG-027's unconditional source rebind called `load()` on every system resume. Production session `e29a8194-96b4-4dc0-87eb-eef7a3056d33` on 2026-10-22 showed 684 seconds buffered before resume, then zero buffered and a pending play at metadata-only readiness after the background reload. The new test replays this load-stall failure; it cannot assert audible output on a physical iPad. The separate report of sound continuing after swiping away the PWA remains unconfirmed at the native-process level.
- Regression test: `e2e/regressions/lock-screen-resume-buffer.spec.ts` exercises initial playback, locking, two system pause/resume cycles, position advancement, unchanged source/element/load count, and unlocking while paused. Existing REG-027 assertions remain unchanged.

## REG-064 — A false-playing system resume stays frozen after unlocking

- Problem: Even after preserving the buffer (REG-063), an iPad's lock-screen Play can report playing and advance the system display while the actual media remains frozen and silent. Unlocking does not recover it; tapping the page's Pause then Play does.
- Reproduction: Start self-hosted pure listening, lock, pause and resume from system controls, then unlock without tapping the page. The captured session `6e34a0b6-a0a0-4b59-a3f7-cf4f4bed7bc4` stayed at 215.77 seconds with 661 seconds buffered until the user performed a foreground pause/play.
- Correct behavior: Do not treat `playing`/a resolved play promise as progress. Check this specific system resume once after settling; if still frozen when visible, try the effective foreground pause/play once without reloading. If it still fails, pause and offer one-tap playback. Explicit pause, seek, new user play, source changes and unmount cancel the check. Never loop, bypass restrictions, or classify this as a Mac connection retry.
- Root cause: The foreground handler only retried elements with `paused=true`; the captured element reported `paused=false` despite a frozen timeline. The native reason why the original background resume becomes silent remains unproven. The fix is bounded recovery of the observed foreground failure, not a guarantee of iOS lock-screen audio or detection of silence when a real media timeline is advancing.
- Regression tests: `e2e/regressions/system-resume-progress.spec.ts` replays the false-playing trace, verifies automatic foreground recovery, explicit pause cancellation and one-attempt failure handling. `test/diagnostics.spec.ts` protects error retention and optional audio-session evidence. REG-027 and REG-063 remain unchanged.
- Related readiness fix: late metadata must not replace a real `PLAYING` state with `READY`; the unchanged `REG-001` playback-position flow protects continued advancement across access refreshes. The deterministic media helper isolates its synthetic failures from Chromium's unrelated errors on aborted dummy WAV requests; the independent downloaded-media flow still exercises actual audio playback.

## REG-065 — Background next episode remains at zero until unlocking

- Problem: Pure listening changes to the next self-hosted episode while an iPad PWA is locked. The system media widget appears to advance silently, but unlocking starts the next episode from 0:00. Session `9a3ad6d7-d23e-47e2-bc8a-e56b3e8a7342` on 2026-10-22 captured metadata-only readiness, zero buffer and actual position zero from 23:24:12 until 23:24:46 Taipei time. Volume was 1 and muted was false; real playback only advanced after foregrounding.
- Reproduction: Start a self-hosted series in pure listening, lock the device, and let the current item end (or complete the learning repeat count). Observe the next episode without unlocking, then unlock and compare the system widget with the actual player position.
- Correct behavior: Reuse the same audio element, request continuation as soon as the next source is selected, and preserve listening mode, independent per-episode Sessions, learning repeat counts, selectable-lesson boundaries and final-to-first wraparound. A new source must not wait for metadata before its first explicit play request, and an existing pending request must not be duplicated.
- Code finding and mitigation: The source effect reset readiness and set the autoplay attribute, while the explicit play request normally waited for `loadedmetadata`. The autoplay-only effect did not rerun on a subsequent source change when autoplay was already true. The native audio autoplay effect now also follows `src` and requests play immediately, after volume/rate settings are applied. This adds no reload, second player, media prefetch, network retry, polling or AudioSession experiment. The native cause of the background fetch suspension and the original regressing version remain unproven; the older implementation also waited for metadata, so this is a targeted timing mitigation, not proof that today's edits introduced the original failure.
- Regression tests: `e2e/regressions/native-listen-source-start.spec.ts` runs Start → lock → finish → next → real position advances → finish → wrap, for learning and leisure, and verifies the same element, one load per source, distinct listening Sessions and play-before-metadata order. Both ordering assertions failed before the mitigation. Metadata is recorded in capture phase, and the fixture blocks real dummy-WAV traffic so Chromium's separate native autoplay cannot mask the scripted timeline. These tests protect application timing, not physical speaker output; the same sequence still requires a real iPad retest. REG-012/015/020/021/027/063/064 and the YouTube continuation tests remain unchanged.

## REG-066 — Comparison playback diagnostics lose whole startup batches

- Problem: Real iPhone sessions on 2026-10-23 started their stored timeline at event 13 or 15; page-open, version and readiness evidence was missing even though later events were present.
- Reproduction: Start an authorized diagnostic session and send the comparison client's startup batch containing `page_opened`, `playback_baseline`, `baseline_metadata_ready` and a playback failure. The events endpoint returns 400 and persists none of that batch. Replaying the pending batch encounters the same rejection.
- Correct behavior: Accept these known comparison events, including pending batches from older PWA tabs, without dropping surrounding startup/error evidence. Replays remain idempotent; metadata alone never counts as recovery; genuinely unsupported event types still return 400.
- Root cause: The comparison client emitted two new event names without adding them to the Worker's `EVENT_TYPES` allowlist. Validation rejects the entire batch before any statements run. Browser tests mocked ingestion as unconditional 200 and therefore did not detect the contract mismatch.
- Regression test: `test/diagnostics.spec.ts`, REG-066, exercises authorized session creation → full startup/error batch → replay → read-only export with exact event order → metadata without recovery → real progress recovery → unsupported-event rejection → finish. This failed with 400 before the fix. `e2e/features/playback-diagnostics.spec.ts` continues to cover the real browser batching flow; no historical assertions are weakened.

## REG-068 — YouTube initialization remains stuck after a transient network failure

- Problem: On 2026-10-26 an iPhone Home Screen Web App accepted nine play requests but never reported YouTube readiness or actual progress; reopening later worked. A script-abort browser reproduction made only one API request despite repeated Play clicks and produced no visible error.
- Reproduction: Open a YouTube video while the API script fails, its secondary widget script fails, or the iframe never reports `onReady`; restore connectivity without reopening the App and try to play.
- Correct behavior: API load and iframe readiness have separate 10-second timeouts and one shared 60-second recovery deadline. Retry at 4-second intervals, show preparation/recovery status, and offer explicit retry after expiry. Preserve the requested video/position and series volume/rate. Ready players are never recreated due to connectivity events; real video errors and autoplay permission blocks retain their existing handling. Leaving cancels component retries and late callbacks.
- Root cause: The shared API promise had no error, timeout or reset path, and Play silently returned while the iframe was unready. The official `iframe_api` bootstrap also sets an internal loading flag before loading `www-widgetapi.js`, so retrying only the outer script cannot recover that secondary failure. Recovery reuses the official secondary script URL without mutating private YT globals. Existing logs do not distinguish which initialization boundary failed on the physical phone, and do not prove an iOS-specific cause.
- Regression tests: `e2e/regressions/youtube-initialization-recovery.spec.ts` covers failure → recovery → actual progress and preferences; callback timeout; iframe timeout and late callbacks; fixed expiry despite repeated online events; explicit retry; unmount; secondary-script failure; and terminal video errors. `test/diagnostics.spec.ts` REG-068 verifies real Worker ingestion, idempotent replay, exact phase export, and recovery only after actual progress. Native playback, five-repeat advancement, data, downloads and service-worker behavior are outside this fix.

## REG-069 — Fifth locked learning play waits for a new source and cannot start its successor

- Problem: An iPhone's downloaded Wow lesson repeated five times while locked, then its successor remained silent at zero until unlocking. Session `1fe5112f-8ddf-4890-b7a3-42bd6c116cca` requested the next lesson at 2026-10-26 15:11:04 Taipei; `dc12629c-9846-462f-8aa5-6d6b5220b419` loaded the new blob about two seconds later, stayed at metadata-only readiness with no buffer and a pending play, then became playable after 15:11:28 foregrounding. This particular incident was local storage playback, not a Mac/VPN transfer.
- Reproduction: Start learning pure listening with five repeats; lock; let four native loops and the fifth natural end finish; hold background content/device/access reads pending. The old route changes but keeps the old media source. Repeat after the successor and verify wraparound within selectable lessons.
- Correct behavior: While the current lesson is playing, prepare only the next selectable self-hosted lesson from its already-loaded category and, if downloaded, open its verified local file and create its blob URL. At natural advancement claim it for the same loaded child/device and apply it without background metadata/OPFS waits, preserving the native element, range, saved volume/rate, repeat count and per-episode Session. Ordinary entries and unavailable preparation retain the normal loading/consent path. Changing child, leaving, or superseding a load cancels stale work and releases unused URLs; server denials still stop playback.
- Root cause and limits: Learning advancement went through the entire asynchronous page loader after the media ended; early `play()` from REG-065 cannot remove those earlier waits. The new regression reproduces that application-level gap; it does not reproduce WebKit's physical speaker/decoder suspension or prove that this gap was its sole cause. Native source loading also reset actual speed to `defaultPlaybackRate=1`, while the same-series rate effect did not rerun. Keep the intended default/effective rate on each source change. Do not add AudioSession changes or silent keepalive media to this experiment.
- Regression tests: `e2e/regressions/learning-listen-prepared-next.spec.ts` covers Start → lock → five plays → next → real advancing position → five plays → wrap for remote and actual OPFS-backed blobs; checks distinct local file bytes, one audio element, exact source-load count, no blocking GETs, settings, Sessions, URL cleanup, late file completion after leaving, missing-file consent, child provenance, current server denial and stale prior-Session denial. The original remote flow failed on the source assertion before the fix; preserving speed also failed before its fix. `test/diagnostics.spec.ts` REG-069 verifies repeat/preparation/claim evidence, idempotent batches and no false recovery before progress. Existing background, retry, learning-lock, range, preferences and YouTube assertions remain intact. Physical acceptance was pending at implementation time; the subsequent user confirmation is recorded below.
- User acceptance (2026-10-26, Asia/Taipei): After deployment of `b2f26e4` (including preparation from `3035a9b`), the user explicitly reported “鎖屏五次後會換下一首”. Mark this tested locked five-repeat → next-lesson flow as user-confirmed, alongside REG-070. Preserve this implementation as the currently accepted checkpoint for these two flows; do not treat the report as blanket verification of every device, OS version or other lock-screen control sequence.

## REG-070 — Learning repeat count jumps while playback is still moving forward

- Problem: On 2026-10-26 the user reported that the second listening play rapidly became later play numbers. Naomi手機 Session `fd928dbc-8004-42c7-8477-ff9685212eb4` resumed Wow Blue 010 at 268 seconds although native duration was 267.84. At 19:06:47 Taipei, positions 266.1948 → 266.4445 → 266.6954 increased completed-loop count from 2 → 3 → 4 in half a second, then incorrectly advanced to Blue 012. An initialization seek had also counted as a loop at position zero.
- Reproduction: Resume a learning lesson near its end, play normal forward tail samples, then let the actual native loop return to zero. Also replay a three-second clip, a user seek from the tail to zero, duplicate start-of-loop notifications, and a resume position at/beyond the native duration.
- Correct behavior: A repeat requires a previously observed playing tail and a real backward transition into the beginning of that same source. Beginning/end windows are disjoint and independent of the saved resume position. Consume each boundary once; explicit/initial/source-rebind seeks reset the boundary, and loading alone never counts. A brief native buffering event at a valid boundary does not erase the already-observed completion. Only the actual fifth completion advances to the next lesson.
- Root cause: The old predicate checked `previous >= duration - 2` and `current <= max(2, startAt + 1)`, but never required backward movement. A near-end resume made those ranges overlap, so forward timeupdate events counted as loops. Clips under four seconds had a similar overlap. Seeding the previous position from an unplayed resume value and not distinguishing explicit seeks also produced false completions. The same predicate existed before the REG-069 preparation change; do not revert source preparation to fix this separate counter bug.
- Regression tests: `e2e/regressions/learning-repeat-counter.spec.ts` replays forward production positions through five genuine completions and actual next-source progress; protects short lessons, seek exclusion, initialization, duplicate notifications and native buffering; checks exactly four accepted wrap records with backward positions. The first four scenarios all failed before the fix. `test/diagnostics.spec.ts` REG-070 verifies new primitive evidence survives real Worker ingestion/export and replay, with unchanged event types. No historical assertions are removed, skipped or weakened.
- User acceptance (2026-10-26, Asia/Taipei): The user reported “目前測試應該OK，標註一下”, then explicitly confirmed locked five-repeat advancement. Record `b2f26e4` as the currently user-confirmed checkpoint for repeat counting and this locked advancement flow. Keep the user's provisional wording; no new device/model/OS test matrix was supplied.

## REG-071 — Opening the downloads tab fails with a storage quota error

- Problem: On 2026-10-27 the user reported “The quota has been exceeded” immediately after tapping the offline-download tab in an iOS 27 Home Screen App, before starting a download. A browser reproduction with real localStorage quota pressure produced the same page failure without new media requests.
- Reproduction: Download a series, leave the page, accumulate regenerable content API snapshots until localStorage is full, update remote video metadata, then tap the parent's offline-download tab. The page loses its series list and shows a raw quota exception from `kids-downloads-v1`.
- Correct behavior: Keep downloaded media, thumbnails, settings, authorization and pending view markers. Reclaim only regenerable video/category-video API snapshots and retry the catalogue write once. Download metadata also supplies missing offline video/category snapshots. If the catalogue still cannot fit, show a clear Chinese error while preserving the series list and deletion controls; record the failure stage and separate catalogue/OPFS storage evidence through authorized diagnostics.
- Root cause: The download catalogue, category API caches and per-video snapshots duplicated complete metadata. Page loading wrote more optional snapshots before saving the critical catalogue; a catalogue quota exception aborted the page before `setSeries`/`setDevice`. The estimate for OPFS downloads did not cover this separate text-storage failure. The browser repro confirms this code path; it does not by itself establish the original physical phone's storage distribution or an iOS-version-specific defect.
- Regression tests: `e2e/regressions/download-catalogue-quota.spec.ts` runs actual download → leave → real localStorage pressure → tap tab → preserved completion/preferences/view outbox → offline category/lesson → advancing local playback without another media fetch; the second flow injects a persistent catalogue-write quota error, verifies a usable list, stage-specific diagnostic evidence and explicit deletion. Both page assertions failed before the fix. `test/diagnostics.spec.ts` REG-071 verifies real Worker ingestion, replay, exact storage-detail export, error outcome and no new watch history. Historical download/thumbnail/offline/playback assertions remain unchanged. Physical iPhone retest remains required.

## REG-073 — InkBridge marks its blank CanvasKit board ready before its first frame succeeds

- Scope: `inkbridge/src/core/canvas-engine.mjs`, `inkbridge/src/renderer/app.mjs`.
- Reproduction: Start independent InkBridge M1 with CanvasKit 0.42.0. The WebGL surface exists but passing an unnormalized paragraph style throws `Missing field: disableHinting`; the loading message disappears and no cards render.
- Correct behavior: Normalize styles with CanvasKit's public `ParagraphStyle` constructor and finish one real frame before hiding the loading state or reporting readiness. Rendering failure stays visible; an empty canvas is not a successful startup.
- Tests: `inkbridge/tests/desktop/whiteboard.spec.cjs` launches the actual Electron app, requires a nonzero visible-card count, adds a Chinese card, drags/pans/zooms, exercises LOD and performs the 500-card scene. These tests failed before the initialization fix. Packaged-executable checks reuse the same startup and interaction flows.

## REG-074 — InkBridge Lexical JSON cannot commit and blocks normal close

- Reproduction: Edit Chinese rich text in public Lexical 0.53.0, save or close. Native dialog reports `Invalid JSON value` and keeps the window open. `EditorState.toJSON()` can contain optional undefined `root.textFormat` / `root.textStyle`; structured cloning preserves them and strict DB validation rejects them.
- Fix: Standard JSON serialization at the editor boundary omits optional undefined properties; SQLite validation stays strict. Save success still requires a real COMMIT ACK.
- Tests: `inkbridge/tests/persistence.test.mjs` uses actual public Lexical, retains Chinese and bold formatting, and validates JSON normalization. `tests/desktop/persistence.spec.cjs` types the last character, saves, reads SQLite independently, appends more text, normally closes and restarts with full JSON/styles retained. Chromium IME composition blocks ACK until committed; physical Windows IME remains unverified.

## REG-075 — InkBridge Skia exception, resize and dispose ownership gaps

- Fix: Explicit owned GrDirectContext/Surface lifecycle, finally-release paragraph/builder/recorder, bounded picture LRU, idempotent dispose. Borrowed Canvas is not deleted.
- Tests: `inkbridge/tests/desktop/resources.spec.cjs` injects layout failure, compares live resources, resizes 16 times, checks one context, disposes twice and requires all owned counts/GL contexts zero. Bounded long-operation memory samples are separate evidence, not proof of no possible leak.

## REG-076 — Dense InkBridge scene thrashes the per-card picture cache

- Reproduction: 500 dense cards at 50% expose more than 256 visible pictures. Original LRU records 9,600 pictures in 30 selection frames; single-card drag also needlessly rebuilds paragraphs.
- Fix: Bound cache at 1024 for the supported 500-card / two-LOD working set; retain eviction and explicit delete. M1 historical capacity expectation intentionally changes; no functional test is removed.
- Tests: `inkbridge/tests/desktop/resources.spec.cjs` warms dense scenes and requires zero picture misses/paragraph builds during selection and drag. Compare raw pre/post timing reports; continuous zoom still has measurable frame spikes.

## REG-077 — InkBridge asynchronous editor close races with opening another card

- Reproduction: Delay delivery of a real commit ACK, click another card while pointerdown and edit-request both close the old editor. Repeated dispose/null access loses the requested editor.
- Fix: Share the current close Promise and use an edit sequence to discard stale open requests; preserve latest drafts.
- Test: `inkbridge/tests/desktop/persistence.spec.cjs` delays ACK after real SQLite commit and verifies old text persisted, correct new editor, and no page error. The test failed before the fix.

## REG-078 — InkBridge draw changes card geometry without persisting or updating its index

- Reproduction: Create a 40-line text card; render auto-height changes it from 178 to 854 while SQLite remains 178. The same object is then compared to itself, skipping index update/resize notification. LOD/cache recording also changes varied-size benchmark geometry.
- Fix: Measure and stage geometry explicitly during create/edit together with index updates; picture recording never mutates document geometry. Preserve the user's existing databases and original FlexNote.
- Tests: `inkbridge/tests/desktop/persistence.spec.cjs` failed on 178 vs 854 before the fix, then passes Canvas/SQLite/restart equality across zoom changes. `resources.spec.cjs` also checks dense/varied-size benchmark geometry stays unchanged.

## REG-079 — InkBridge close timeout leaves a stale closing state

- Reproduction: A real commit ACK arrives after the main-process close deadline. The native error keeps the window open, but renderer still has the old close attempt and may reject subsequent editing/saving.
- Fix: Main sends an explicit cancellation with request ID; renderer restores editing and drops late replies belonging to the cancelled close. Production timeout remains 10 seconds; the isolated failure test shortens it without changing ACK semantics.
- Test: `inkbridge/tests/desktop/persistence.spec.cjs` delays a real ACK, observes the timeout, edits/saves new text and requires the window still open after the late old ACK. It failed before the fix. Only the error-dialog presentation is stubbed in this fixture; SQLite and lifecycle messages remain real.

## REG-080 — Concurrent InkBridge Flush callers return an older Commit ACK

- Reproduction: Ctrl+S/autosave/close overlap while a second dirty batch is queued. One Flush drains the new batch, but another awaiting only the first transaction returns revision 1 before revision 2 commits.
- Fix: Serialize full Flush operations, including editor flush and draining all pending batches. A failed operation does not poison explicit retries; latest drafts still win over a failed older batch.
- Test: `inkbridge/tests/persistence.test.mjs` gates two commit promises and requires both overlapping Flush callers stay pending until the second commit, then both return revision 2. Failed before the fix; existing failure retention, editor gate and newer-edit tests remain unchanged. Real SQLite visibility and normal-close flows are covered by desktop/database suites.

## REG-081 — InkBridge drops soft breaks and blank paragraphs in display mode

- Reproduction: Real `Alpha`, Shift+Enter, `Beta` saves `Alpha\nBeta` and a Lexical linebreak, but Skia draw/measurement feed `AlphaBeta`. Leading blank blocks also disappear. Both previous methods independently walked direct text children.
- Fix: Single AST semantics, block/runs projection, and shared Skia NoteLayout for draw and measurement. Title is derived metadata, consistent with original NoteCard evidence; legacy title/body/JSON are retained through an idempotent adapter.
- Tests: `inkbridge/tests/desktop/editor.spec.cjs` uses real Enter/Shift+Enter and verifies leading/trailing/blank blocks in actual shared Skia layout and saved AST. Failed before fix. `tests/rich-document.test.mjs` verifies lossless normalization and public Lexical serialization round trips.

## REG-082 — InkBridge auto-height editor silently scrolls away long text

- Reproduction: 35 real paragraphs yield scrollHeight910, clientHeight691, scrollTop219. DOM 21px line-height + 5px paragraph margin disagreed with separate Skia measurement while root height was a percentage of card height.
- Fix: Intrinsic auto-height root with visible overflow, shared measured block typography/bounds, geometry/index/transaction updates outside rendering. Canvas wrapper is not a hidden scroll container. Unconfirmed original general caret auto-pan is explicitly an InkBridge fallback.
- Tests: `inkbridge/tests/desktop/editor.spec.cjs` requires 35 paragraphs with zero root/wrapper scrollTop and adequate clientHeight, then deletion shrinks the card. Bold mixed text checks DOM/Skia block bounds within 2px and stable edit transitions. Original long-text test failed before fix; no claim of all-glyph pixel parity.

## REG-083 — InkBridge discards the clicked character when entering an editor

- Reproduction: Canvas sends only instance ID and focus() chooses a generic start/end; clicking character offset5 returns14 or0.
- Fix: Carry client click coordinates to an owned editor session; after DOM mounts apply the actual caret DOM range to Lexical selection and retain its format/style.
- Tests: `inkbridge/tests/desktop/editor.spec.cjs` clicks a visible, unobscured character at50/100/150%, requires offset5, types a character and verifies its exact insertion in SQLite. Test waits for actual overlay transform, not a fixed delay. Failed before fix.

## REG-084 — Unknown persisted rich nodes must not turn into empty notes

- Behavior: Keep complete AST/attributes in SQLite and projection; preflight unsupported node types before binding the editor root, show a clear error and preserve source. Lexical parse validation also happens before DOM binding.
- Tests: `inkbridge/tests/desktop/editor.spec.cjs` writes a future-node fixture to its isolated SQLite through the real IPC, restarts, attempts editing, verifies original JSON byte-equivalent as structured data, and can still edit/save another note. Unknown-node support is not claimed.
- Authorized expectation change: User asked to rebuild from Gemini PRD and confirmed original evidence on2026-10-30. The separate title-input assertion in the historical switching-card test changes to the single AST textbox content, reflecting original NoteCard rather than preserving an invented input. Other save, close, IME, geometry and failure assertions stay intact.

## REG-085 — Editing note text and paper use different stacking orders

- Visual reproduction: Expand the first note until it overlaps a later image card. DOM text stays above the image, while its Canvas paper remains behind the image, making the text appear over another card.
- Fix: Paint the editing note last in the queried Canvas list, retaining persisted z-order for normal display. The matching real WebGL pixel regression is in `inkbridge/tests/desktop/editor.spec.cjs`.
- Verification: After the user reported approval availability restored, the test failed with the old ordering (RGB141/172/156), then passed with the active paper (255/254/251). Final28-unit/18-desktop/15-packaged suites passed, including the pixel flow; actual screenshot inspected. Earlier spend-cap rejection did not execute the test and was not counted as a result.

## REG-094 — Header/panel alignment and outline icon contrast must match the original contracts

- User screenshot: missing four navigation controls, tabs beginning before the sidebar boundary, detached right-view tab, and white outline icons. Actual baseline: panel280px, history starts x44, outline icon rgb(255,255,255), no original navigation-control group.
- Source:19281.newNoteCardInstance defaults color to #fff;41.nk treats #fff as foreground but palette name white as white.22676 defaults rightSidebarWidth to460.23733.e5 supplies the four original buttons and original Chrome tab CSS59678;78507's reusable navigation has a sidebar-only mt-2 margin.
- Fix: adapt color to #fff at node boundary; use460px panel, four original navigation buttons,280px header control column (144px when sidebar hidden), original active-tab CSS and correct top-view order; remove the inherited header mt-2. Right-panel view is labeled Whiteboard, with unconnected search/back/forward still disabled. No DB migration or native engine rewrite.
- Targeted test: check-shell-parity measures exact widths/positions and dark16px icons, native buttons, white active tab flush at y36, panel toggle and sidebar collapse. check-compact-shell remains applicable. Existing check-shell now waits for the native list selection's actual horizontal centering before its unchanged zoom-in assertion;41.nk schedules a400ms fit, so the old test raced zoom against selection animation. No fixed delay or weakened zoom expectation.
- Patch repeatability: own export insertions check each export independently and normalize only duplicated InkBridge entries;15 patch steps report already applied on immediate rerun. Private originals remain untracked.

## REG-093 — Compact shell must preserve canvas area and native UI styling

- User change: put InkBridge branding in the sidebar; replace the tall header/board title with a compact tab strip; port the visible core UI first. AI, account, shortcuts settings, cloud backup/sync and database import are out of current scope.
- Baseline: actual Electron check-compact-shell fails because the logo remains outside the sidebar. Earlier shell also loads global legacy svg{fill:none}, hiding the original filled highlighter icon.
- Fix: own36px window/title/tab container, native window controls, no default Electron menu, sidebar logo, original native navigation JSX, full original creation panels in explicit UI-only mode, native caption and undo UI. Right outline starts hidden and is toggled explicitly. Remove the old global stylesheet from this host; scope own styles to layout/branding/legacy card dialog. Unconnected tools stay disabled; UI-only mode does not mount the hidden web/PDF/file import forms and does not fake getTag responses.
- Targeted tests: check-compact-shell verifies1200x960 => canvas(x280,y36,w920,h924), logo placement, UI panels, sidebar/outline toggles, excluded entries absent, real add-card dialog, pending tools disabled, native SVG fill, no runtime errors/menu and1280x720 toolbar fit. Existing check-sidebar-header, check-shell and check-folders-trash cover the related create/navigation/save/restore flows; check-shell explicitly opens the now-collapsed outline before retaining all old assertions. No full suite, performance or packaging rerun.

## REG-092 — Port the original whiteboard sidebar parent, not only its list child

- User evidence: the original whiteboard/favorites view tabs and search/collapse/create-board/create-group toolbar were absent. The host retained an early custom sidebar and topbar create button even though74582.ListView itself was original. Earlier persistence tests did not validate this parent UI.
- Baseline: actual Electron check-sidebar-header fails because no sidebar tablist exists; no runtime error is needed to reproduce the missing feature.
- Fix: mount the full recovered79509.SortableTree including its original48206 hook, view tabs, toolbar, search, expansion and nested74582.ListView. Remove the custom sidebar introduction and duplicate create controls; retain own SQLite boundaries. No extracted proprietary factory is committed.
- Targeted tests: check-sidebar-header drives the original header, verifies compact layout/no old create controls, cancel/no write, root create/open, group create, search, expansion and exact graph after restart. Existing board-management and folders-trash flows now use the native header entry, retaining all data-preservation/restore/drag assertions. Collection writes remain unavailable; empty collection reads do not represent ported collection persistence.

## REG-091 — Folder board references must retain folder type through trash and restore

- Reproduction: Original19281.newWhiteboardInstance ignores a supplied containerType and always returns whiteboard. Using it unadapted for a sidebar folder creates a visible reference but restoration cannot reattach it to the folder.
- Fix: Match the original background folder-reference record at the SQLite boundary: explicit containerType=folder and rank; preserve the original ListView/form/trash logic. Board, reference and folder changes for create/trash/restore share one commit; referenced note data remains intact.
- Targeted tests: catalog transaction persistence/rollback/reopen plus directly related database and board-management tests11/11. Actual Electron check-folders-trash covers original folder create/rename, create-in-folder, soft trash, native restore, same reference identity and card contents, HTML5 drag to another folder, exact SQLite graph after restart. Existing check-board-management and check-shell pass. Permanent deletion is explicitly disabled; multi-parent restore and whole-drag crash recovery are not claimed.

## REG-090 — Native board management must preserve camera, attributes and referenced content

- Authorized behavior change: User asked to continue original whiteboard create/rename/delete integration on2026-10-31. The previous check-shell expectation that management is disabled now checks the original menu is available; this does not delete the save/composition/restart assertions.
- Use original64744.rb creation and74582 rename/delete confirmation. Adapt source fields to one SQLite transaction; preserve view and soft-delete with isTrashed, retaining all content/instances. Query trashed targets with the native findTargetsByCardIdAndType contract.
- Confirmed/fixed: meta JOIN used + instead of SQLite||, losing attributes on read; home overlay intercepted the original modal until canvas-wrap received a stacking context. Entirely trashed workspaces now reopen at readonly home and can create a new board without reseeding old notes.
- Targeted tests: `inkbridge/tests/board-management.test.cjs` and related database file10/10; actual `scripts/original-reuse/check-board-management.cjs` covers create/rename/view/cancel/trash/preservation/target lookup/all-trashed restart/new board recovery. Original tab stale-title fallback after trash is documented, not called fixed. Restore GUI and nested board/folder lifecycle are not claimed.

## REG-089 — Original shell components require their real parent providers and portal targets

- Confirmed integration failures: Closing the last original history tab first failed with React200 because the home portal target had been inserted before its anchor existed; mounting original41.nk without its original32367.w Card parent failed with useCardContext undefined. Neither issue was fixed by replacing the original component.
- Fix: Create the portal target in the correct host-template order and retain the original Card parent. History service writes use the real SQLite worker; normal close waits for pending navigation, editor flush and accepted history writes.
- Targeted verification: Extended `inkbridge/scripts/original-reuse/check-shell.cjs` passes original tab switch/middle-close/last-tab home/reopen/persisted identity plus outline search/selection, existing composition/save gating and exact graph restart. `tests/history-tabs.test.cjs` plus related database file pass12/12. Related board/BAT flows pass; full Playwright/performance/package suites were not run.

## REG-088 — Shell navigation must await the editor and real database commit

- Evidence: Gemini shell89e721f calls nonexistent setActiveBoardId, uses a separate localStorage catalog, and sends board updates without required views. Its13 mock-DOM tests pass while real navigation/SQLite paths fail (see InkBridge GEMINI_SHELL_REVIEW.md).
- Integration: Use the full original74582.ListView and46979.OO controls, with a real getFolders/route boundary into the existing SQLite coordinator. Serialize navigation, wait for composition and Commit ACK, preserve board title/view, and keep unsupported management actions explicitly unavailable. No Gemini ShellStore or private fixtures were merged.
- Targeted verification: `inkbridge/scripts/original-reuse/check-shell.cjs` drives actual original list/zoom UI across two isolated boards, edits immediately before switching, gates composition, repeats navigation and verifies exact full SQLite graph after normal restart. Related `check-board.cjs` and actual BAT `check-launcher.cjs` pass. This is not a claim that every original shell feature or performance target has been completed.

## REG-087 — Original Canvas integration receives incompatible controlMode names

- Reproduction: Mount the original Canvas in the InkBridge board with the old shell's `select` mode. Card editing works, but blank double-click never reaches the original pane callback. The original component expects `move` for normal manipulation and `hand` for panning.
- Fix: Map existing InkBridge toolbar controls to the original component's confirmed modes; keep the original pointer handlers and full Canvas/Flow components.
- Targeted test: `inkbridge/scripts/original-reuse/check-board.cjs` failed before this mapping and passes afterward: actual blank double-click adds a node, right-drag changes viewport, card drag changes geometry, real lower-half text pixels remain visible after exiting a 24-paragraph editor at60%, composition waits for commit, and normal restart preserves complete SQLite graph. `check-launcher.cjs` verifies the actual BAT entry opens this integrated board and saves new typing. Legacy custom-engine test outcomes are not asserted as original-engine results.

## REG-086 — Rich HTML paste silently flattens list/code/link/table before AST validation

- Scope: InkBridge editor import → projection/Canvas → SQLite → reopen.
- Reproduction: On 0.3.0, real Ctrl+V of semantic HTML keeps headings/bold but loses ul/li, pre/code, a.href and table rows/cells. The pre-existing unknown persisted-AST guard runs too late to catch this loss.
- Fix: Reuse same-version public Lexical standard nodes plus official list/checklist, Prism/indent and table handlers. Retain topology, URLs, code tokens and table spans in the Canvas adapter; both measurement and drawing consume the same AST. Known unsupported rich clipboard content is rejected before import, preserving the original note and clipboard.
- Targeted tests: `inkbridge/tests/desktop/rich-paste.spec.cjs` covers actual OS clipboard Ctrl+V; complete AST across real SQLite close/restart/re-edit; 100 mixed blocks and blanks; HTML MIME priority; code Tab/Enter/Undo/Redo; checklist selection/toggle; table Tab/ShiftTab and actual display; rejected details/summary without note loss. Initial standard-rich test failed on missing list structure; long paragraphs and HTML priority already passed before the fix.
- Related existing regressions: REG-074, REG-075, REG-077, REG-080–085. No historical test was removed or weakened. The unit expectation that link/list are unsupported was changed because this requested feature now implements them; the future-widget unknown-node assertion remains.
- Limits: This does not implement all 26 original custom nodes, Markdown conversion, column-resize UI or complete original typography parity. All original source excerpts remain private; public Lexical is MIT and pinned in the lockfile.

## REG-104 — Native attachment library omits media and PDF sidebar uses placement identity

- Reproduction: Library filtering includes only text despite a saved image; the original PDF menu spreads instance data after the content ID, so the sidebar queries a placement ID. A new PDF node also reads an obsolete initial file catalog and displays zero size until restart.
- Fix: Typed attachment projections and native gallery parent, real soft-trash/restore adapters, PDF menu content/instance identity separation, live committed file catalog, exact-version offline PDF.js assets, complete native PDF page/reader route. Optional PDF screenshots must not publish `data:,` from an unmounted/zero-size reader.
- Tests: check-native-library-attachments runs real native search/add-to-board/trash/restore/restart and retains CAS bytes. check-native-pdf imports a real three-page file, asserts actual parsed count, page3, file size, sidebar canvas, PDF page, SHA and restart. Existing real OS clipboard image-paste/gallery flow passed earlier in this batch. PDF annotation/export and guaranteed thumbnail generation are not claimed.

## REG-105 — Connection deletion leaves orphan edges or crosses board boundaries

- Reproduction: The independent store has no persisted edge adapter; Gemini's getCardLinks groups reverse direction and deletion does not protect referenced edges. Adding an edge against another board's edge must also be rejected.
- Fix: Preserve native Canvas gestures,19281 converters and32627 toolbar, mapping only their SQLite boundary. Enforce same-board endpoints; delete dependent edges recursively in the same transaction and hydrate the scene after accepted deletion. Mentions use the complete native typeahead and64744 preview parent; backlink AST nodes reference content IDs.
- Tests: check-native-connections drives actual endpoint drag, follow-path, start arrow/color, restart, toolbar deletion and card-removal cascade. check-native-mentions types/selects a real mention, checks the saved AST/backlinks and native hover preview, closes normally and restarts. native-attachments-connections.test.cjs checks foreign-board rejection and atomic rollback of a cascade followed by an invalid operation.

## REG-106 — Random localhost origin loses native sidebar preferences between launches

- Reproduction: Native localStorage sidebar width is written correctly, but a different random host port on each restart changes its origin. A test using a fixed port can conceal this production failure. Shrinking the Canvas while native controls already subtract sidebar width also displaces controls twice.
- Fix: Persist the OS-selected port per isolated profile; fail on a busy stored port rather than silently moving its storage origin. Retain full1201/41 sidebar parents and native resize lifecycle; align overlay/control widths. Reuse full48626 LOD hook including search suppression.
- Tests: check-native-resize-lod drives real handles, width persistence, search/zoom LOD and same-origin restart. Related check-shell passes the maintained edit/IME-wait/navigation/tabs/zoom/restart flow. No complete suite or new performance claim.

## REG-107 — Native floating overlays flash back to initial styles on animation completion

- User evidence: card menu, auto-height tooltip, sidebar edit-group tooltip and export submenu flash once on appearing. Actual rAF reproduction caught the same DOM element's opacity falling from0.99812 to0 near completion, then restoring next frame; menu scale similarly returned from approximately256px width to204.8px.
- Source/cause: native Motion93204 sets its final MotionValue, schedules a render through81889, then immediately cancels WAAPI fill. Before the scheduled DOM render, the initial inline style is exposed for one frame. This is not a database commit/remount or solely a positioning change.
- Fix: use the existing owner's synchronous render after setting the final value and before native completion/cancel. Preserve native animation, positioning, duration and interruption paths; no CSS suppression, global GPU change or replacement component.
- Tests: check-overlay-stability fails before the patch and passes after for five native overlays, with stable identity and no opacity/scale rollback. Related toolbar subset passes native palette, header, auto-height, fold, pin and restart; unrelated clipboard/PDF/full suites were not rerun. Source hashes and observation limits are in inkbridge/docs/OVERLAY_FLICKER_FIX.md.
- Test-launch companion fix: invalid profile names now fail closed with exit1 instead of an uncaught Electron error modal. original-profile-startup.test.cjs confirms the process exits and creates no rejected-profile files. Isolation whitelist is unchanged.

## REG-108 — Export scaffolding passes headers while omitting formatting or attachment content

- Evidence: Gemini b5fd5bc's advanced test injects ready-made Markdown/XML, checks only ZIP/PDF signatures, and edits the child by coordinator.stage rather than Lexical. Its custom Markdown converter compares numeric format by equality and does not traverse nested blocks correctly. Its PDF print path prints the sender rather than the requested note.
- Selective integration: reuse its ZIP/OpenXML packaging helpers, retain complete native64744 hidden exporter,73866/79138/34771 Markdown conversion and27560 Word conversion; keep native15457 menu. Mark single-card Markdown/Word only, with exact CAS resolution, safe unique output folders and UTF-8 ZIP filename flags. Reject missing images rather than quietly exporting a broken document. PDF/child-window/mindmap scaffolding remains unmerged pending P0 save-contract fixes.
- Tests: check-native-exports drives actual menu actions then independently reads the ZIP/DOCX with .NET, checks Chinese names, combined formatting and exact image bytes, and asserts notes unchanged. Four export/catalog tests cover missing media, immutable names, path restrictions, real dimensions and trash. Related native image-library flow passes. Desktop Word layout, all custom nodes, PDF export and batch UI are not claimed.

## REG-109 — Multiple selection has no action toolbar and card right-click has no menu

- User evidence: two selected cards have bounds only; original FlexNote shows a batch toolbar. Right-clicking a card does nothing.
- Source/cause: board.mjs passed19395 single-node toolbar but omitted14153 multiSelectionToolbar and90214.av node context callback/renderMenu. Original48626 wires all of these under FlowContext; Canvas10764 already supports the gestures. No replacement menu or gesture engine is needed.
- Fix: mount a NativeCanvas adapter inside the existing providers, use the complete14153 toolbar with original selected-node/bounds/tempCtx props and flow controls, and mount90214.av plus its portal lifecycle. Keep existing SQLite writer and right-drag behavior. Canvas background context menu is outside this fix.
- Tests: check-native-multiselect-context uses real Shift+click for two/three cards, batch fold/unfold and auto-height, right-click actions on distinct cards, blank right-drag pan, SQLite reads and normal restart. The same test against HEAD before the fix fails because the multi-selection toolbar is absent. Related single-toolbar subset and overlay-stability guard REG-107; no full suite rerun. Newly visible batch grouping/export actions are not certified by this test; independent editor/mindmap and PDF export remain outside this change.

## REG-110 — Grouping persists relative offsets as world positions and loses its container

- Actual baseline24272fc: selecting four cards and pressing native14153 Group moved i0 from world(100,200) to(40,40). The new container was at(60,160). The SQLite adapter interpreted native parent-relative updates as world coordinates; createSection was not handled/persisted. This was a missing integration boundary, not CanvasKit rendering.
- Source: native14153 keeps world positions while assigning parents, then persists createSection plus relative batch updates;19281 converts section records;99665 subtracts parent positions for drag saves;24487 ungroups without moving children.
- Fix: retain these complete native controls and drag writer; adapt SQLite section catalog and world-position hydration. Persist the container plus initial child memberships in one commit; hydrate groups along with cards on startup/board switch/attachment insertion. Save group titles and handle native ungroup/delete-section service. Validate board/parent/cycle constraints and prevent deletion with remaining members. No formal FlexNote data or private source factories changed.
- Tests: check-native-groups fails before the fix at exact world-position comparison, passes actual four-card group/name/drag, full SQLite graph after restart, native ungroup with unchanged world positions, and second restart. original-sections tests cover nested projection, orphan compatibility without mutating saved data, atomic rollback, cross-board/cycle/missing-parent/deletion rejection. Related database/persistence, native multi-selection/context, single-toolbar subset and connection-cascade tests pass; no full suite/performance/PDF-export rerun.
- Legacy limitation: an old child may reference a container never persisted. Render it ungrouped at its retained offsets without rewriting the database or inventing the lost origin. Earlier position loss cannot be precisely reversed without a prior backup or still-live original scene; nested group UI/mixed media grouping are not claimed as comprehensively validated.

## REG-111 — Blank titlebar areas cannot move the native Windows window

- User evidence: blank space after the top-left navigation controls and after the history tabs does not drag the window.
- Source: native23733 uses59678.noDrag for interactive controls and the intrinsic-width history-tab strip. InkBridge's compact-shell.css also marked the full fixed-width navigation container and flex-filling history host no-drag, subtracting both blank areas from the native titlebar region.
- Fix: remove the two oversized exclusions, keep no-drag on the actual navigation group, buttons and native history strip. Retain Electron's existing hidden titlebar/Windows overlay; no custom pointer-based window mover.
- Test: check-titlebar-drag.cjs launches an isolated Windows Electron window and calls native WM_NCHITTEST at both blank areas and both controls. Before: [HTCLIENT,HTCLIENT,HTCLIENT,HTCLIENT]. After: [HTCAPTION,HTCAPTION,HTCLIENT,HTCLIENT]. Actual sidebar clicks toggle Redux and return the full sidebar width to Canvas, then restore it. This is native Windows hit-test evidence, not a physical-mouse drag measurement. No database/whiteboard tests rerun.
- Related historical check-compact-shell was run and fails its sidebar DOM toBeHidden assertion on both untouched HEAD CSS and the fix. Product inspection shows the native1201 sidebar keeps its child mounted while clipping a zero-width container; the new test verifies actual Canvas x260->0->260. The historical assertion is retained unchanged and its failure is not counted as a pass.

## REG-112 — Backlinks query passes but reference navigation and live panel integration are incomplete

- Corrected source finding: native48626 clickMention is itself empty;6827 standalone clicks and64744.nq document pointerup own the actual click chain. An empty FlowContext callback alone was not evidence of a missing click handler.
- Baseline real UI: same-board target reference opens a modal instead of focusing the offscreen target. The isolated host URL is '/', while the native handler checks window.location.pathname for '/flow'. Whiteboard/group references need window.router, and metadata membership chips dispatch23407.fitviewObjectParam with no host consumer.
- Fix: retain native64744/6827/34060/89174 behavior, expose the owned router pathname/window.router, consume the original focus DTO using native selection/fitView after the requested board is active, and refresh the native backlinks read after successful changed COMMIT ACK. Search DTOs now include explicit Whiteboard/File type fields and NodeState $.blockId; AST scan includes image caption.editorState roots as original background2205 does. Include actual section membership and file/group/board self records.
- Files: original-connections/search adapters, board/router boundary, four recorded native integration patches. Raw File references use the existing native pointerup chain through a limited CAS-ID IPC: verify registration, hash and workspace path before shell.openPath. No arbitrary renderer path and no OS protocol registration.
- Tests: check-native-backlinks drives real [[ insertion, hover, same-board focus, target-to-source backlink row, unlink/reinsert, rename, return reference, cross-board selection plus viewport center, and restart. check-native-block-links verifies NodeState block search, actual insertion, blockId modal and restart. check-native-reference-types verifies image/PDF/whiteboard/File selection, decoded CAS image/native PDF Canvas, board navigation, reverse data, full AST restart and exact attachment hashes. OS file-viewer launch is intercepted only at shell.openPath in that test; real external viewer rendering is not claimed. Four original-backlinks unit tests cover caption traversal, duplicate placement semantics, trash/restore, block search and corrupted/path-invalid CAS rejection.
- Boundaries: current schema has text/image/PDF/boards/groups/files. Mindmap, daily-note and highlight source models are not implemented and are not called accepted backlink types. Mounted-panel refresh has an ACK-event integration; the UI tests certify refresh on reopen after actual source edits, not simultaneous editing in independent Windows processes. No full suite, OneDrive or PDF export tests.

## REG-113 — Group refactor removed a geometry helper still used after real editor changes

- The new backlink flow caught ReferenceError: persistGeometry is not defined after typing. f4aa076 removed the helper from the drag path but acceptContentDocument still called it for editor-measured geometry. Prior group-only tests did not type in a grouped card.
- Restore the editor geometry boundary with world-to-parent-relative conversion. Keep native99665 as the drag writer. Extend check-native-groups with actual grouped-card text entry, Ctrl+S, SQLite latest-content assertion and no position change before existing drag/ungroup/two-restart checks. Backlink tests also require no renderer errors after typing. Both pass; unrelated tests were not rerun.

## REG-114 — Independent editor windows must not close before native edits and SQLite ACK

- Baseline fe67b00 deliberately rejects openNoteCardWindow. Gemini b5fd5bc creates a BrowserWindow but ignores flush errors on close, closes the shared DB before child flush completion, and treats undefined coordinator.dirty as clean. Its tests stage data without actually typing in Lexical.
- Retain native32573 window identity/size behavior and complete75000/73866 editor. Own window manager binds child IPC to its note, routes all content writes through the existing main writer with per-content expected revision, and checks live main drafts before applying child documents. Compare the actual saved document before ACK; don't let an unrelated later revision stand in for the child's version. Re-read notifications after any in-flight ACK.
- Child close and parent shutdown await real editor reads, composition completion, native async attachment insertion and COMMIT. Failures retain windows/drafts; retries do not duplicate unchanged versions. Parent shutdown is guarded against reentry; cancelled late flushes cannot refreeze the UI. Conflicts require a fsynced UUID recovery JSON before loading latest. No SQLite Schema/Canvas changes.
- Tests: check-standalone-windows real native menu, native handle, reuse, live Chinese text, bidirectional updates, no-op saves, immediate text close, native synthetic clipboard event followed by immediate close, exact CAS bytes, decoded image after restart, two different note windows, actual bold toolbar, RPC failure/conflict recovery and failed/successful parent close. Nine note-version/persistence unit tests plus native-backlinks and native-groups pass. Only related tests run.
- Limits: physical Windows IME is not certified (composition barrier simulated); Ctrl+B at a collapsed selection failed while the real bold toolbar works and remains tracked; all child metadata/export/custom-node workflows are not called complete. Full disposition and source hashes: inkbridge/docs/STANDALONE_WINDOW_ACCEPTANCE.md.

## REG-115 — History-tab Open in New Window silently falls through an empty IPC stub

- User screenshot is a whiteboard history tab, not a card action. Native23733 calls openStandaloneWindow with key/route/title; c4ac84d connected only openNoteCardWindow. has(service) was false and the preload fallback returned null. Real tab/menu click reproduces one window instead of two without an error. REG-114's card test did not cover this entry point.
- Follow background32573 generic standalone route/key reuse and retain the complete existing board renderer. Route flow to a real board BrowserWindow initialized to the requested board; route note-detail to the existing note window. Bind IPC to registered windows, reject external/unsupported routes explicitly, retain original core and own isolated profile.
- Child board operations go through the existing single main writer with per-record preconditions. Reflect accepted changes into writer editors before COMMIT; ACK advances only written baselines. Guard same-record conflicts, keep drafts, allow fsynced Recovery JSON before reload. SQL contract checks cover board attributes, separate instance attributes/geometry and beginId/endId cascade. A deterministic failing unit case also caught false conflicts from auto-height-only measurements; allow only that derived-field case, retaining barriers for moves/manual sizes/text.
- Tests: check-board-windows uses the exact native tab menu, native handle, correct board, reuse, real typing/drag/create, independent parent navigation, same-note conflict and recovery, immediate close and restart. Existing standalone-card and 18 shell cases pass; 17 related unit tests pass. Only relevant suites run. See inkbridge/docs/BOARD_WINDOW_ACCEPTANCE.md for source identity, evidence boundaries and usage.

## REG-116 — Scrolled history tabs cover blank native caption space outside their DOM clip

- User reports the left titlebar blank cannot drag again. REG-111's single-tab native hit-test still passes. With18 tabs scrolled to the last, native no-drag descendants span x=-2510..838 despite DOM overflow clipping; blank x225 returns HTCLIENT instead of HTCAPTION. Maximized variant also reproduces.
- Keep native23733 controls and existing CSS. Define one native caption rectangle only in measured unused navigation space after the scroll subtree, update with ResizeObserver, keep pointer-events:none and dispose on unmount. No custom mouse-based window mover. Failed CSS experiments are removed.
- Unchanged REG-111 four-hit/button test passes. New check-titlebar-many-tabs passes normal/maximized native hit-tests and real Windows mouse drag with changed window bounds. Tests retain controls as HTCLIENT and actual sidebar interaction. Details: inkbridge/docs/WINDOW_DRAG_PDF_DROP_FIX.md.

## REG-117 — Native canvas wrapper omits the original external file-drop handlers

- Source48626 wires97101.y handleDrop/handleDragOver to10764. InkBridge NativeCanvas omitted both; trusted real-path PDF dragover was not prevented and no drop/PDF reached the workspace.
- Mount complete native97101 hook under existing providers, wire both callbacks, track drop in existing flush barrier and add required getAllFiles DTO. Keep native path lookup/layout/PDF creation and existing CAS/SQLite services; do not replace with invented PDF geometry or BLOB storage.
- check-pdf-drop passes trusted path/drop/copy handling, one PDF, exact CAS bytes, SQLite placement, actual native three-page reader and restart in both primary and extra board windows. Existing check-native-pdf picker/page/sidebar/restart flow passes. Not a physical Explorer-drag certification or all-file-format/PDF-export claim; only related tests run.

## REG-118 — Double-click creates literal 新卡片 content requiring Backspace before typing

- Native19281.newNoteCard defaults to an empty title and newEmptyEditorContent (empty h1). Original48626/94700 creates that blank card, selects it and dispatches canvaskit-open-node-editor. InkBridge addCard instead defaulted/passed literal 新卡片 into noteDocument, which inserts an actual heading. The new real double-click test fails before the fix with body 新卡片 rather than empty.
- Remove the default/passed label, reuse the complete native empty-document factory when no content is provided, then select and dispatch the original editor-open event after the next frame. Let native10764 build the editorConfig and native34883 autofocus; setting only editingNodeId is insufficient. Explicit user-provided title/body and all existing notes are preserved; no data migration or bulk deletion.
- check-empty-new-card passes exact native empty AST, actual visible/focused editor immediately after double-click, typing Chinese without Backspace or select-all, awaited SQLite latest title/body and normal restart. Related check-board-windows validates new-card creation alongside existing extra-window edit/close/conflict flows. No unrelated or full-suite rerun.

## REG-119 — Exchange folder settings must wait for commits without freezing editing windows

- New InkBridge-owned Settings → 儲存與同步 stores only a per-profile exchange path. Existing close flush intentionally makes renderers inert; reusing it unchanged for settings would leave open windows frozen. Add an explicit freeze:false branch while preserving the default close barrier.
- Native folder chooser, sender-bound IPC, canonical non-overlapping folder checks, UUID read/write probe with cleanup and fsynced atomic settings replacement. Apply waits for actual main/child editor flush and SQLite ACK; failure keeps previous settings. No database or attachment migration, snapshot creation or upload-state claim.
- storage-settings.test.cjs covers invalid/overlapping paths, prior-setting retention, probe cleanup and corrupt configuration. Real Electron check-storage-settings covers browse cancellation, read/write probe, injected failed flush, main/independent-note latest text, continued usability, local-folder opener and restart. Existing check-standalone-windows and check-board-windows cover related close/conflict lifecycle; no full-suite rerun.

## REG-120 — Snapshot publication and workspace loading must preserve live edits and independent branches

- Adapt our snapshot prototype to InkBridge's own single DB: await all editors/SQLite ACK; serialize VACUUM INTO in DB Worker; read attachment inventory from that exact backup. UUID snapshots, SHA256 CAS, manifest-last publication, local parent state, no latest pointer or mtime choice. Ctrl+S, save, 600000ms timer and normal close share a non-reentrant coordinator. Errors stay visible; previous snapshots remain untouched.
- Settings can rescan all workspace snapshots, validate complete DB/assets and classify current/newer/ancestor/branch/unknown ancestry/incomplete data. Load first saves current edits, stages and revalidates locally, freezes/closes SQLite, switches Workspace/files and restarts. Durable restore journal restores incomplete switches before DB open; old directories/state remain in Restore-UUID/previous. File paths and IDs are validated; no original data or Schema changes.
- Real Electron check-storage-settings proves main/child latest text in actual snapshot, no-op, close supplement, scan, cancelled load, old-version restore followed by new launch, newer version retained. Test dialogs and relaunch boundary intercepted. Unit integration uses two independent local SQLite DBs branching from V1, checks graph/CAS restore, interruption at four swap points and startup recovery, missing asset arrival, no duplicate assets. Timer uses controlled clock, not a ten-minute real-time soak. Related independent-note/board close/conflict flows pass. Physical two-PC OneDrive transfer/automatic relaunch and large workspace timing remain unverified; see inkbridge/docs/WORKSPACE_SNAPSHOTS.md.

## REG-121 — Source launcher is not a usable portable delivery for a second Windows PC

- Source .bat requires Node/npm and locally prepared renderer/vendor resources; the older private packager omits src/renderer/index.html required by the current host. Do not tell users to copy an incomplete source launcher.
- Explicit portable allowlist includes native Electron runtime, current host/core/renderer files, complete existing renderer registry and static vendor assets, with no developer package installation. Real .bat selects fixed per-machine LOCALAPPDATA/InkBridge; source desktop profile remains unchanged. No formal profiles, accounts, databases or attachments are packaged, and no binary/ASAR is modified. Updating the application directory leaves local data independent.
- check-portable verifies ZIP output hashes, real BAT with Node absent from PATH, Chinese/space extraction path, real native editor typing/SQLite ACK, close/reopen and program-folder change. Uses isolated TEMP AppData; existing rejected-profile startup regression passes. Initial failure was the test harness CMD path quoting; fixed by using cwd + unquoted simple BAT name, not by skipping BAT execution. Physical second-PC/OneDrive transmission remains user-side validation, not claimed as already tested.

## REG-122 — Restart never discovers remote snapshots and local revision is confused with snapshot count

- The previous version scanned only after a manual settings action. Reopening a local DB did not inspect exchange data; users interpreted the local revision footer as synchronized versions. Keep single-local-writer safety, but initiate one verified scan after primary renderer/editor setup, not in every extra window.
- Use existing scan/restore boundaries plus a pure DAG recommendation: only a single known descendant tip gets an explicit save-and-load action. Multiple tips, independent branches, unknown ancestry and foreign workspaces require selection. Incomplete/corrupt downloads are not load candidates; retry after arrival. Current/ancestor-only and unconfigured cases stay quiet with no loading-banner flash. No silent restore, timestamp/global-revision winner, periodic OneDrive polling or account service.
- Footer now pairs local committed revision with last successful snapshot revision/UUID; successful main/child/timer snapshot publication broadcasts the existing result to open windows. Settings, scan rows and native load confirmation show the stored revision; UUID/parent remain authoritative and numbers are not cross-device order.
- startup-snapshot-status tests 4 cases; check-startup-snapshots actually starts A/B/C fixtures, verifies no pre-confirm overwrite, cancellation, confirmed restore/reopen, missing DB then arrival, sibling choices, review list and footer. Related check-storage-settings save/close/restore flow passes. New package includes both added modules through existing allowlist; no formal notes/settings modified. OneDrive package delivery and actual cross-device transmission remain distinct.

## REG-123 — Seamless relay requires pre-editor gating, stable binding and no system-generated forks

- User explicitly replaces daily manual selection/relaunch with automatic single-descendant load in the same windows. Scan before editable hydration; remember one-time workspace binding; preserve different initial workspaces. File/focus/resume/30s checks use lightweight metadata, then fully verify only the chosen candidate. Missing files wait/retry with explicit offline entry; irrelevant incomplete history does not block.
- Single queue, all-editor pause/flush/commit barriers, Worker replacement through stable facade, immutable preload epoch and sender-bound replies prevent late writes. Same native windows reload with device-local view/active-board state; deleted objects become tombstones. Shared CAS is filled, not replaced. Durable journal rolls back failures. Offline Outbox retains/retries UUID and ancestry, rather than blocking close only because OneDrive is unavailable.
- Viewport was committing putBoard on every pan/zoom; native reads also created a default favorites group and time-only card metadata. Keep view/device state local, materialize default favorites only on an actual user action, and suppress time-only/read-only history writes. Native favorites test now creates its own card fixture; empty installs intentionally no longer create demonstration notes.
- check-seamless-sync and check-sync-entry pass actual A/B fixtures, pre-hydration wait/arrival, one-time join retaining original snapshot, in-place same-HWND multiwindow refresh, device view isolation/preservation and real conflict protection. Related independent-note/board/favorites flows pass. Save conflict is an expected persistent operation notification, not an unexpected renderer crash; no tests skipped or broad suite run.

## REG-124 — Portable program updates require verified delta and rollback outside the running program

- Add explicit build identity, pinned RSA-3072/SHA256 public key, signed immutable descriptors, delta ZIP/new/changed/deleted paths and monotonic release sequence. Private publisher key stays excluded locally; code updates target portable installations only, never the Git development tree or user data.
- Stage verified ZIP locally before closing; independent PowerShell helper waits for exit, journals each backup/replacement and requires a new-process build/DB/UI health ACK. Bad signature/base/path/duplicate/reparse is refused; failed startup rolls back. Stable launcher recovers interrupted transactions. UTF-8 and Windows PowerShell module environment are explicit; inherited PS7 PSModulePath and open stdin caused the initial test stall, not SQLite or OneDrive.
- program-updates.test.cjs passes actual PowerShell Stage/Apply and failed-health rollback with isolated fixtures; cryptographic tamper and unsafe paths are rejected. Additional actual Electron portable update acceptance and delivery evidence are recorded in inkbridge/docs/SEAMLESS_SYNC_AND_UPDATES.md as completed, not inferred from this fixture alone.
- Actual Electron acceptance exposed Windows launcher-job termination of direct child helpers. Dispatch through the Windows process broker with hidden startup, wait for helper-started ACK, and explicitly carry LOCALAPPDATA in the plan. On failed handoff the app resumes; duplicate clicks share one update operation. Add actual GUI-button update/restart/latest-text/health evidence, plus locked-file rollback and missing-ZIP/base rejection. Keep the publisher private key out of all deliveries.

## REG-125 — New normal connections fall back to orthogonal instead of the requested curve

- User requires the middle native shape option (bezier) for new links. Existing saved links and manual shape edits must remain intact.
- Original48626 supplies connectionDefaults to Canvas10764; InkBridge omitted it. Actual endpoint dragging produced orthogonal in SQLite and failed the new assertion before the fix.
- Restore the original parent prop contract, pin new normal links to bezier, retain native color/width/follow-path defaults and the actual toolbar/converter/persistence chain.
- check-native-connections passes real drag, Canvas and SQLite bezier values, manual straight shape saved through restart, subsequent new link still curved, and existing arrow/color/deletion/cascade assertions. No unrelated full suite. Source hashes and scope in inkbridge/docs/CURVED_CONNECTION_DEFAULT.md.

## REG-126 — Save lamp must distinguish local commits, unpublished Outbox and verified exchange publication

- User requests a bottom-left red/green lamp and no recurring save-success toast; retain background supplementation, Ctrl+S, ten-minute and normal-close triggers. Cloud upload completion is not observable here.
- Durable local head revision alone does not prove exchange publication. Check the current head's published receipt or verified adoption plus local exchange DB/Manifest availability; local revision must match captured revision. Unpublished Outbox remains red.
- Main/child input and composition mark editing immediately through sender/epoch checked IPC. Local ACK never turns un-snapshotted changes green. Capture editing sequence before a snapshot flush and clear only unchanged sequences; late edits remain red. Discard sender state when its document navigates or window is destroyed.
- check-save-indicator passes real typing, local ACK still red, manual snapshot green, child editing marks parent red, missing exchange retains red local Outbox, retry green, and absent save-success notification. sync-outbox verifies publication false offline and true only after real publication. No unrelated full suite or cleanup policy changes.
- Added an actual normal-close assertion: the initial candidate broadcast to a destroyed WebContents during window teardown. Skip broadcasts while closing and check WebContents lifetime, so no main-process error modal interrupts close. This failure was found only in isolated pre-delivery tests; do not call an assertion log complete before process exit succeeds.

## REG-127 — Footer controls diverge from the native menu, sizing and backup tooltip

- User explicitly removes visible save, local/snapshot revisions and saved text; keeps a dot with backup-time hover, adds installed software version and requests native settings sizing/trash placement.
- Native78507 puts trash in its user/application menu; footer icon hit targets are 28px with 14px settings glyph and native58432 tooltip. Adapt account entry to InkBridge version menu without mounting excluded login/cloud services. Keep existing real settings/trash routes and internal hidden lifecycle hooks.
- check-save-indicator passes actual hover/date, 28px bounds, current package version, no lamp text/legacy footer controls, real settings dialog and menu-to-trash navigation, plus the related multiwindow save/offline/normal-close flow. Screenshot personally inspected; see inkbridge/docs/SIDEBAR_FOOTER.md.

## REG-128 — Settings shell must preserve native layout, focus and real handlers across tabs

- User requests the native Settings frame and exactly editor/custom UI/shortcuts/local backup/attachments/about; current storage controls belong to local backup. Keep unimplemented categories as explicit frames, not fake controls.
- Use native78507.iO Modal93/96211 and vertical Tabs71521/2692 within the existing provider; preserve existing storage fields and IPC via stable mounted DOM sections. Keep native settingPanelOpen state and move focus into the actual dialog, restoring focus after asynchronous operations.
- Initial candidates exposed ModalContent id override, nav width:100% squeezing the panel, and focus remaining on the footer so Esc never reached the modal. Product contracts were fixed; expectations retained. check-settings-frame verifies readable panel width, native dimensions, real name/check/backup/scan actions, values across tabs and Esc. Screenshots inspected; no unrelated full suite.
# REG-129 — New card height limits and original-size board image paste

- User behavior: new text cards grow only to the configurable world-pixel cap; overflow scrolls internally. A native selection-toolbar reset restores this rule without changing width/content. Explicit auto height can expand the full document; existing manually sized placements are preserved.
- Source: original94700 image-size helper capped at600×800; original19281 defaults auto height; native59745 toolbar and66597 bounds. Keep complete native paste/editor/scroll/service paths, adapt policy at the owned boundary.
- Fix: original-size image placements; local editor setting (default832), explicit managed-placement marker; content-identity measurement cache key; clear isFixedHeight when returning to explicit auto height. Do not migrate all old placements.
- Tests: check-card-height (real100-paragraph clipboard paste, actual scroll, real reset/auto-height buttons,1200×900 image,SQLite/restart), check-empty-new-card, check-card-toolbar-menu, check-settings-frame, check-real-image-paste. Manual1100px sizing is service-boundary coverage, not a physical resize-handle claim.
- Historical test correction: real-image-paste now creates its own note fixture rather than relying on removed demo notes (REG-097); expectations retained. No unrelated full-suite run.

## REG-130 — Native drawing, mindmaps and blank-canvas menu require complete parent and persistence integration

- Trigger: drawing/mindmap creation buttons were gated off; initialDrawingStrokes=[] erased native hydration; blank Canvas onContextMenu was unbound. Mindmap SQLite data alone did not update the displayed text.
- Fix: enable original48626 entry points, retain10764/64744/49871 gestures and tools, extract original parent mindmap callbacks using AST; map four new catalogs through existingSQLite and shared-window guards; register live Lexical mindmap updates. Connect original90214/31167 blank menu, keeping right-drag suppression and explicit capability exclusions.
- Preservation: placement removal retains reusable tree content; partial node updates merge; general connection hydration preserves native tree edges; switching boards restores the corresponding strokes and layout.
- Tests: check-drawing-mindmap-menu (real pen/highlighter/eraser, note/menu/toolbar creation, typing,Tab/Enter,Canvas text,root drag/fold,placement remove,board isolation/restart); check-native-multiselect-context before/after; check-native-connections; database/workspace-window-sync and drawing-mindmap unit contracts. No unrelated full-suite run.
- Evidence boundary: PRD root folding/Enter behavior differed from actual sources; expectations follow the original source. Import, cross-tree detach/merge, global undo and hardware pen pressure remain uncertified; no claims based solely on DOM presence.

## REG-131 — Mindmap appearance must share measurement, branch anchors and editor marker offsets

- User-directed change: replace ordinary boxed topics and long empty spans with underline branches and compact curved joins; add independent leading markers. Root remains distinct. Keep native editing/layout/gesture behavior.
- Fix: an own-source decorator on53861/81958 and rebuild hooks in91413/10764/5043; use identical measured widths for layout and drawing, reserve marker slots in editor overlays, relayout on committed text, store optional map/node appearance fields in existing SQLite catalogs. Keep original color conversion and explicit user colors.
- Tests: check-mindmap-appearance uses isolated SQLite, native left/both-side layout, real marker/style controls, marked text input, inheritance and restart; check-drawing-mindmap-menu guards REG-130; marker and catalog unit tests3 passed; check-native-connections passed after explicitly reselecting its edge through the canvas following Escape (native Escape can clear selection; persistence expectations retained).
- Evidence: own implementation/source notes in inkbridge/docs/MINDMAP_APPEARANCE.md. XMind static resources read only; full analysis hit unrelated native-keymap integrity mismatch. No claim of complete XMind parity, physical IME verification, or long-duration WASM profiling. No formal user data touched.

## REG-132 — Mindmap Delete must retain a usable selection and arrows must stay inside the map

- Trigger: native10764 cleared selection before onNodesDelete; the SQLite adapter never chose a survivor. Arrow fallback searched all canvas objects, allowing unexpected jumps to unrelated cards.
- Confirmed reference: installedXMind23.07 renderer/2907 df/ka/Ya structural navigation then aligned geometry, bR/OR deletion selection previous sibling then next then parent; source identity and limitations in inkbridge/docs/MINDMAP_KEYBOARD.md.
- Fix: own candidate helper invoked at the native AST call boundary; retain native editing and viewport reveal. Compute delete continuation from the old tree, apply only after SQLiteACK/hydrate and on the same board without replacing a newer surviving selection. Preserve native input exclusions and explicitly ignore composing/229 events.
- Tests: check-mindmap-keyboard fails on baseline (empty selection after deletingb), passes with real mouse/keys on right/left/dual maps, subtree removal, previous/next/parent fallback, Tab continuation, textDelete, composing event and restart. Unit3 plus relatedcatalog/appearance3 passed; check-drawing-mindmap-menu and check-mindmap-appearance passed. No full-suite rerun; physicalIME and originalXMind runtime not claimed.

## REG-133 — Nested whiteboards need native parent UI, catalog hydration and removable references

- Trigger: whiteboard creation/reference tools were gated, the native toolbar parent omitted its chooser, sidebar hydration included only folder refs and scene hydration had no Whiteboard nodes. SQLite also rejected deleting whiteboard-instance catalog rows.
- Fix: reuse48626/31167/19281/74582/83552 parent UI, placement, picker, tree and Drawer; normalize toolbar conditional at the full AST expression so old UI-only branches do not shadow new children. Feed all live references; persist movement/deletion and validate missing targets/cycles before writes. Removing a placement preserves its independent board.
- Preview: retain original10764/50852 CanvasKit capture/resize/release flow and33552-compatible file lookup, store preview via existing SHA256 CAS; projection-only background leaves actual board backgrounds intact. Update on leaving a referenced board.
- Tests: check-nested-whiteboards real create, expand child, rename, drag, enter, cycle rejection, content/CAS preview, restart, remove/reference existing and toolbar picker; check-board-dashboard retains original delete/restore assertions via the current footer menu;18 related SQLite/window/cycle unit tests passed. Shared drawing/mindmap toolbar regression passed. No unrelated full suite or cross-device performance claim.

## REG-134 — Newly placed child boards stay hidden under collapsed grouped parents

- Repro: ESS folder contains Perth via referenceperth-placement; createchild on Perth. SQLite and canvas contain the child but sidebar remains collapsed. Previous REG-133 manually clickedExpand and missed immediate visibility.
- Source: native74582 uses the placementID for grouped-board expansion, boardID for unattached roots;17070.lH and58614.yx are its existing expansion/state-storage contracts. No replacement treeUI.
- Fix: on successful creation, add the parentboard, its referenceIDs and ancestorfolders to the existing native expansion set. At startup reveal the active parent's already stored children once; ordinary refreshes preserve intentional manual collapse. No notebook data migration or production database edit.
- Tests: check-nested-sidebar-reveal fails before fix with missing細節; after fix real groupedsidebar shows it immediately, nativeCollapse/Expand and refresh/restart pass. check-nested-whiteboards now asserts visibility without manualExpand and retains all create/drag/reference/delete/preview/restart checks. Two related unit tests validate cycle prevention and expansion identities; no unrelated suite.

## REG-135 — Board overview and a board must not share sidebar selection; text/shape controls need persistence

- Evidence: user screenshot shows bothboard andPerth selected; original-shell forcedboard for every non-library page and homeSelected retained oldwhiteboardId. Native48626 text/shape controls were gated and text-element SQLite/scene mapping absent.
- Fix: choose overview only on its home route; clear stalequery on home navigation. Retain native48626/19281/34883/73866/99665/94700 tools, geometry, editor, drag/delete; add owntext-element catalog adapter and window projection. Dynamic scene includes text/shape through existingextraNodes.
- Tests: check-text-shape-tools real two-way sidebar selection, nativeT andshape creation, text input, shape text, movement, style boundary,SQLite/restart anddelete. Two unit tests cover no-op,invalid rollback andmulti-window stale writes. Related childsidebar anddrawing/mindmap tests passed; no unrelated full-suite run. PhysicalIME/allstyle-options/connections/globalUndo not certified by this test.

## REG-137 — Native canvas clipboard and undo require the full application entry and committed storage boundary

- Scope: InkBridge native host/board/shell, clipboard/history adapters and text/connection batch services. REG-136 belongs to the separate PicPick project.
- Evidence: the original `_app` Ctrl+C hook was not mounted; flow-context snapshot callbacks were empty; undo UI was disabled. Existing native paste needed text/shape, reference and connection batches. Keyboard Delete delegated without a snapshot in the ported parent; async native deletion was outside the close/undo barrier.
- Fix: retain native64744/34147/63268/23407/94700 clipboard chain and23/66963/37883 per-board stacks; expose missing entry, await full paste/delete lifecycle, insert edges after endpoints, adapt new mindmap roots to native placement format, and restore board-scoped records in one SQLite transaction. A rejected restore retains old data/stacks; content/CAS files survive placement undo. Switch boards before rendering a fresh native route context; preserve rename parameters. Reassert committed new text/shape nodes after intervening group hydration.
- Tests: maintained card-toolbar clipboard baseline; check-clipboard-history real keys/clipboard, two-card/edge cloning, move/delete/paste undo and redo, Lexical text C/V/Z, cross-board scope, group members, shape copy and normal restart. check-real-image-paste adds image-placement C/V/Z/redo and retained SHA-256 CAS bytes to existing image/editor/restart checks. check-canvas-undo-kinds covers actual pen and mindmap root copy/delete restoration. Three related SQLite/text-element tests cover hierarchy, cascades, failure rollback and unrelated-board preservation. No unrelated complete suite.
- Boundary: original generic paste has no independent mindmap-child subtree contract; report that case rather than create unsaved nodes. Whole map roots reuse content identity. Pen toolbar duplication remains native; a new pen or cross-window structured-canvas clipboard format is outside this change. Undo history remains session-local, capped at30 and reset on board/external-graph changes.

## REG-138 — Native editor backports must preserve save timing and finish Canvas resource cleanup

- Reference: FlexNote1.1.69 Flow34883 immediately forwards mindmap changes; normal note throttling remains300ms. Canvas10764 independently guards its sixteen owned resource releases. Full selected callback/parent/teardown chains and hashes were compared with the unmodified1.1.65 baseline before editing; no wholesale editor-bundle replacement.
- Repro on baseline2c99252: the second mindmap callback inside300ms is deferred, changing node type retains the old callback policy, and an exception from the second resource release prevents subsequent cleanup. Ordinary-card scheduling and normal teardown assertions pass.
- Fix: source-identity/AST-guarded own patch retains complete native components and existing InkBridge onEditorReady/SQLite/layout bridges. Notify mindmap parent immediately with reactive node-type dependency; catch/log each existing delete/clear independently in its existing order. Surface disposal and final host callback retain the original contract.
- Tests: editor-169-port6/6 callback/disabled/trailing/idempotence/identity/fault tests; check-editor-169 real Electron/Lexical edits and Ctrl+S, SQLite no-op save/restart, actual mounted Canvas teardown with a deliberate engine-release exception; historical mindmap-keyboard and mindmap-appearance pass before/after. No unrelated suite. PhysicalIME and performance gains are not claimed. Details: inkbridge/docs/FLEXNOTE_169_EDITOR_PORT.md.

## REG-139 — Native Tabs/Callout need complete node, renderer, style and save contracts

- Source:1.1.69 editor28988 complete Tabs/Callout plugins and options,94595/7957,80944/75098,55927/71560 plus their new helper APIs,27283 Markdown and native CSS/i18n. Retain old73866 editor and41570 singleton. Existing0.5.13 native slash has noTabs entry; UI presence alone cannot certify the new data.
- Compatibility: original panel type tab collides with existing literalTabNode; namespace only the new panel and native parser. Reuse existing blockId/linked NodeState definitions. Keep old content and source backups; reject changed source identities and local component edits.
- Confirmed port defect: title Enter retains a managed input's DOM focus, so subsequent text enters the title. Old/new source selection guards match. Blur input before the existing selection handoff, preserving composing exclusion; actual Enter-to-body test passes. No original runtime claim.
- Migration: use native detached-title transform. Opening alone must not create a shared revision; actual changes persist the migrated JSON without duplicated title or lost body.
- Tests: generation6 and editor lifecycle6 pass; check-content-blocks real slash, create/switch/rename/icon/delete/drag, literalTab preservation, title/body/type/icon, CommitACK, normal restart, legacy migration, independent edit window and native Callout Markdown; related editor169, original exports, real image paste. No full unrelated suite. Details: inkbridge/docs/TABS_CALLOUT_PORT.md.

## REG-140 — Standalone native sharing must preserve nested routes and enforce read-only boundaries

- Source-first: confirmed native share78178/67259 and main create-share/attachment registration chain in1.1.69; reuse complete current92570/48626 reader plus53754 nestedShareMap/history, existing1.1.69 Tabs/Callout port. Only replace server/account publishing with own SQLite/CAS/static boundary.
- Repro: at a non-root hosting path, original absolute PDF worker/font/CSS paths fail. Native Delete still reaches deleteNodes in read-only mode; native PDF attempts SQLite page/view writes and desktop preview capture. UI existence and JSON-only checks missed these paths.
- Fix only the generated web variant: relative packaged assets, local JSON getShareFlow with native DTO, native image gallery host, gate deletion/Undo/drop and PDF writes/preview by existing read-only/desktop conditions. Keep desktop renderer unchanged. Validate CAS and atomically publish unique packages after all-window flush/Commit ACK; include selected subtree, exclude unrelated workspace/profile/history/settings.
- Tests: web-share-data5/5 and filesystem export1/1; actual Chrome pan/zoom, second tab/callout, typing/Delete no mutation, image decode/gallery, PDF page3, root-child-grandchild navigation/reload/back/breadcrumb/direct URL and rejection of unpublished board; zero external/API/write requests. Real Electron export button includes latest unflushed Chinese text in actual SQLite/export. Historical content-blocks and nested-whiteboards pass; no unrelated suite. See inkbridge/docs/READ_ONLY_WEB_SHARE.md for source hashes, repeatable commands and evidence limits.

## REG-141 — Native sharing needs scoped descendants, stable publication and streamed media

- User changed REG-140 entry/scope explicitly: use complete original46979/78178 share modal, root-only initial selection, offline export under More. The old top-right export button/result toast is removed; maintained check-desktop delegates the new real panel flow. Root/child/grand still must work when selected.
- New scope is graph identity based, finite for cycles/duplicates. Unselected child placements become generic placeholders without title, preview, body or assets. Omit generated whole-board previews that might expose unselected descendants. Preserve real user backgrounds.
- Confirmed integration defects: copied Electron safeStorage credentials cannot decrypt under another Profile; new async API returns result/shouldReEncrypt object, not a string. Provision against exact userData, unwrap result, pair other devices through the actual server. Never copy the key file or assume DOM presence is working authentication.
- Preserve native picture/bucket/visible queue for previews. Native zoom replays SkPicture without re-requesting a larger image; on settled camera, ask existing image queue for visible full-resolution buckets. Tests compare preview→zoom full and native gallery dimensions.
- Durable private captures after all-window Flush/CommitACK, outside-queue conversion/upload, stream512MiB PDF/CAS/snapshot/restore and Range responses. Actual8MiB multipart resume checks source/full R2 SHA-256; atomic current ETag rejects concurrent stale publishers. Disable/removal gates new reads and version-pinned assets.
- Tests: targeted30 pass/0 fail plus separate actual512MiB import/reader/restart and localworkerd512MiB upload; realCloudflare pairing/nativePublish+Update/fixedURL,512MiB resume/Range/disable/stale409; actualChrome Tabs/Callout/images/PDF3/child-grand/reload/back/breadcrumb/unpublished404. Actualcamera animation must settle before test coordinates, not a fake save delay. No unrelated suite. See inkbridge/docs/SHARING_RELEASE.md and NATIVE_SHARE_PANEL.md; portable and online big-PDF receipts are recorded separately.

## REG-142 — OneDrive launch entry must install locally and preserve updated program/data

- Delivery: the shared BAT/PS1/descriptor and unique full ZIP bootstrap a local Programs/InkBridge installation. SQLite and existing settings remain in separate LOCALAPPDATA/InkBridge. No runtime executes from the exchange directory; no repeated extraction or downgrade after signed updates.
- Observed test failure: PowerShell5 Expand-Archive failed while expanding the actual long/[locale] paths; provider-based movement also did not complete reliably in the isolated flow. Use verified single-root ZipArchive streams into a short private stage, then Directory.Move on the same local volume. Reject traversal, duplicate paths, symlinks, wrong ZIP hash and per-file hash mismatches; cleanup stays under the freshly created stage.
- Real ZIP/BAT test passes initial install, preserved note sentinel, existing installation without ZIP, later-update marker retention and bad-hash rejection. Actual signed0.5.14/0.5.15 deltas pass Stage to0.6.0 on isolated copies. No formal installation, database or unrelated full suite changed.
- Actual OneDrive BAT exposed inherited PowerShell7 PSModulePath breaking WindowsPowerShell5 Get-FileHash. Clear PSModulePath only in the launcher process, preserve failure exit status, and exercise first install through the real BAT with a deliberately invalid module path. Actual OneDrive NoLaunch verified the local program installation without opening notes.
