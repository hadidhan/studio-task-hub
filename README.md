# Studio Task Hub

Web app manajemen **KPI Bulanan → Task Mingguan → Task Harian** dengan warna pastel, Light/Dark mode, privasi role Koordinator, laporan market (VGen, Etsy, dan market lain yang bisa ditambah sendiri), tombol **Copy Discord**, dan sinkronisasi ke **Google Sheets (Google Drive)**.

Di laptop dibuka sebagai web biasa. Di HP bisa **dipasang seperti aplikasi** (ada ikon di layar utama). Lihat bagian 4.

---

## 1. Akun Login
Ada 3 akun: Koordinator, Admin, dan Ilustrator. ID dan password awal disimpan di catatan lokal studio (tidak dicantumkan di sini).
**Segera ganti password** lewat menu nama → ⚙️ Pengaturan → Manajemen Password Tim setelah login pertama sebagai Koordinator.

> **Privasi Role:** task, KPI, dan task rutin milik Koordinator tidak ditampilkan di akun Admin dan Ilustrator.

---

## 2. Cara Membuka Aplikasi Secara Lokal
Kamu bisa langsung membuka file `index.html` di browser, atau jalankan server lokal ringan lewat terminal:

```powershell
python -m http.server 8080
```
Lalu buka `http://localhost:8080` di browser.

---

## 3. Menghubungkan ke Google Sheets (Gratis)
Cukup **satu spreadsheet & satu URL untuk seluruh tim**.

1. Buka Google Drive, buat **1 Google Spreadsheet baru** (misal: `Studio Task Database`).
2. Di Spreadsheet, klik **Extensions → Apps Script**.
3. Hapus isi editor, copy-paste seluruh isi `google-apps-script/Code.gs`, lalu klik **Save**.
4. Klik **Deploy → New deployment** → tipe **Web app**, *Execute as:* **Me**, *Who has access:* **Anyone** → **Deploy**, beri izin Google.
5. Copy **Web App URL** (`https://script.google.com/macros/s/.../exec`) lalu tempel di aplikasi lewat **Ganti database** di layar masuk. Bagikan **link undangan** (Pengaturan) ke anggota tim supaya perangkat mereka langsung tersambung. Alamat ini sengaja tidak ditulis di `config.js` repo publik; kalau repo-nya privat, boleh diisi di `sheetsUrl`.
6. Login pertama kali sebagai Koordinator: data di perangkat itu menjadi isi awal spreadsheet.

**Cara kerja sinkron (v12):**
- Yang dikirim hanya perubahan per task/KPI/catatan, jadi edit anggota lain tidak saling menimpa.
- Data terbaru diambil saat login, saat aplikasi dibuka lagi, setiap 1 menit, dan setiap ada perubahan.
- Server memeriksa ID + password di setiap permintaan. Item Koordinator tidak pernah dikirim ke Admin/Ilustrator.
- Catatan & Challenge harian tersimpan per orang.
- Tab `Daily_Tasks_View` dan `KPI_View` di spreadsheet hanya **untuk dibaca** (dibuat ulang otomatis). Ubah data lewat aplikasi, bukan di tab tersebut.
- Jangan ubah tab `Studio_State_JSON` secara manual.

**Kalau `Code.gs` diperbarui:** Apps Script → **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. URL tetap sama.

---

## 4. Memasang di HP (Seperti Aplikasi)
Supaya bisa dipasang di HP, aplikasi ini harus **online** dulu (alamat `https://`). File `Mulai_Aplikasi.bat` hanya untuk dipakai di laptop sendiri.

### A. Online-kan gratis (sekali saja)
Pilih salah satu:
- **Netlify** (paling mudah): buat akun gratis di netlify.com → *Add new site* → *Deploy manually* → seret folder `studio-task-hub` ke sana. Kamu akan dapat alamat seperti `https://nama-studio.netlify.app`.
- **GitHub Pages**: aktifkan Pages di repo ini (branch `main`, folder root).

> Jangan ikut mengunggah folder `_cadangan_v1` (itu salinan versi lama).

Setiap kali ada perubahan file, unggah ulang folder yang sama. Aplikasi di HP otomatis memakai versi terbaru saat dibuka dalam keadaan online.

### B. Pasang di HP
- **Android (Chrome):** buka alamat web tadi → menu titik tiga → **Tambahkan ke layar utama / Instal aplikasi**.
- **iPhone (Safari):** buka alamat web tadi → tombol **Bagikan** → **Tambahkan ke Layar Utama**.

### C. Data HP & laptop
Setelah alamat Google Sheets ditempel di aplikasi atau dibuka lewat link undangan (bagian 3), perangkat itu memakai data yang sama dengan tim.

---

## 5. Versi Beta
Perubahan baru dicoba di beta dulu, baru masuk ke aplikasi yang dipakai tim.

1. Kode baru masuk ke branch `beta`.
2. `python3 tools/build_beta.py <folder>` membuat versi beta. Hasilnya disimpan di folder `beta/` pada branch `main`, sehingga tampil di `<alamat aplikasi>/beta/`. File aplikasi asli di `main` tidak disentuh.
3. Setelah disetujui, branch `beta` digabung ke `main`.

