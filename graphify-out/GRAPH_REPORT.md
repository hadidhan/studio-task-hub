# Graph Report - studio-task-hub  (2027-01-02)

## Corpus Check
- 18 files · ~110,024 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .gs 2, .bat 1)

## Summary
- 878 nodes · 2912 edges · 36 communities (27 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 108 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1fa3bc94`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- brief.js
- workflow2.js
- cozy.js
- renderWeeklyTasks
- renderRoutinesAndSettings
- getMarkets
- escapeHTML
- segarP
- bulk.test.js
- app.js
- segarkan
- usaiF
- omong
- renderDailyPokerStyle
- wfWireComments
- init
- RemixRig
- ke
- klikJ
- openUploadForm
- bulk.js
- luxia-web.js
- copyReport
- build_beta.py
- wfLinkWire
- i18n.js
- draw
- applyChangeLocal
- saveChannels
- jadwalCocok
- compressForInline
- reportNotes
- tickClock
- renderReminderSettings
- sw.js

## God Nodes (most connected - your core abstractions)
1. `init()` - 94 edges
2. `escapeHTML()` - 44 edges
3. `syncToCloudIfConfigured()` - 44 edges
4. `cvRender()` - 40 edges
5. `cvSave()` - 33 edges
6. `showToast()` - 32 edges
7. `cvPush()` - 30 edges
8. `usaiF()` - 30 edges
9. `renderRoutinesAndSettings()` - 30 edges
10. `renderWeeklyTasks()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `renderAll()` --indirect_call--> `cvRefreshIfOpen()`  [INFERRED]
  app.js → brief.js
- `draw()` --indirect_call--> `wfPersonName()`  [INFERRED]
  workflow2.js → app.js
- `wire()` --indirect_call--> `mentionPopClose()`  [INFERRED]
  workflow2.js → app.js
- `targetL()` --indirect_call--> `targetVisible()`  [INFERRED]
  cozy.js → app.js

## Import Cycles
- None detected.

## Communities (36 total, 9 thin omitted)

### Community 0 - "brief.js"
Cohesion: 0.07
Nodes (129): closeBrief(), CV_COLORS, CV_TEMPLATES, CV_TYPE_LABEL, cvAction(), cvAddFiles(), cvAddFromPalette(), cvAll() (+121 more)

### Community 1 - "workflow2.js"
Cohesion: 0.10
Nodes (59): addCard(), alurOf(), bereskan(), briefChanged(), cardAct(), cardHTML(), catatAlur(), cfg() (+51 more)

### Community 2 - "cozy.js"
Cohesion: 0.06
Nodes (39): alurs(), anggota(), bacaW(), bagianD(), bukaBaris(), bukaKanvas(), bukaPil(), bukaTgl() (+31 more)

### Community 3 - "renderWeeklyTasks"
Cohesion: 0.11
Nodes (53): addDaysISO(), calKpiDeadlines(), calTasksFor(), canEditItem(), canManageKpiTasks(), canViewItem(), carriedFromIds(), carryOverUnfinished() (+45 more)

### Community 4 - "renderRoutinesAndSettings"
Cohesion: 0.09
Nodes (47): addMember(), addPasswordLog(), autoGrow(), callSheets(), changeMyPassword(), confirmInline(), createDefaultState(), createEmptyState() (+39 more)

### Community 5 - "getMarkets"
Cohesion: 0.08
Nodes (43): allowedGreetings(), assignableUsers(), baseVars(), buildMarketBlock(), buildMarketReport(), canAccessMarket(), canEditMarket(), currentGreeting() (+35 more)

### Community 6 - "escapeHTML"
Cohesion: 0.13
Nodes (42): assigneeFields(), canManageBoard(), categoryOptions(), escapeHTML(), generateRoutinesForDate(), marketOptions(), openCardModal(), openDailyModal() (+34 more)

### Community 7 - "segarP"
Cohesion: 0.10
Nodes (42): beresRv(), buatUlang(), bukaRv(), cekDrive(), dariE(), formE(), formP(), gambarOrg() (+34 more)

### Community 8 - "bulk.test.js"
Cohesion: 0.06
Nodes (34): apply(), assert, before, cocok(), copies(), ctx, day(), errs() (+26 more)

### Community 9 - "app.js"
Cohesion: 0.06
Nodes (29): DEFAULT_ORDER_SERVICES, DEFAULT_REPORT_TEMPLATES, FLOW_KEYS, GREETINGS, GREETINGS_BY_ROLE, KPI_CATEGORIES, KPI_STATUS, kpiOpen (+21 more)

### Community 10 - "segarkan"
Cohesion: 0.08
Nodes (33): atur(), aturan(), awan(), beranda(), daftar(), dalam(), hapus(), intip() (+25 more)

### Community 11 - "usaiF"
Cohesion: 0.11
Nodes (30): buangJ(), buangX(), copotX(), dambil(), dnaik(), formA(), formCfg(), formF() (+22 more)

### Community 12 - "omong"
Cohesion: 0.11
Nodes (30): dash(), dcek(), hariIniX(), isiD(), isiX(), izin(), jadwalX(), kirimD() (+22 more)

### Community 13 - "renderDailyPokerStyle"
Cohesion: 0.13
Nodes (28): applyVisibleOrder(), belongsTo(), buildDiscordReportText(), buildTaskReport(), buildTimelineReport(), byOrder(), daysBetweenISO(), fillTemplate() (+20 more)

### Community 14 - "wfWireComments"
Cohesion: 0.15
Nodes (24): checkMentions(), cmtFit(), commentHTML(), drawBellPanel(), fileTagToken(), mentionHTML(), mentionPick(), mentionPopClose() (+16 more)

### Community 15 - "init"
Cohesion: 0.12
Nodes (23): applyTheme(), buildOrderReport(), closeDrawer(), closeEntityModal(), deleteFromEntityModal(), enhancePasswordInputs(), getReportTemplate(), hideReminder() (+15 more)

### Community 17 - "ke"
Cohesion: 0.16
Nodes (18): alih(), bersama(), cekHari(), centangX(), dariBawah(), dekat(), isiJalan(), jejak() (+10 more)

### Community 18 - "klikJ"
Cohesion: 0.15
Nodes (19): bukaBuku(), bukaC(), bukaDash(), bukaKartu(), bukaProject(), bukaWaktu(), gambarJ(), isiE() (+11 more)

### Community 19 - "openUploadForm"
Cohesion: 0.22
Nodes (17): driveIdOf(), fileToBase64(), fmtFileSize(), getStorages(), hasSharedStorage(), openUploadForm(), pickStorage(), storageCall() (+9 more)

### Community 20 - "bulk.js"
Cohesion: 0.22
Nodes (13): apply(), check(), clearResult(), defaultsFor(), drawResult(), dropTask(), findTask(), parseScript() (+5 more)

### Community 21 - "luxia-web.js"
Cohesion: 0.22
Nodes (11): bilang(), colek(), decide(), draw(), frame(), gaze(), idle(), lepas() (+3 more)

### Community 22 - "copyReport"
Cohesion: 0.25
Nodes (9): channelFor(), copyReport(), copyText(), mentorWa(), openDiscordChannel(), renderChannelSettings(), teamChannels(), updateCopyLabels() (+1 more)

### Community 24 - "wfLinkWire"
Cohesion: 0.47
Nodes (5): wfLinkCards(), wfLinkInfo(), wfLinkItemHTML(), wfLinkSearch(), wfLinkWire()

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

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `renderAll()` connect `renderWeeklyTasks` to `brief.js`, `cozy.js`, `renderRoutinesAndSettings`, `getMarkets`, `escapeHTML`, `app.js`, `wfWireComments`, `init`?**
  _High betweenness centrality (0.138) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `init()` (e.g. with `app.js` and `addMember()`) actually correct?**
  _`init()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Should `brief.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06857483601669648 - nodes in this community are weakly interconnected._
- **Why does `cvRefreshIfOpen()` connect `brief.js` to `renderWeeklyTasks`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Should `workflow2.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10218579234972677 - nodes in this community are weakly interconnected._
- **Why does `closeBrief()` connect `brief.js` to `cozy.js`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Should `cozy.js` be split into smaller, more focused modules?**
  _Cohesion score 0.058001397624039136 - nodes in this community are weakly interconnected._