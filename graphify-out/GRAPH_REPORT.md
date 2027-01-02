# Graph Report - studio-task-hub  (2027-01-02)

## Corpus Check
- 18 files · ~99,824 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: .gs 2, (none) 1, .bat 1)

## Summary
- 754 nodes · 2409 edges · 32 communities (27 shown, 5 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 81 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a50f5205`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- brief.js
- init
- cozy.js
- 6. Riwayat Versi
- workflow2.js
- app.js
- renderWeeklyTasks
- escapeHTML
- getMarkets
- setReportTab
- renderDailyPokerStyle
- bulk.test.js
- RemixRig
- renderTimeline
- bulk.js
- renderWorkflow
- wfWireComments
- luxia-web.js
- Studio Task Hub
- chat.js
- renderMarketAndNotes
- copyReport
- drawBellPanel
- build_beta.py
- wfLinkWire
- i18n.js
- draw
- renderDailySide
- saveChannels
- sw.js

## God Nodes (most connected - your core abstractions)
1. `init()` - 94 edges
2. `syncToCloudIfConfigured()` - 44 edges
3. `escapeHTML()` - 44 edges
4. `cvRender()` - 40 edges
5. `cvSave()` - 33 edges
6. `showToast()` - 32 edges
7. `renderRoutinesAndSettings()` - 30 edges
8. `cvPush()` - 30 edges
9. `renderWeeklyTasks()` - 28 edges
10. `getTodayISO()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `renderAll()` --indirect_call--> `cvRefreshIfOpen()`  [INFERRED]
  app.js → brief.js
- `draw()` --indirect_call--> `wfPersonName()`  [INFERRED]
  workflow2.js → app.js
- `ensureUI()` --indirect_call--> `mentionPopClose()`  [INFERRED]
  chat.js → app.js
- `wire()` --indirect_call--> `mentionPopClose()`  [INFERRED]
  workflow2.js → app.js

## Import Cycles
- None detected.

## Communities (32 total, 5 thin omitted)

### Community 0 - "brief.js"
Cohesion: 0.07
Nodes (129): closeBrief(), CV_COLORS, CV_TEMPLATES, CV_TYPE_LABEL, cvAction(), cvAddFiles(), cvAddFromPalette(), cvAll() (+121 more)

### Community 1 - "init"
Cohesion: 0.07
Nodes (70): addMember(), addPasswordLog(), applyChangeLocal(), applyTheme(), callSheets(), changeMyPassword(), closeDrawer(), closeEntityModal() (+62 more)

### Community 2 - "cozy.js"
Cohesion: 0.07
Nodes (51): showReminder(), atur(), awan(), bukaC(), bukaKartu(), bukaPil(), cekHari(), confetti() (+43 more)

### Community 3 - "6. Riwayat Versi"
Cohesion: 0.03
Nodes (58): 6. Riwayat Versi, v11, v12, v13, v14, v15, v16, v17 (+50 more)

### Community 4 - "workflow2.js"
Cohesion: 0.13
Nodes (47): cardHTML(), cfg(), cfgItem(), clientNames(), closeCard(), copyCanvas(), defaultMarketFor(), detailsOf() (+39 more)

### Community 5 - "app.js"
Cohesion: 0.06
Nodes (31): compressForInline(), DEFAULT_ORDER_SERVICES, DEFAULT_REPORT_TEMPLATES, FLOW_KEYS, GREETINGS, GREETINGS_BY_ROLE, KPI_CATEGORIES, KPI_STATUS (+23 more)

### Community 6 - "renderWeeklyTasks"
Cohesion: 0.13
Nodes (35): assignableUsers(), canEditItem(), canManageKpiTasks(), carriedFromIds(), carryOverUnfinished(), catInfo(), checkReminders(), fmtDeadline() (+27 more)

### Community 7 - "escapeHTML"
Cohesion: 0.23
Nodes (27): assigneeFields(), categoryOptions(), escapeHTML(), marketOptions(), openCardModal(), openDailyModal(), openEntityModal(), openFreelancerModal() (+19 more)

### Community 8 - "getMarkets"
Cohesion: 0.14
Nodes (27): driveIdOf(), fileToBase64(), fillOrderSelects(), fmtFileSize(), fmtGB(), getMarkets(), getOrderedMarkets(), getOrderServices() (+19 more)

### Community 9 - "setReportTab"
Cohesion: 0.16
Nodes (26): allowedGreetings(), baseVars(), buildDiscordReportText(), buildMarketBlock(), buildMarketReport(), buildOrderReport(), buildTaskReport(), buildTimelineReport() (+18 more)

### Community 10 - "renderDailyPokerStyle"
Cohesion: 0.16
Nodes (25): applyVisibleOrder(), belongsTo(), byOrder(), daysBetweenISO(), isCarried(), liveDaily(), markDailyDone(), moveTask() (+17 more)

### Community 11 - "bulk.test.js"
Cohesion: 0.12
Nodes (18): apply(), assert, before, copies(), ctx, day(), errs(), fs (+10 more)

### Community 13 - "renderTimeline"
Cohesion: 0.20
Nodes (17): addDaysISO(), calKpiDeadlines(), calTasksFor(), canViewItem(), fmtUIDate(), generateRoutinesForDate(), itemRole(), peopleForDisplay() (+9 more)

### Community 14 - "bulk.js"
Cohesion: 0.22
Nodes (13): apply(), check(), clearResult(), defaultsFor(), drawResult(), dropTask(), findTask(), parseScript() (+5 more)

### Community 15 - "renderWorkflow"
Cohesion: 0.17
Nodes (16): canManageBoard(), renderChips(), renderWorkflow(), wfCanEdit(), wfCardEl(), wfCommentsOf(), wfCommitDrop(), wfEnsureStages() (+8 more)

### Community 16 - "wfWireComments"
Cohesion: 0.23
Nodes (16): cmtFit(), commentHTML(), fileTagToken(), mentionHTML(), mentionPick(), mentionPopClose(), mentionPopKey(), mentionPopUpdate() (+8 more)

### Community 17 - "luxia-web.js"
Cohesion: 0.22
Nodes (11): bilang(), colek(), decide(), draw(), frame(), gaze(), idle(), lepas() (+3 more)

### Community 18 - "Studio Task Hub"
Cohesion: 0.17
Nodes (11): 1. Akun Login, 2. Cara Membuka Aplikasi Secara Lokal, 3. Menghubungkan ke Google Sheets (Gratis), 4. Memasang di HP (Seperti Aplikasi), 5. Versi Beta, 6. Dipakai Tim Lain (Database Sendiri), A. Online-kan gratis (sekali saja), Alamat database tidak lagi di kode publik (+3 more)

### Community 19 - "chat.js"
Cohesion: 0.47
Nodes (10): badge(), chatCheck(), closeChat(), dayLabel(), draw(), ensureUI(), fit(), markRead() (+2 more)

### Community 20 - "renderMarketAndNotes"
Cohesion: 0.27
Nodes (10): canEditMarket(), earnMonthBase(), emptyMarketData(), flowMonthFields(), getMarketForDate(), marketCardHTML(), marketOwnerName(), pickTextColor() (+2 more)

### Community 21 - "copyReport"
Cohesion: 0.25
Nodes (9): channelFor(), copyReport(), copyText(), mentorWa(), openDiscordChannel(), renderChannelSettings(), teamChannels(), updateCopyLabels() (+1 more)

### Community 22 - "drawBellPanel"
Cohesion: 0.39
Nodes (9): checkMentions(), drawBellPanel(), mentionsForMe(), mentionStoreLoad(), mentionStoreSave(), osNotify(), renderBell(), setupBell() (+1 more)

### Community 24 - "wfLinkWire"
Cohesion: 0.47
Nodes (5): wfLinkCards(), wfLinkInfo(), wfLinkItemHTML(), wfLinkSearch(), wfLinkWire()

### Community 25 - "i18n.js"
Cohesion: 0.60
Nodes (4): tr(), translateEl(), translateText(), walk()

### Community 26 - "draw"
Cohesion: 0.70
Nodes (4): chart(), collect(), draw(), open()

### Community 27 - "renderDailySide"
Cohesion: 0.50
Nodes (4): autoGrow(), formatMoney(), renderDailySide(), updateStudioTotalDisplay()

### Community 28 - "saveChannels"
Cohesion: 0.67
Nodes (3): isDiscordLink(), normalizeWa(), saveChannels()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `renderAll()` connect `renderWeeklyTasks` to `brief.js`, `init`, `cozy.js`, `app.js`, `escapeHTML`, `renderTimeline`, `renderWorkflow`, `renderMarketAndNotes`, `drawBellPanel`?**
  _High betweenness centrality (0.225) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `init()` (e.g. with `app.js` and `addMember()`) actually correct?**
  _`init()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Should `brief.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06857483601669648 - nodes in this community are weakly interconnected._
- **Why does `cvRefreshIfOpen()` connect `brief.js` to `renderWeeklyTasks`?**
  _High betweenness centrality (0.208) - this node is a cross-community bridge._
- **Should `init` be split into smaller, more focused modules?**
  _Cohesion score 0.06542443064182195 - nodes in this community are weakly interconnected._
- **Why does `wfPersonName()` connect `drawBellPanel` to `workflow2.js`, `app.js`, `renderTimeline`, `renderWorkflow`, `wfWireComments`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `cozy.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07231638418079096 - nodes in this community are weakly interconnected._