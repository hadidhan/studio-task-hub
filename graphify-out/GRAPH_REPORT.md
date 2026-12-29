# Graph Report - studio-task-hub  (2026-12-29)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 541 nodes · 2081 edges · 24 communities (20 shown, 4 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 63 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `378183b9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Kanvas brief
- Inti aplikasi, login dan sinkronisasi
- Workflow versi baru
- Dasar app.js dan migrasi data
- Kartu workflow, komentar dan mention
- Tanggal, timeline dan kalender
- Laporan dan pratinjau Discord
- KPI dan task mingguan
- Tampilan task harian
- Market dan catatan harian
- Penyimpanan dan unggah file
- Chat
- Salin laporan dan channel tim
- Render ulang dan pengingat
- Tautan antar kartu
- Terjemahan
- Statistik
- Penerapan perubahan data
- Modal hapus dan buka kartu
- Pengaturan channel Discord dan WhatsApp
- Kompresi gambar
- Pilihan layanan order
- Service worker

## God Nodes (most connected - your core abstractions)
1. `init()` - 94 edges
2. `escapeHTML()` - 44 edges
3. `syncToCloudIfConfigured()` - 44 edges
4. `cvRender()` - 40 edges
5. `cvSave()` - 33 edges
6. `showToast()` - 31 edges
7. `cvPush()` - 30 edges
8. `renderRoutinesAndSettings()` - 30 edges
9. `renderWeeklyTasks()` - 28 edges
10. `getMarkets()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `renderAll()` --indirect_call--> `cvRefreshIfOpen()`  [INFERRED]
  app.js → brief.js
- `ensureUI()` --indirect_call--> `mentionPopClose()`  [INFERRED]
  chat.js → app.js
- `draw()` --indirect_call--> `wfPersonName()`  [INFERRED]
  workflow2.js → app.js
- `wire()` --indirect_call--> `mentionPopClose()`  [INFERRED]
  workflow2.js → app.js

## Import Cycles
- None detected.

## Communities (24 total, 4 thin omitted)

### Community 0 - "Kanvas brief"
Cohesion: 0.07
Nodes (129): closeBrief(), CV_COLORS, CV_TEMPLATES, CV_TYPE_LABEL, cvAction(), cvAddFiles(), cvAddFromPalette(), cvAll() (+121 more)

### Community 1 - "Inti aplikasi, login dan sinkronisasi"
Cohesion: 0.09
Nodes (73): addMember(), addPasswordLog(), applyTheme(), callSheets(), categoryOptions(), changeMyPassword(), closeDrawer(), confirmInline() (+65 more)

### Community 2 - "Workflow versi baru"
Cohesion: 0.13
Nodes (47): cardHTML(), cfg(), cfgItem(), clientNames(), closeCard(), copyCanvas(), defaultMarketFor(), detailsOf() (+39 more)

### Community 3 - "Dasar app.js dan migrasi data"
Cohesion: 0.05
Nodes (38): DEFAULT_ORDER_SERVICES, DEFAULT_REPORT_TEMPLATES, diffEntries(), enhancePasswordInputs(), FLOW_KEYS, fmtGB(), getDefaultMarket(), GREETINGS (+30 more)

### Community 4 - "Kartu workflow, komentar dan mention"
Cohesion: 0.08
Nodes (42): canManageBoard(), checkMentions(), cmtFit(), commentHTML(), drawBellPanel(), fileTagToken(), fmtFileSize(), mentionHTML() (+34 more)

### Community 5 - "Tanggal, timeline dan kalender"
Cohesion: 0.14
Nodes (28): addDaysISO(), assigneeFields(), calTasksFor(), canEditItem(), canViewItem(), carriedFromIds(), carryOverUnfinished(), fmtUIDate() (+20 more)

### Community 6 - "Laporan dan pratinjau Discord"
Cohesion: 0.15
Nodes (26): allowedGreetings(), assignableUsers(), baseVars(), buildDiscordReportText(), buildMarketBlock(), buildMarketReport(), buildOrderReport(), buildTaskReport() (+18 more)

### Community 7 - "KPI dan task mingguan"
Cohesion: 0.18
Nodes (25): calKpiDeadlines(), canManageKpiTasks(), catInfo(), fmtDeadline(), incomeActual(), isKoordinator(), kpiRowEl(), kpiStats() (+17 more)

### Community 8 - "Tampilan task harian"
Cohesion: 0.16
Nodes (24): applyVisibleOrder(), belongsTo(), byOrder(), daysBetweenISO(), isCarried(), liveDaily(), markDailyDone(), missedCountsInReport() (+16 more)

### Community 9 - "Market dan catatan harian"
Cohesion: 0.14
Nodes (21): autoGrow(), canEditMarket(), earnMonthBase(), emptyMarketData(), flowMonthFields(), formatMoney(), getMarketForDate(), getNotesForDate() (+13 more)

### Community 10 - "Penyimpanan dan unggah file"
Cohesion: 0.22
Nodes (19): driveIdOf(), fileToBase64(), getMarkets(), getStorages(), hasSharedStorage(), marketById(), openUploadForm(), pickStorage() (+11 more)

### Community 11 - "Chat"
Cohesion: 0.47
Nodes (10): badge(), chatCheck(), closeChat(), dayLabel(), draw(), ensureUI(), fit(), markRead() (+2 more)

### Community 12 - "Salin laporan dan channel tim"
Cohesion: 0.22
Nodes (10): canAccessMarket(), channelFor(), copyReport(), copyText(), mentorWa(), openDiscordChannel(), renderChannelSettings(), teamChannels() (+2 more)

### Community 13 - "Render ulang dan pengingat"
Cohesion: 0.29
Nodes (7): checkReminders(), isUserBusy(), remindersEnabled(), renderAll(), renderReminderSettings(), safeRenderAfterSync(), showReminder()

### Community 14 - "Tautan antar kartu"
Cohesion: 0.47
Nodes (5): wfLinkCards(), wfLinkInfo(), wfLinkItemHTML(), wfLinkSearch(), wfLinkWire()

### Community 15 - "Terjemahan"
Cohesion: 0.60
Nodes (4): tr(), translateEl(), translateText(), walk()

### Community 16 - "Statistik"
Cohesion: 0.70
Nodes (4): chart(), collect(), draw(), open()

### Community 17 - "Penerapan perubahan data"
Cohesion: 0.67
Nodes (3): applyChangeLocal(), reconcileInPlace(), replaceContents()

### Community 18 - "Modal hapus dan buka kartu"
Cohesion: 0.67
Nodes (3): closeEntityModal(), deleteFromEntityModal(), wfOpenCardById()

### Community 19 - "Pengaturan channel Discord dan WhatsApp"
Cohesion: 0.67
Nodes (3): isDiscordLink(), normalizeWa(), saveChannels()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `renderAll()` connect `Render ulang dan pengingat` to `Kanvas brief`, `Inti aplikasi, login dan sinkronisasi`, `Dasar app.js dan migrasi data`, `Kartu workflow, komentar dan mention`, `Tanggal, timeline dan kalender`, `KPI dan task mingguan`, `Market dan catatan harian`?**
  _High betweenness centrality (0.354) - this node is a cross-community bridge._
- **Are the 19 inferred relationships involving `init()` (e.g. with `addMember()` and `changeMyPassword()`) actually correct?**
  _`init()` has 19 INFERRED edges - model-reasoned connections that need verification._
- **Should `Kanvas brief` be split into smaller, more focused modules?**
  _Cohesion score 0.06857483601669648 - nodes in this community are weakly interconnected._
- **Why does `cvRefreshIfOpen()` connect `Kanvas brief` to `Render ulang dan pengingat`?**
  _High betweenness centrality (0.352) - this node is a cross-community bridge._
- **Should `Inti aplikasi, login dan sinkronisasi` be split into smaller, more focused modules?**
  _Cohesion score 0.09322678843226788 - nodes in this community are weakly interconnected._
- **Why does `wfPersonName()` connect `Kartu workflow, komentar dan mention` to `Workflow versi baru`, `Dasar app.js dan migrasi data`, `Tanggal, timeline dan kalender`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Should `Workflow versi baru` be split into smaller, more focused modules?**
  _Cohesion score 0.13180272108843538 - nodes in this community are weakly interconnected._