Beta menyimpan datanya sendiri di browser dan dimulai dengan data contoh. Unggah file dimatikan di beta, supaya Drive tim tidak tersentuh. Untuk data bersama antar tester, sambungkan beta ke Google Spreadsheet khusus beta (cara di bagian 3), **jangan** ke spreadsheet tim.

---

## 6. Riwayat Versi

### v95
Tiap market punya gunung sendiri di Target dan KPI: 8 jenis (salju, berapi, terasering, gurun, kembar dan danau, sakura, pulau, malam). Market yang belum diatur mendapat jenis yang belum dipakai, lalu disimpan di `markets[].gunung` saat Koordinator membuka aplikasi. Bisa diganti lewat pilihan bergambar di Dashboard, Market. Target tanpa market selalu gunung salju. Nilai lama `Semua market` dianggap belum diatur; bentuk lama Etsy dan VGen tetap dipakai kedua market itu. Tombol "Tambah target" di HP sudah muat. Code.gs tidak berubah. Cek: `node tests/gunung.test.js`.

### v92
Hari libur: libur nasional dan cuti bersama tampil otomatis di Timeline dan kalender pilih tanggal (`libur.js`; 2027 dari SKB 3 Menteri, tahun berikutnya diambil dari internet). Koordinator bisa menambah libur tim atau menandai tim tetap masuk. Task rutin berhenti saat libur, kecuali yang terikat tanggal. Code.gs tidak berubah.

### v82
- **📥 Input Massal** (menu khusus Koordinator): tempel satu script JSON untuk menambah, mengubah, atau menghapus banyak market, target, KPI, task/timeline, dan task rutin sekaligus. **Periksa** menampilkan semua perubahan dulu; kalau ada satu kesalahan, tidak ada yang diterapkan. Input terakhir bisa dibatalkan selama aplikasi belum dimuat ulang.
- **Salin panduan format**: aturan, contoh, dan daftar kode anggota/market untuk diberikan ke Claude yang membuat script. **Salin data sekarang**: isi Task Hub dalam format yang sama, untuk diedit lalu dimasukkan lagi.
- Script hanya data dan tidak dijalankan sebagai kode. Akun, password, dan alamat penyimpanan tidak bisa diubah lewat sini. Tidak perlu ubah Apps Script.
- Perbaikan: memuat ulang aplikasi saat masih login tidak lagi memunculkan "Ada masalah saat menampilkan data".
- Cek logika: `node tests/bulk.test.js`.

### v81
- **📦 Penyimpanan File bersama** (Pengaturan, khusus Koordinator): satu daftar Drive untuk semua market. Unggahan masuk ke Drive teratas yang masih punya ruang (sisa ≥ 200 MB setelah file masuk); kalau penuh otomatis ke Drive berikutnya. Bar pemakaian tiap Drive, urutan bisa diubah, tombol isi dari penyimpanan market lama.
- Folder di Drive bersama: `Market/Client (Order N)`. "Cek isi Drive" memeriksa semua Drive + penyimpanan market lama. File lama tetap bisa dibuka.
- Butuh **Storage.gs v6** di tiap akun Drive (aksi `quota`, folder bertingkat). Tidak perlu ubah Code.gs (daftar Drive ikut data market, jenis `storage`).

### v80
- Kanvas Brief: bentuk lengkung panah **bebas**. Pilih panah → tarik dua titik biru kecil (kendali sisi awal & sisi ujung, dengan garis bantu putus-putus) untuk membentuk lengkungan apa saja (termasuk bentuk S), atau **tarik langsung garis panahnya** — titik yang dipegang ikut kursor (pegang dekat ujung = lengkung dekat ujung). ◇ menggeser seluruh lengkung. Tombol ╱ mengembalikan jadi lurus. Ikut ke ekspor PDF.

### v79
- Kartu Workflow: file bisa **dilihat langsung di aplikasi** (gambar besar, video, PDF, dll. lewat pratinjau Drive di dalam aplikasi; ← → untuk pindah file) dan **diunduh langsung** (⬇) tanpa membuka Drive.
- **Unggah file besar langsung dari kartu** (di atas 18 MB): dikirim bertahap langsung ke Drive market. Butuh **Storage.gs v5** di akun market.
- Kanvas Brief: gambar PNG **transparan** (tanpa latar putih). Titik lengkung panah bisa digeser bebas, termasuk ke dekat ujung.

### v78
- **Hari berganti jam 06.00**: sebelum jam 6 pagi masih dihitung hari kemarin, jadi task kemarin masih bisa diselesaikan.
- Task yang belum selesai kini **pindah** ke hari berikutnya sebagai task yang sama (tidak membuat salinan baru), dengan tanda "↪ lanjutan dari … · hari ke-N". Salinan lama dari versi sebelumnya otomatis digabung jadi satu.
- **📊 Statistik** di Task Harian: selesai, tepat hari, selesai setelah dilanjutkan, belum selesai, tingkat penyelesaian, rata-rata hari tertunda, grafik per hari, per orang, dan daftar task paling lama tertunda (7/14/30 hari, filter orang, tanpa task rutin).
- Perbaikan: terjemahan Inggris tidak lagi error untuk beberapa pesan.

### v71
- Tampilan lebih tahan error: kalau satu bagian (mis. Workflow) gagal tampil, bagian lain seperti Pengaturan dan Task Rutin tetap muncul, dan muncul pesan ⚠ berisi nama bagian + penyebabnya.

