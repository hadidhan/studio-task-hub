# Graph Report - studio-task-hub  (2027-01-02)

## Corpus Check
- 20 files · ~111,403 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .gs 2, .bat 1)

## Summary
- 906 nodes · 2963 edges · 40 communities (31 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 108 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6a7dd50d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- brief.js
- workflow2.js
- cozy.js
- renderWeeklyTasks
- init
- getMarkets
- escapeHTML
- segarP
- bulk.test.js
- app.js
- URG
- usaiF
- omong
- taskStatus
- wfWireComments
- renderWorkflow
- RemixRig
- ke
- isiJ
- openUploadForm
- bulk.js
- luxia-web.js
- copyReport
- build_beta.py
- wfLinkSearch
- i18n.js
- draw
- applyChangeLocal
- saveChannels
- jadwalCocok
- compressForInline
- reportNotes
- segarkan
- libur.test.js
- sw.js
- server.test.js
- notes.test.js
- libur.js
- applyTheme

## God Nodes (most connected - your core abstractions)
1. `init()` - 94 edges
2. `syncToCloudIfConfigured()` - 44 edges
3. `escapeHTML()` - 44 edges
4. `cvRender()` - 40 edges
5. `cvSave()` - 33 edges
6. `showToast()` - 32 edges
7. `usaiF()` - 31 edges
8. `renderRoutinesAndSettings()` - 30 edges
9. `cvPush()` - 30 edges
10. `renderWeeklyTasks()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `targetL()` --indirect_call--> `targetVisible()`  [INFERRED]
  cozy.js → app.js
- `renderAll()` --indirect_call--> `cvRefreshIfOpen()`  [INFERRED]
  app.js → brief.js
- `draw()` --indirect_call--> `wfPersonName()`  [INFERRED]
  workflow2.js → app.js
- `wire()` --indirect_call--> `mentionPopClose()`  [INFERRED]
  workflow2.js → app.js

## Import Cycles
- None detected.

## Communities (40 total, 9 thin omitted)

### Community 0 - "brief.js"
Cohesion: 0.07
Nodes (129): closeBrief(), CV_COLORS, CV_TEMPLATES, CV_TYPE_LABEL, cvAction(), cvAddFiles(), cvAddFromPalette(), cvAll() (+121 more)

### Community 1 - "workflow2.js"
Cohesion: 0.10
Nodes (59): addCard(), alurOf(), bereskan(), briefChanged(), cardAct(), cardHTML(), catatAlur(), cfg() (+51 more)

### Community 2 - "cozy.js"
Cohesion: 0.05
Nodes (48): alurs(), anggota(), bacaW(), bagianD(), bukaBaris(), bukaKanvas(), bukaPil(), bukaTgl() (+40 more)

### Community 3 - "renderWeeklyTasks"
Cohesion: 0.09
Nodes (58): addDaysISO(), assigneeFields(), belongsTo(), calKpiDeadlines(), calTasksFor(), canEditItem(), canManageKpiTasks(), canViewItem() (+50 more)

### Community 4 - "init"
Cohesion: 0.10
Nodes (57): addMember(), addPasswordLog(), callSheets(), changeMyPassword(), checkReminders(), closeDrawer(), confirmInline(), createDefaultState() (+49 more)

### Community 5 - "getMarkets"
Cohesion: 0.08
Nodes (49): allowedGreetings(), assignableUsers(), autoGrow(), baseVars(), buildDiscordReportText(), buildMarketBlock(), buildMarketReport(), buildOrderReport() (+41 more)

### Community 6 - "escapeHTML"
Cohesion: 0.13
Nodes (41): applyVisibleOrder(), byOrder(), categoryOptions(), daysBetweenISO(), escapeHTML(), isCarried(), markDailyDone(), marketOptions() (+33 more)

### Community 7 - "segarP"
Cohesion: 0.10
Nodes (36): beresRv(), bukaRv(), cekDrive(), dariE(), formE(), formP(), gambarOrg(), gambarP() (+28 more)

### Community 8 - "bulk.test.js"
Cohesion: 0.14
Nodes (19): apply(), assert, before, cocok(), copies(), ctx, day(), errs() (+11 more)

### Community 9 - "app.js"
Cohesion: 0.04
Nodes (39): DEFAULT_ORDER_SERVICES, DEFAULT_REPORT_TEMPLATES, diffEntries(), enhancePasswordInputs(), FLOW_KEYS, GREETINGS, GREETINGS_BY_ROLE, hideReminder() (+31 more)

### Community 10 - "URG"
Cohesion: 0.13
Nodes (19): atur(), aturan(), beranda(), dalam(), intip(), isiBaris(), isiT(), kpi() (+11 more)

### Community 11 - "usaiF"
Cohesion: 0.09
Nodes (37): awan(), buangJ(), buangX(), copotX(), dambil(), dnaik(), formA(), formCfg() (+29 more)

### Community 12 - "omong"
Cohesion: 0.14
Nodes (31): buatUlang(), bukaC(), bukaKartu(), centangX(), daftar(), dash(), hapus(), hapusF() (+23 more)

### Community 13 - "taskStatus"
Cohesion: 0.43
Nodes (7): missedCountsInReport(), reportTaskMark(), reportTimePassed(), taskProgress(), taskStatus(), taskStatusBadgeHTML(), taskStatusMark()

### Community 14 - "wfWireComments"
Cohesion: 0.16
Nodes (23): checkMentions(), cmtFit(), commentHTML(), drawBellPanel(), fileTagToken(), mentionHTML(), mentionPick(), mentionPopClose() (+15 more)

### Community 15 - "renderWorkflow"
Cohesion: 0.13
Nodes (21): canManageBoard(), closeEntityModal(), deleteFromEntityModal(), fmtFileSize(), renderWorkflow(), wfCanEdit(), wfCardEl(), wfCommentsOf() (+13 more)

### Community 17 - "ke"
Cohesion: 0.15
Nodes (22): alih(), bersama(), bukaBuku(), bukaDash(), bukaProject(), bukaWaktu(), dekat(), isiJalan() (+14 more)

### Community 18 - "isiJ"
Cohesion: 0.40
Nodes (6): gambarJ(), isiE(), isiJ(), isiR(), jurnal(), segarJ()

### Community 19 - "openUploadForm"
Cohesion: 0.24
Nodes (16): driveIdOf(), fileToBase64(), getStorages(), hasSharedStorage(), openUploadForm(), pickStorage(), storageCall(), storageQuotaOf() (+8 more)

### Community 20 - "bulk.js"
Cohesion: 0.22
Nodes (13): apply(), check(), clearResult(), defaultsFor(), drawResult(), dropTask(), findTask(), parseScript() (+5 more)

### Community 21 - "luxia-web.js"
Cohesion: 0.22
Nodes (11): bilang(), colek(), decide(), draw(), frame(), gaze(), idle(), lepas() (+3 more)

### Community 22 - "copyReport"
Cohesion: 0.25
Nodes (9): channelFor(), copyReport(), copyText(), mentorWa(), openDiscordChannel(), renderChannelSettings(), teamChannels(), updateCopyLabels() (+1 more)

### Community 25 - "i18n.js"
Cohesion: 0.60
Nodes (4): tr(), translateEl(), translateText(), walk()

### Community 26 - "draw"
Cohesion: 0.70
Nodes (4): chart(), collect(), draw(), open()

### Community 27 - "applyChangeLocal"
Cohesion: 0.67
Nodes (3): applyChangeLocal(), reconcileInPlace(), replaceContents()

### Community 28 - "saveChannels"
Cohesion: 0.67
Nodes (3): isDiscordLink(), normalizeWa(), saveChannels()

### Community 32 - "segarkan"
Cohesion: 0.13
Nodes (18): cekHari(), dariBawah(), isiH(), isiMg(), isiTim(), isiW(), kirimW(), saring() (+10 more)

### Community 33 - "libur.test.js"
Cohesion: 0.18
Nodes (11): app, assert, baca(), buat(), fs, L, path, potong (+3 more)

### Community 36 - "server.test.js"
Cohesion: 0.18
Nodes (8): a, c, f, fs, g, j, K, st

### Community 37 - "notes.test.js"
Cohesion: 0.20
Nodes (7): assert, code, fs, path, { setTaskNote, reportNotes }, src, t

### Community 38 - "libur.js"
Cohesion: 0.33
Nodes (8): ambilLibur(), bacaLiburOnline(), hariLibur(), LIBUR_RESMI, liburDi(), liburOnline, rutinIkutLibur(), rutinJatuh()

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `renderAll()` connect `init` to `brief.js`, `cozy.js`, `renderWeeklyTasks`, `getMarkets`, `escapeHTML`, `app.js`, `wfWireComments`, `renderWorkflow`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `init()` (e.g. with `app.js` and `addMember()`) actually correct?**
  _`init()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Should `brief.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06857483601669648 - nodes in this community are weakly interconnected._
- **Why does `cvRefreshIfOpen()` connect `brief.js` to `init`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Should `workflow2.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10218579234972677 - nodes in this community are weakly interconnected._
- **Why does `closeBrief()` connect `brief.js` to `cozy.js`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Should `cozy.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05109126984126984 - nodes in this community are weakly interconnected._