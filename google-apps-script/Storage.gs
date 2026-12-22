/**
 * Studio Task Hub — Penyimpanan File per Market (Storage.gs v5: unggah file besar langsung dari aplikasi — aksi 'startUpload' & 'finishUpload')
 *
 * Satu salinan skrip ini dipasang di AKUN GOOGLE TIAP MARKET, sehingga file masuk ke
 * Google Drive milik market itu sendiri (ruang penyimpanan terpisah-pisah).
 *
 * Cara pasang (di akun Google market):
 * 1. Buka script.google.com → Proyek baru → hapus isi editor, tempel SELURUH file ini.
 * 2. Ganti SECRET di bawah dengan kata sandi bebas (mis. "kopi-susu-123"). Simpan.
 * 3. Pilih fungsi `izinkan` di bar atas editor → klik Jalankan → Tinjau izin → pilih akun →
 *    Lanjutan → "Buka … (tidak aman)" → Izinkan. (Ini wajib dilakukan SEBELUM deploy.)
 * 4. Deploy → Deployment baru → jenis "Aplikasi web"
 *      Jalankan sebagai: Saya (akun market)
 *      Yang memiliki akses: Siapa saja
 * 5. Salin URL Aplikasi Web (…/exec).
 * 6. Di Studio Task Hub: Pengaturan → Market → isi "URL Penyimpanan" dan "Kata sandi penyimpanan".
 *
 * Kalau file ini diperbarui: jalankan `izinkan` sekali lagi (v4 butuh izin "terhubung ke layanan eksternal"),
 * lalu Deploy → Kelola deployment → ✏️ → Versi: Versi baru → Deploy.
 *
 * Catatan: file diatur "siapa saja dengan link bisa melihat" supaya tombol link dan pratinjau
 * gambar bisa dibuka anggota tim tanpa akun khusus. File ≤ 18 MB dikirim lewat skrip ini;
 * file lebih besar dikirim langsung dari aplikasi ke Drive (unggah bertahap), skrip ini hanya membuka sesinya.
 */

const SECRET = 'GANTI-DENGAN-KATA-SANDI-KAMU';
const ROOT_FOLDER_NAME = 'Studio Task Hub Files';
const MAX_BYTES = 18 * 1024 * 1024;

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function safeName_(s) {
  return String(s || 'file').replace(/[\\/:*?"<>|#%]/g, '-').trim().slice(0, 120) || 'file';
}

function getFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function rootFolder_() {
  const it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
}

/** Jalankan SEKALI dari editor untuk memberi izin akses Drive (tanpa popup deploy). */
function izinkan() {
  const root = rootFolder_();
  UrlFetchApp.fetch('https://www.google.com/generate_204', { muteHttpExceptions: true }); // memicu izin UrlFetch (v4)
  Logger.log('Izin Drive OK. Folder: ' + root.getUrl());
}

function doGet() {
  return json_({ ok: true, service: 'studio-task-hub-storage', version: 5 });
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!req.token || req.token !== SECRET) return json_({ ok: false, error: 'Kata sandi penyimpanan salah.' });
    if (req.action === 'ping') {
      const root = rootFolder_();
      return json_({ ok: true, folder: root.getUrl() });
    }
    if (req.action === 'folder') {
      const f = getFolder_(rootFolder_(), safeName_(req.folder || 'Umum'));
      return json_({ ok: true, folderUrl: f.getUrl() });
    }
    if (req.action === 'list') {
      const it = rootFolder_().getFoldersByName(safeName_(req.folder || 'Umum'));
      if (!it.hasNext()) return json_({ ok: true, files: [] });
      const fi = it.next().getFiles();
      const files = [];
      while (fi.hasNext() && files.length < 500) {
        const f = fi.next();
        try { if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
        const id = f.getId();
        files.push({ id: id, name: f.getName(), size: f.getSize(), mime: f.getMimeType(), at: f.getDateCreated().getTime(), url: 'https://drive.google.com/file/d/' + id + '/view' });
      }
      files.sort(function (a, b) { return b.at - a.at; });
      return json_({ ok: true, files: files });
    }
    if (req.action === 'thumb') {
      // gambar kecil (base64) untuk kanvas ekspor; hanya file di folder Studio Task Hub milik akun ini
      const file = DriveApp.getFileById(String(req.id || ''));
      const w = Math.max(200, Math.min(2000, Number(req.w) || 1200));
      let blob = null;
      try {
        const r = UrlFetchApp.fetch('https://drive.google.com/thumbnail?id=' + encodeURIComponent(file.getId()) + '&sz=w' + w,
          { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true, followRedirects: true });
        if (r.getResponseCode() === 200 && /^image\//.test(String(r.getHeaders()['Content-Type'] || r.getBlob().getContentType()))) blob = r.getBlob();
      } catch (e) {}
      if (!blob && /^image\//.test(file.getMimeType()) && file.getSize() < 6 * 1024 * 1024) blob = file.getBlob();
      if (!blob) return json_({ ok: false, error: 'Pratinjau gambar tidak tersedia.' });
      return json_({ ok: true, mime: blob.getContentType() || 'image/png', data: Utilities.base64Encode(blob.getBytes()) });
    }
    if (req.action === 'startUpload') {
      // sesi unggah bertahap (resumable) Drive: browser mengirim isi file langsung ke Google, tanpa batas 18 MB
      const folder = getFolder_(rootFolder_(), safeName_(req.folder || 'Umum'));
      const size = Number(req.size) || 0;
      const headers = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': String(req.mime || 'application/octet-stream') };
      if (size) headers['X-Upload-Content-Length'] = String(size);
      if (req.origin) headers.Origin = String(req.origin);
      const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,size', {
        method: 'post', contentType: 'application/json; charset=UTF-8', headers: headers, muteHttpExceptions: true,
        payload: JSON.stringify({ name: safeName_(req.name), parents: [folder.getId()] }),
      });
      const loc = r.getHeaders()['Location'] || r.getHeaders()['location'];
      if (r.getResponseCode() !== 200 || !loc) return json_({ ok: false, error: 'Gagal membuka sesi unggah (' + r.getResponseCode() + '): ' + r.getContentText().slice(0, 200) });
      return json_({ ok: true, uploadUrl: loc, folderUrl: folder.getUrl() });
    }
    if (req.action === 'finishUpload') {
      const file = DriveApp.getFileById(String(req.id || ''));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      const id = file.getId();
      return json_({ ok: true, id: id, name: file.getName(), size: file.getSize(),
        url: 'https://drive.google.com/file/d/' + id + '/view', thumb: 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1200',
        folderUrl: file.getParents().hasNext() ? file.getParents().next().getUrl() : '' });
    }
    if (req.action === 'upload') {
      const bytes = Utilities.base64Decode(String(req.data || ''));
      if (!bytes.length) return json_({ ok: false, error: 'File kosong.' });
      if (bytes.length > MAX_BYTES) return json_({ ok: false, error: 'File terlalu besar (maks 18 MB). Unggah lewat Drive lalu tempel linknya.' });
      const folder = getFolder_(rootFolder_(), safeName_(req.folder || 'Umum'));
      const mime = String(req.mime || 'application/octet-stream');
      const name = safeName_(req.name);
      const file = folder.createFile(Utilities.newBlob(bytes, mime, name));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      const id = file.getId();
      return json_({
        ok: true, id: id, name: file.getName(), size: bytes.length,
        url: 'https://drive.google.com/file/d/' + id + '/view',
        thumb: 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1200',
        folderUrl: folder.getUrl(),
      });
    }
    return json_({ ok: false, error: 'Aksi tidak dikenal.' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