### v70
- Perbaikan: file di kartu Workflow (tab File dan slot di Brief) kembali urut **terbaru di atas**, terlama di bawah.

### v69
- Pengaturan → Anggota & Password Tim: kalau perangkat dalam Mode Lokal, muncul peringatan cara menyambung ke database tim (sebelumnya daftar anggota kosong tanpa penjelasan).

### v68
- Layar login: kalau perangkat belum tersambung ke database tim (Mode Lokal), pesan salah login kini menjelaskan cara menyambung (link undangan / tempel alamat database) dan membuka kotak 🏢 Database otomatis.

### v67
- Popup kartu jadi 3 kolom: ringkasan | Brief · Revisi · File | **💬 Diskusi & 🕑 Riwayat** (panel kanan, selalu terlihat). Komentar dari anggota lain muncul otomatis.
- **Slot Referensi & file** langsung di Brief. **Tempel (Ctrl+V)** gambar/file di mana saja di kartu → langsung diunggah ke kartu.
- Tab File: tampilan **daftar / grid** (thumbnail besar).
- Revisi: Enter = baris baru (tampil apa adanya), **@nama** atau tombol @PIC/pengerja → notifikasi lonceng & perangkat. Revisi bisa **dikonfirmasi selesai** oleh PIC, pengerja, pembuat revisi, atau admin; pembuat revisi dapat notifikasi.
- Workflow: kartu bergaris & bernuansa **warna market**, kolom market dengan pita warna di atas. Kontras tema gelap/terang dinaikkan.
- Notifikasi perangkat: data tetap ditarik saat jendela tidak aktif (tiap ±2 menit) sehingga notifikasi muncul di Windows/HP selama aplikasi terbuka. Tombol **Tes notifikasi perangkat** di Pengaturan. Klik notifikasi membuka kartu.
- Animasi: popup, pindah tab, kartu (hover/klik), tombol.

