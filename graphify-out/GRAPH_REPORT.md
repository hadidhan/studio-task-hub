# Graph Report - studio-task-hub  (2027-01-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 878 nodes · 2912 edges · 36 communities (27 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 108 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6917eaac`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34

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

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (129): closeBrief(), CV_COLORS, CV_TEMPLATES, CV_TYPE_LABEL, cvAction(), cvAddFiles(), cvAddFromPalette(), cvAll() (+121 more)

### Community 1 - "Community 1"
Cohesion: 0.10
Nodes (59): addCard(), alurOf(), bereskan(), briefChanged(), cardAct(), cardHTML(), catatAlur(), cfg() (+51 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (39): alurs(), anggota(), bacaW(), bagianD(), bukaBaris(), bukaKanvas(), bukaPil(), bukaTgl() (+31 more)

### Community 3 - "Community 3"
Cohesion: 0.11
Nodes (53): addDaysISO(), calKpiDeadlines(), calTasksFor(), canEditItem(), canManageKpiTasks(), canViewItem(), carriedFromIds(), carryOverUnfinished() (+45 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (47): addMember(), addPasswordLog(), autoGrow(), callSheets(), changeMyPassword(), confirmInline(), createDefaultState(), createEmptyState() (+39 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (43): allowedGreetings(), assignableUsers(), baseVars(), buildMarketBlock(), buildMarketReport(), canAccessMarket(), canEditMarket(), currentGreeting() (+35 more)

### Community 6 - "Community 6"
Cohesion: 0.13
Nodes (42): assigneeFields(), canManageBoard(), categoryOptions(), escapeHTML(), generateRoutinesForDate(), marketOptions(), openCardModal(), openDailyModal() (+34 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (42): beresRv(), buatUlang(), bukaRv(), cekDrive(), dariE(), formE(), formP(), gambarOrg() (+34 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (34): apply(), assert, before, cocok(), copies(), ctx, day(), errs() (+26 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (29): DEFAULT_ORDER_SERVICES, DEFAULT_REPORT_TEMPLATES, FLOW_KEYS, GREETINGS, GREETINGS_BY_ROLE, KPI_CATEGORIES, KPI_STATUS, kpiOpen (+21 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (33): atur(), aturan(), awan(), beranda(), daftar(), dalam(), hapus(), intip() (+25 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (30): buangJ(), buangX(), copotX(), dambil(), dnaik(), formA(), formCfg(), formF() (+22 more)

### Community 12 - "Community 12"
Cohesion: 0.11
Nodes (30): dash(), dcek(), hariIniX(), isiD(), isiX(), izin(), jadwalX(), kirimD() (+22 more)

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (28): applyVisibleOrder(), belongsTo(), buildDiscordReportText(), buildTaskReport(), buildTimelineReport(), byOrder(), daysBetweenISO(), fillTemplate() (+20 more)

### Community 14 - "Community 14"
Cohesion: 0.15
Nodes (24): checkMentions(), cmtFit(), commentHTML(), drawBellPanel(), fileTagToken(), mentionHTML(), mentionPick(), mentionPopClose() (+16 more)

### Community 15 - "Community 15"
Cohesion: 0.12
Nodes (23): applyTheme(), buildOrderReport(), closeDrawer(), closeEntityModal(), deleteFromEntityModal(), enhancePasswordInputs(), getReportTemplate(), hideReminder() (+15 more)

### Community 17 - "Community 17"
Cohesion: 0.16
Nodes (18): alih(), bersama(), cekHari(), centangX(), dariBawah(), dekat(), isiJalan(), jejak() (+10 more)

### Community 18 - "Community 18"
Cohesion: 0.15
Nodes (19): bukaBuku(), bukaC(), bukaDash(), bukaKartu(), bukaProject(), bukaWaktu(), gambarJ(), isiE() (+11 more)

### Community 19 - "Community 19"
Cohesion: 0.22
Nodes (17): driveIdOf(), fileToBase64(), fmtFileSize(), getStorages(), hasSharedStorage(), openUploadForm(), pickStorage(), storageCall() (+9 more)

### Community 20 - "Community 20"
Cohesion: 0.22
Nodes (13): apply(), check(), clearResult(), defaultsFor(), drawResult(), dropTask(), findTask(), parseScript() (+5 more)

### Community 21 - "Community 21"
Cohesion: 0.22
Nodes (11): bilang(), colek(), decide(), draw(), frame(), gaze(), idle(), lepas() (+3 more)

### Community 22 - "Community 22"
Cohesion: 0.25
Nodes (9): channelFor(), copyReport(), copyText(), mentorWa(), openDiscordChannel(), renderChannelSettings(), teamChannels(), updateCopyLabels() (+1 more)

### Community 24 - "Community 24"
Cohesion: 0.47
Nodes (5): wfLinkCards(), wfLinkInfo(), wfLinkItemHTML(), wfLinkSearch(), wfLinkWire()

### Community 25 - "Community 25"
Cohesion: 0.60
Nodes (4): tr(), translateEl(), translateText(), walk()

### Community 26 - "Community 26"
Cohesion: 0.70
Nodes (4): chart(), collect(), draw(), open()

### Community 27 - "Community 27"
Cohesion: 0.67
Nodes (3): applyChangeLocal(), reconcileInPlace(), replaceContents()

### Community 28 - "Community 28"
Cohesion: 0.67
Nodes (3): isDiscordLink(), normalizeWa(), saveChannels()

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `renderAll()` connect `Community 3` to `Community 0`, `Community 2`, `Community 4`, `Community 5`, `Community 6`, `Community 9`, `Community 14`, `Community 15`?**
  _High betweenness centrality (0.138) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `init()` (e.g. with `app.js` and `addMember()`) actually correct?**
  _`init()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06857483601669648 - nodes in this community are weakly interconnected._
- **Why does `cvRefreshIfOpen()` connect `Community 0` to `Community 3`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.10218579234972677 - nodes in this community are weakly interconnected._
- **Why does `closeBrief()` connect `Community 0` to `Community 2`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.058001397624039136 - nodes in this community are weakly interconnected._