### v65
- **Repeat order**: tombol 🔁 di kartu (antrian/dikerjakan/selesai) membuat order baru untuk client yang sama. Pilih yang dibawa: gambar referensi, file lain, kanvas Milanote (disalin), spesifikasi, catatan, PIC & pengerja. File hanya **ditautkan** (tanpa unggah ulang).
- Riwayat order client di panel kiri kartu (#1, #2, …, bisa diklik) dan lencana #N di daftar kartu.
- Tab File: **♻ Ambil dari order sebelumnya** untuk menautkan file dari order lain client yang sama.
- Nama client menyarankan client yang sudah ada. Folder Drive order berikutnya: `Nama (Order N)` agar file tiap order tidak tercampur.

### v64
- Kanvas di ekspor PDF kini ikut menggambar gambar dari Drive (sebelumnya kotak kosong "gambar (lihat di aplikasi)"). Butuh **Storage.gs v4** di akun market (aksi `thumb`).
- PDF tanpa header/footer browser (tanggal, judul, URL, nomor halaman); margin halaman tetap rapi.

### v63
- Ekspor Brief PDF: logo 🍋 diganti ikon stylus; nama file gambar dihapus (hanya petunjuk yang tampil).
- Urutan gambar referensi bisa diatur: seret ⋮⋮ di "Petunjuk tiap gambar". Gambar yang baru dicentang masuk ke urutan paling akhir.
- Kanvas Milanote kini di **halaman terpisah** (paling akhir) dengan pratinjau gambar kanvas; gambar dan link mengarah ke versi ukuran penuh di Drive.

### v62
- Petunjuk kanvas kini melayang di atas kanvas (tidak lagi menggeser tata letak / terlihat glitch).
- Perbaikan bug lama: titik ujung panah tetap menyala setelah klik area kosong.
- Panah **melengkung**: seret titik ◇ di tengah panah (dekat lurus = otomatis lurus), atau tombol ⌒ / ╱ di bilah alat.
- Ujung panah bebas di sekitar kartu: lepas di tepi kartu = titik tetap di situ, lepas di tengah = otomatis. Bisa juga menempel saat dilepas sedikit di luar tepi kartu.
- **Ubah ukuran banyak kartu sekaligus**: pilih beberapa kartu, seret titik biru di sudut kotak putus-putus.
- Mode panah dibatalkan saat klik area kosong. Ekspor PDF ikut lengkungan & titik tetap panah.

### v61
- Kanvas Brief: ukuran gambar **tanpa batas** (bisa sangat kecil sampai sangat besar). Resolusi thumbnail Drive otomatis naik sesuai ukuran tampil dan zoom (640 → 1280 → 1920 → 2560), jadi gambar besar tetap tajam.
- **Seret klik kanan = tangan** untuk menggeser kanvas (juga bila dimulai di atas kartu). Menu klik kanan bawaan tetap muncul di kolom teks bila tidak digeser.

### v60
- Perbaikan: gambar yang diputar (dan dipotong) tidak lagi melebar/meloncat saat diseret untuk dipindah atau ditumpuk.

### v59
- Kanvas Brief: gambar bisa **diputar bebas** lewat pegangan ⟳ di bawah gambar (Shift = per 15°). ↺ ikut mengembalikan putaran.
- Kanvas mengikuti tema: gelap di dark mode, terang di mode terang. Teks bebas dan panah otomatis kontras (teks di dalam kolom pastel tetap gelap).

### v58
- Kanvas Brief: gambar bisa **dibalik (⇋ / ⇵)** dan **dipotong (✂)** dari bilah alat gambar, atau klik ganda gambar. **↺** mengembalikan seperti asli.
- Hanya tampilan di kanvas (dan ekspor PDF kanvas). File asli di Drive tidak diubah; tanda ✎ muncul di gambar yang diedit.

### v57
- Tab File kartu: seret/pilih **banyak file sekaligus**, otomatis membaca isi folder Drive kartu (file yang diunggah dari mana pun ikut muncul).
- Kanvas Brief: unggah banyak gambar paralel, tercatat juga di tab File; tombol **🗂 Galeri** menampilkan gambar folder kartu untuk ditaruh ke kanvas.
- Gambar kanvas memakai thumbnail ringan (w640); file asli tetap di Drive (tombol ↗).
- **Storage.gs v3** (aksi `list`): tempel ulang di tiap akun market lalu Deploy → Versi baru.

### v56
- Sinkron tidak lagi bisa macet: permintaan ke Google Sheets punya batas waktu 60 detik, gagal dicoba ulang otomatis tiap 8 detik, dan pesan error menyebutkan penyebabnya (bukan selalu "tidak bisa menjangkau").

### v55
- Indikator simpan di header ("✏️ Menyimpan…" → "✓ Tersimpan pukul HH:MM", "⚠️ Belum tersimpan" bila gagal); klik untuk **muat ulang data** tanpa refresh halaman.
- Sesi login dipulihkan dari server bila data lokal hilang/penuh (tidak minta login ulang setelah Ctrl+R).
- Terjemahan English dilengkapi untuk Workflow baru dan kanvas Brief.

### v54
- Kartu di New bisa langsung "Mark as On Progress" (atau "Ke antrian") tanpa menunggu brief lengkap.
- Tipe service (mis. Rigging biasa / Advance rigging) bisa pilih beberapa.

### v53
- Workflow: tema gelap diperbaiki (slider progress, dropdown tahap, tombol Hapus, warna deadline/peringatan).
- Tambah tahap langsung dari dropdown tahap ("＋ Tambah tahap…").
- "Opsi tambahan" diganti detail bebas (nama + jumlah/keterangan, tambah/ubah/hapus).
- PDF brief untuk freelance: gambar referensi ikut tercetak, petunjuk per gambar, judul "Brief <tahap>", tanpa market/PIC/kontak/prioritas/thumbnail besar.
- Tab File menampilkan thumbnail; thumbnail kartu hanya menampilkan yang terpilih + tombol "Ganti thumbnail".
- Milanote: teks petunjuk di bawah toolbar terbaca di tema gelap.

### v52
- **Workflow baru** (file `workflow2.js`): daftar per market, bukan papan Trello. Alur: **New** (butuh brief) → otomatis ke **antrian market** saat brief lengkap → *Mark as On Progress* → *Mark as Completed* → daftar **Completed** (satu daftar untuk semua market).
- Kartu: thumbnail, service/tipe, tahap, deadline, **garis progres manual**, **titik merah** bila 3 hari tanpa aktivitas, ikon 🔁 bila ada revisi aktif, 🚩 prioritas. Urut deadline terdekat. Cari nama client, filter market, tambah market.
- Form order: market otomatis dari admin pembuat, service + tipe (dropdown), cakupan gambar, toggle opsi, catatan, kontak. Pilihan bisa diubah di **⚙ Pengaturan** (khusus Koordinator/Admin).
- Revisi bukan tahap: wajib isi detail (+ gambar opsional) untuk menandai.
- Popup kartu: tab Brief / Revisi / Aktivitas / File. **Ekspor Brief PDF**: centang bagian, edit teks di pratinjau, link ke kanvas Milanote versi penuh (PNG yang diunggah ke Drive kartu).
- Papan lama tetap ada di kode (`app.js`). Untuk membukanya lagi: tambahkan `?wf=lama` di alamat aplikasi (kembali: `?wf=baru`). Tag git `v51-trello-workflow` / commit `7fd949a` = versi terakhir sebelum workflow baru.

### v51
- Brief: penanda "✏️ nama sedang mengedit" di kartu yang sedang diedit rekan, dan peringatan sebelum menimpa kartu yang baru saja diubah orang lain (OK = timpa, Batal = pakai versi rekan).

### v50
- Warna panah Brief dibuat tetap gelap supaya terlihat di semua tema.

### v49
- **Panah Brief diperbaiki**: klik "Panah" di bar langsung memunculkan panah, bisa diseret dari bar ke kanvas, garis bisa dipindah, ujung bisa diseret ke kartu (menempel & ikut bergerak) atau dilepas ke ruang kosong. Toolbar: balik arah & garis putus-putus.

### v48
- **Brief kanvas v2 (ala Milanote)**, kode ada di `brief.js`:
  - **Kolom**: kartu bisa diseret masuk/keluar/diurutkan ulang, dilipat, diwarnai; isi kolom ikut terduplikat.
  - **Board bersarang**: board di dalam board dengan breadcrumb; seret kartu ke kartu board untuk memindahkannya; klik dua kali untuk membuka.
  - **Jenis kartu**: catatan, teks (4 ukuran), to-do (centang + progres), link, gambar, warna (salin kode hex), kolom, board, panah.
  - **Bar alat kiri**: klik (masuk ke kolom yang dipilih) atau seret ke kanvas/kolom/board; **bilah alat melayang** (warna, duplikat, panah, depan/belakang, rata, susun ke kolom, hapus).
  - **Pilih banyak** (kotak pilih, Shift+klik, Ctrl+A), **undo/redo** (Ctrl+Z / Ctrl+Shift+Z), salin/tempel/duplikat (Ctrl+C/V/D), geser dengan tombol panah, geser kanvas dengan **seret klik kanan** / spasi / klik tengah / satu jari, zoom roda & pinch.
  - **Template** brief: Model (PNGTuber/Live2D/VTuber), Emote, Moodboard.
  - Data lama tetap terbaca (kartu lama jadi kartu bebas di papan utama). Tidak perlu update Code.gs.


### v47
- **Tag file di komentar kartu**: ketik `#` di komentar untuk memilih file kartu; muncul sebagai chip 📎 yang bisa diklik oleh tim.
- **Completed otomatis**: Completed = total sebelumnya + Delivered hari ini (tetap bisa dikoreksi manual).

### v46
- **Laporan Market serba otomatis**: New Chat/Request/Order, Delivered kini input harian (reset 0 tiap hari) dengan total bulan ini otomatis; On Going Chat, On Progress, Completed, dan Cancelled (total sejak toko dibuka) tetap terbawa. Data lama dihitung sebagai total berjalan. Laporan Discord menampilkan angka bulan ini.

### v45
- **Shop: penghitung jumlah terjual**: kolom "Terjual Bulan Ini" (otomatis = terjual s/d kemarin + terjual hari ini, reset tiap ganti bulan), tampil juga di sidebar dan Laporan Discord.

### v44
- **Shop per market**: aktifkan di Pengaturan Market untuk mencatat penjualan asset digital siap pakai (non-custom): jumlah terjual & pendapatan (hari ini / bulan ini). Earn bulan ini terisi otomatis, ikut total earn, sidebar, dan Laporan Discord. Tidak perlu update Code.gs.

### v43
- **Daftar Freelance:** menekan Enter (atau Simpan) dengan nama terisi menambahkan freelance dan **form tetap terbuka**, kolom dikosongkan dan fokus kembali ke kolom nama, jadi banyak freelance bisa ditambah beruntun. Tombol Hapus juga tidak menutup form. Simpan dengan kolom kosong menutup form.

### v42
- **Komentar multi-baris:** Enter = kirim, **Shift+Enter = baris baru** tanpa mengirim. Kolom komentar membesar mengikuti isi (maks. beberapa baris). Di layar sentuh, Enter = baris baru dan pengiriman lewat tombol Kirim. Daftar `* poin` tetap lanjut otomatis.
- **Scrollbar baru** untuk seluruh aplikasi: tipis, membulat, tanpa tombol panah, dan menyatu dengan tema (terang/gelap).

### v41
- **Sebut orang (@) di komentar kartu workflow.** Ketik `@` lalu pilih nama (panah/Enter/klik), misalnya `@ilustrator tolong outfit dan hair VTuber ini dipasin ke badan lama`. Nama yang disebut disorot.
- **Notifikasi untuk yang disebut:** ikon lonceng 🔔 di pojok atas dengan angka belum dibaca, toast saat ada sebutan baru, dan notifikasi perangkat/getar kalau izin notifikasi sudah diaktifkan (Pengaturan). Klik sebutan di lonceng untuk langsung membuka kartunya. Tidak perlu update Code.gs.

### v40
- **Pemindahan server data.** Alamat database bawaan diganti ke server baru. Perangkat yang terakhir memakai server lama otomatis membuang data lokal lamanya saat pertama kali membuka versi ini, lalu meminta masuk lagi dan menarik data dari server baru, sehingga data lama di perangkat tidak menimpa server baru. Tidak ada yang perlu memasukkan URL.

### v39
- Tombol **📁 Buka folder Drive** kini selalu terlihat: di bagian Media & file kartu (📁 Folder Drive) dan di form Unggah media, tidak hanya setelah memilih file besar.

### v38
- **Workflow lebih bersih:** tombol link file tidak lagi memenuhi papan. Di kartu hanya ada penanda kecil `📎 3`; semua file ada di dalam kartu (klik judul kartu).
- **Form "Unggah media"** (di dalam kartu): nama file (kosong = nama asli; ekstensi otomatis ditambahkan), area seret-lepas atau klik untuk memilih file. Untuk file > 18 MB muncul tombol **Buka folder Drive** (folder kartu) lalu link Drive ditempel di form yang sama.
- Setiap file mencatat **apa, siapa, dan kapan**. Daftar diurutkan terbaru di atas, 3 teratas tampil dan sisanya lewat "Lihat N lainnya". Nama panjang dipotong (...) dan nama lengkap muncul saat di-hover. Semua anggota boleh mengunggah; hanya pengunggah (atau Koordinator) yang bisa menghapus filenya.
- Link lama di kartu tetap tampil di daftar yang sama.
- **Wajib update Code.gs (v23)** agar daftar file tersimpan di server. **Storage.gs v2** (opsional tetapi disarankan) menambah aksi `folder` supaya tombol "Buka folder Drive" langsung membuka folder kartu; tanpa itu tombol membuka folder utama market.

### v37
- Tampilan desktop lebar: di layar ≥1600px aplikasi memakai hampir seluruh lebar jendela (sebelumnya dibatasi 1440px), kolom tim lebih banyak berdampingan, panel catatan lebih lebar.
- Perbaikan: kolom Catatan/Challenge yang diperbesar tidak lagi menyusut saat mengetik; tinggi hanya bertambah mengikuti isi, dan tinggi hasil tarikan tetap dipertahankan.

### v36
- **Task belum selesai otomatis dilanjutkan.** Task Harian dari kemarin (maks. 3 hari ke belakang) yang belum dicentang — baik ⏳ on progress maupun ❌ belum dikerjakan — muncul lagi di hari ini dengan label ↪ *lanjutan dari …*. Persentase progres ikut terbawa. Task selesai, rutin, dan yang sudah dihapus tidak dibawa.
- Riwayat hari lalu tetap utuh (laporan kemarin tetap mencatat ❌/⏳). Menghapus salinan lanjutan tidak membuatnya muncul lagi. Aman dibuka dari banyak perangkat (tidak dobel). Tidak perlu update Code.gs.

### v35
- Kolom **Catatan Hari Ini** dan **Challenge / Pembelajaran** punya tombol ⤢ di pojok kanan atas untuk diperbesar (menyesuaikan isi, maks 70% layar) dan ⤡ untuk dikecilkan.

### v34
- **Penyimpanan per market:** skrip `Storage.gs` dipasang di akun Google tiap market (file masuk ke Drive market itu). Isi "URL Penyimpanan" dan "Kata sandi" di Pengaturan → Market (ada tombol Tes). Di kartu ada tombol "📎 Unggah file" yang mengunggah ke market kartu itu dan menaruh tautannya di kartu (maks ± 18 MB; lebih besar → link Drive).
- **Brief kanvas ala Milanote** di tiap kartu (tombol 🎨 Brief): kanvas bebas dengan geser/zoom (roda mouse, pinch di HP), catatan berwarna, gambar (unggah, tempel Ctrl+V, seret), dan panah antar objek yang ikut bergerak. Gambar masuk ke penyimpanan market kartu; tanpa penyimpanan, gambar diperkecil & disimpan langsung (maks 8 per brief). Tersinkron per objek; yang tidak terlibat di kartu hanya bisa melihat.
- Code.gs v22 (koleksi `wfBriefItems`). **Perlu deploy ulang Apps Script utama; Storage.gs dipasang terpisah per market.**

### v33
- **Komentar di kartu Workflow** untuk komunikasi PIC dan tim produksi (tiap komentar bisa dihapus penulisnya; Koordinator semua). Jumlah 💬 tampil di kartu.
- **Opsi Layanan** (PNGTuber, VTuber, Ilustrasi, Emote, Lainnya + teks sendiri) dengan filter layanan di papan.
- Link file di kartu berupa tombol berwarna; versi aset dinaikkan agar CSS lama tidak tertahan cache.
- Code.gs v21 (koleksi `wfComments`). **Perlu deploy ulang Apps Script.**

### v32
- **Workflow Studio (papan ala Trello)** tepat di bawah Task Harian: tahap/kolom bisa ditambah, diubah nama, dihapus sendiri; kartu punya market (opsional), PIC (memastikan update), pengerja (tim + daftar freelance), deadline, dan link file. Geser kartu (urutan & antar kolom) serta kolom lewat titik ⋮⋮, bisa dengan sentuhan.
- **Daftar Freelance** (tombol 👥) yang bisa diisi Koordinator/Admin dan dipilih sebagai pengerja.
- **Perbaikan bug centang hilang antar perangkat:** perangkat yang belum menarik data (HP lama dibuka) membuat ulang task rutin kosong lalu menimpa versi yang sudah dicentang. Kini task otomatis dikirim dengan penanda "hanya jika belum ada" dan server menolak menimpa.
- **Refresh lebih cepat:** Code.gs (v20) menyimpan salinan data di cache, jadi sinkron tidak perlu membaca sheet setiap kali.
- Code.gs v20: koleksi `wfStages`, `wfCards`, `freelancers` + hak akses (Ilustrator hanya kartu yang melibatkannya). **Perlu deploy ulang Apps Script.**

### v31
- **Target bisa diciutkan** (tombol ▾/▸ atau klik judul Target) + "Ciutkan semua / Buka semua"; pilihan diingat per perangkat.
- **Timeline jadi kalender bulanan:** tiap hari menampilkan jumlah task, kepadatan warna, dan deadline KPI 🎯. Hari kerja yang masih kosong ditandai garis putus-putus "kosong" beserta jumlahnya. Klik tanggal untuk melihat/menjadwalkan task hari itu. Task rutin otomatis tidak dihitung agar slot kosong yang sebenarnya terlihat.

### v30 — Target → KPI → Task
- **Alur baru:** Koordinator membuat **Target** (kategori Produksi / Marketing / Finansial / SDM, per market, atau target Pemasukan $) → **KPI** (PIC + deadline, bisa dibuat dari dalam Target atau langsung lalu dihubungkan) → **Task** (dibuat dari KPI, boleh dilempar ke Admin/Ilustrator, boleh diberi tanggal → muncul di Task Harian).
- **Progres otomatis**, tidak diketik: KPI selesai bila semua task tercentang; KPI selesai menambah progres Target; target Pemasukan terisi dari Laporan Market.
- **Status KPI:** ✅ selesai tepat waktu / lebih cepat, ⏳ selesai terlambat, ❌ lewat deadline & belum selesai (atau ada task dijadwalkan setelah deadline), 🔄 berjalan.
- **Halaman Weekly** kini rangkuman KPI per minggu (navigasi minggu, ringkasan angka, filter market). Task lama tanpa KPI tetap ada dan bisa dihubungkan lewat Edit.
- **Market:** filter per market di Target & KPI, tombol "+ Market" untuk market baru.
- **Hak akses:** Koordinator melihat semua; Admin melihat KPI miliknya + KPI Produksi; Ilustrator hanya KPI miliknya / yang berisi task untuknya. Target, KPI, dan market hanya diatur Koordinator; PIC mengatur task di KPI-nya.
- KPI lama (angka manual) dihapus. **Wajib deploy ulang Apps Script (`Code.gs` v19)** agar koleksi `targets` dan izin baru aktif.

### v29
- Urutan task kini digeser lewat handle titik ⋮⋮ (tahan lalu seret, sentuh & mouse), kartu lain bergeser halus; panah ↑↓ dihapus. Keyboard: fokus handle + ↑/↓.
- HP: tampilan tetap di kartu orang yang sedang dilihat setelah mengubah urutan, centang, atau sinkron (tidak lompat ke task sendiri).
- Semua kolom teks: `* ` / `- ` dan `1. ` lanjut otomatis saat Enter, Enter di poin kosong keluar dari daftar (seperti Discord).
- Animasi lebih halus: pindah halaman, kartu, modal, toast, drawer, denyut saat task dicentang; mengikuti `prefers-reduced-motion`.

**v28** — Menu geser (Timeline, Pengaturan, dll.) sekarang muncul dari sisi kanan, searah dengan tombol menu di pojok kanan atas.

**v27** — Tombol aksi kartu task tidak lagi meluber di kolom tim; tombol Hapus dipindah ke dalam jendela Edit. Kolom Catatan/Challenge di panel kanan tumbuh otomatis, scrollbar mengikuti tema gelap.

**v26** — Tampilan layar lebar (laptop & iPad): menu samping tetap terlihat, seluruh anggota tim tampil berdampingan sebagai kolom, panel kanan berisi Catatan/Challenge (tersimpan otomatis), Akan Datang, dan ringkasan Market hari ini. Deskripsi task panjang dipotong 2 baris (ketuk untuk buka). Tampilan HP tidak berubah.

**v25** — Earn Bulan Ini terisi otomatis saat Earn Today diisi (Earn Bulan Ini s/d kemarin + Earn Today), tetap bisa diubah manual. Earn Bulan Ini kembali ke 0 saat ganti bulan.

**v24** — Tanda ❌ di laporan task hanya berlaku untuk laporan sore & malam (dan tanggal yang sudah lewat). Laporan pagi/siang tidak memakai ❌; task yang belum dikerjakan ditulis tanpa tanda.

**v23** — Status task: klik centang = ✅ selesai; tombol ⏳ Progres untuk isi persentase (on progress); task tanpa centang & tanpa progres sampai jam 16.45 (atau tanggal yang sudah lewat) ditandai ❌ tidak dikerjakan. Laporan task otomatis memakai ✅ / ⏳ xx% / ❌. Catatan: kendala task yang belum selesai dijelaskan di kolom Challenge. Panel Opsi & Filter tidak lagi terpotong di HP.

**v22** — Logo baru: kotak centang (ganti logo bintang), termasuk ikon aplikasi di HP. Task Harian punya kotak "📅 Akan Datang (7 hari)" yang terhubung ke Timeline; memilih tanggal mendatang di Task Harian menampilkan task yang dijadwalkan untuk tanggal itu.

**v21** — Tampilan bahasa Inggris (bawaan) dengan tombol 🌐 untuk ganti ke Bahasa Indonesia per perangkat; isi task & template laporan tetap Bahasa Indonesia. Halaman 📅 Timeline (lihat task hari lalu & yang akan datang, pilih tanggal). Task untuk tanggal mendatang masuk Task Mingguan dan otomatis pindah ke Task Harian saat harinya tiba. Buka Discord/WhatsApp otomatis dimatikan (kembali ke copy biasa).

### v20
- Laporan untuk mentor dikirim lewat **WhatsApp**: tombol "📲 Kirim ke WhatsApp Mentor" membuka WhatsApp dengan laporan sudah terisi (pilih grup), atau langsung ke nomor mentor jika diisi di Pengaturan.
- Format laporan market diseragamkan untuk semua market: CHAT & EARN memakai "•", detail ORDER memakai ">".
- Pembuka bawaan laporan market: "Selamat malam semua ✨ Aku izin update laporan market untuk hari …".

### v19
- **Copy & Buka Discord**: setelah laporan di-copy, Discord langsung terbuka di channel tujuannya (tinggal tempel & kirim, dari akun sendiri).
- Koordinator mengatur link channel di ⚙️ Pengaturan → 🔗 Channel Discord: update studio (task & timeline), laporan market, order masuk, dan grup mentor (privat).
- Opsi per perangkat: buka lewat aplikasi Discord desktop.

### v18
- Tombol **🗑 Hapus** di jendela Edit (task harian, task mingguan, KPI, template rutin); klik 2x untuk yakin.
- Perbaikan: task rutin yang dihapus tidak muncul lagi saat aplikasi dibuka ulang.

### v17
- Template task rutin bisa diedit (task rutin hari ini yang belum dicentang ikut berubah).
- Tombol ↑ ↓ untuk mengatur urutan prioritas task harian & mingguan; laporan mengikuti urutan.
- Kartu Ringkas punya tombol ◀ ▶ dan penanda kartu ke berapa.
- Mode gelap 10% lebih gelap.
- Koordinator: tab **🌅 Timeline Tim** (salam pagi, task tiap anggota terpilih), otomatis terbuka sebelum jam 11.00.
- Koordinator: centang market yang dimasukkan ke Laporan Market (misalnya untuk grup mentor).
- Jam berjalan di atas & pengingat 12.00 (istirahat + update siang) dan 16.45 (pulang + update sore); notifikasi browser opsional.

### v16
- Laporan Discord dipisah: **📝 Laporan Task** (semua anggota) dan **📊 Laporan Market** (Admin & Koordinator), masing-masing bisa di-copy.
- **📣 Order Masuk**: pilih market, layanan, dan nominal → pengumuman siap copy. Pilihan layanan bisa diatur sendiri.
- Salam bisa dipilih: pagi (Koordinator), siang & sore (semua), malam (Koordinator & Admin).
- Catatan & Challenge untuk semua anggota.
- Template laporan **per orang** (masing-masing bisa mengubah miliknya sendiri). Template Koordinator tetap privat.

### v15
- Task harian, task mingguan, KPI, dan task rutin ditugaskan **per orang** (bukan per role). Data lama otomatis dipindah ke pemegang role-nya.
- "Task Saya" = task milikmu. "Semua Tim" dikelompokkan per orang (kamu paling atas).
- Izin: semua orang mengubah task miliknya; Admin juga mengatur task Ilustrator; Koordinator semuanya. Task Koordinator tetap privat.
- Koordinator bisa mengubah role anggota dan menugaskan market ke siapa pun yang Admin/Koordinator, termasuk dirinya sendiri.
- Laporan Discord berisi task & market milikmu sendiri.

### v14
- Market punya penanggung jawab (Admin). Admin hanya bisa mengisi market miliknya (tampil paling atas); market lain hanya dilihat. Laporan Discord Admin berisi market miliknya.
- Tambah/ubah market, koneksi Google Sheets, dan kelola anggota khusus Koordinator. Koordinator bisa menambah & menghapus anggota.
- Mode Tamu: coba aplikasi dengan data contoh, tanpa menyimpan & tanpa database.
- Tim lain: masukkan URL database sendiri di halaman login (atau buka link undangan `?db=`). Database kosong → buat akun Koordinator pertama.

### v13
- Ikon 👁 untuk melihat ketikan password (login, ganti password).
- Semua anggota bisa ganti password sendiri; Koordinator melihat riwayatnya (bukan isi password).
- Perbaikan: ganti password oleh Koordinator & centang task setelah sinkron kini selalu tersimpan.
- Spasi di ujung password saat login diabaikan.

### v12
- Sinkron Google Sheets per item (tidak saling menimpa), tarik data otomatis, status sinkron di menu.
- Login dicek server; password lama otomatis ditolak; data besar dipecah per baris.
- Catatan harian per orang; task rutin tidak dobel antar perangkat.

### v11
- Menu (☰), mode terang/gelap, dan keluar akun ada di **tombol nama kanan atas**.
- Tombol **📋 Copy Discord** di kartu peach: isi Catatan (dan Challenge untuk role yang memakainya), lalu **Simpan & Copy**. Ilustrator juga bisa langsung pakai.
- **Laporan Market**: kartu lebih jelas dengan warna tiap market, tombol **← Kembali ke Task** di atas (ikut menempel saat di-scroll) dan di bawah.
- **⚙️ Pengaturan → Pengaturan Market**: ubah nama, link, ikon, jenis isian (Komisi/Toko), dan warna kartu; bisa **+ Tambah Market** (Ko-fi, Fiverr, dll.). Semua market otomatis masuk laporan Discord lewat `{{market_blocks}}`.
- Setelah login, aplikasi selalu mulai dari Task Harian.

---

## 6. Dipakai Tim Lain (Database Sendiri)
1. Tim baru membuat Spreadsheet + Apps Script sendiri (bagian 3, langkah 1–4) di akun Google mereka.
2. Buka aplikasi → halaman login → **🏢 Database · Ganti** → tempel URL Apps Script mereka → **Pakai Database Ini**.
3. Login dengan ID/password apa saja → muncul form **Buat akun Koordinator pertama** → isi.
4. Koordinator menambah anggota di ⚙️ Pengaturan, lalu membagikan **Link untuk anggota tim** (berisi `?db=`) lewat pesan pribadi.

Data setiap tim hanya ada di spreadsheet milik tim itu sendiri.

## Alamat database tidak lagi di kode publik

`config.js` sengaja dikosongkan. Perangkat yang sebelumnya tersambung ke database bawaan otomatis memakai alamat terakhirnya, jadi tetap tersambung. Perangkat baru: tempel alamat lewat **Ganti database** di layar masuk, atau buka link undangan dari Koordinator.
