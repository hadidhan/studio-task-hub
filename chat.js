/* Studio Task Hub — Chat tim (pojok kanan bawah)
   Cadangan saat WhatsApp/Discord bermasalah. Pesan disimpan di data tim yang sama
   (wfComments dengan cardId "__chat"), jadi tidak butuh perubahan Apps Script.
   Notifikasi chat hanya muncul di chat (lencana + notifikasi perangkat), tidak di lonceng. */
(function () {
  const CHAT = '__chat';
  const $ = (id) => document.getElementById(id);
  let open = false, fastT = null, lastN = -1;

  const readKey = () => 'sth_chat_read_' + (currentUser ? currentUser.id : '');
  const notiKey = () => 'sth_chat_notified_' + (currentUser ? currentUser.id : '');
  const getNum = (k) => Number(localStorage.getItem(k) || 0);
  const msgs = () => (appState && appState.wfComments ? appState.wfComments : []).filter((m) => m.cardId === CHAT).sort((a, b) => (a.at || 0) - (b.at || 0));
  const unread = () => { const t = getNum(readKey()); return msgs().filter((m) => m.by !== currentUser.id && (m.at || 0) > t).length; };

  function ensureUI() {
    if ($('chat-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'chat-fab'; fab.type = 'button'; fab.className = 'chat-fab hidden'; fab.title = 'Chat tim';
    fab.innerHTML = '💬<span id="chat-badge" class="chat-badge hidden">0</span>';
    const panel = document.createElement('div');
    panel.id = 'chat-panel'; panel.className = 'chat-panel hidden';
    panel.innerHTML = `<div class="chat-head"><b>💬 Chat tim</b><span class="chat-sub">cadangan saat WA / Discord bermasalah</span><button type="button" class="chat-x" id="chat-close" title="Tutup">✕</button></div>
      <div class="chat-list" id="chat-list"></div>
      <div class="chat-new wf-cmt-new"><textarea id="chat-input" class="input chat-ta" rows="1" placeholder="Tulis pesan… (@ sebut orang)" autocomplete="off"></textarea><button type="button" id="chat-send" class="btn btn-primary btn-sm">Kirim</button></div>`;
    document.body.appendChild(panel);
    document.body.appendChild(fab);
    fab.addEventListener('click', () => (open ? closeChat() : openChat()));
    $('chat-close').addEventListener('click', closeChat);
    const input = $('chat-input');
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    input.addEventListener('focus', () => { cmtFileCard = null; });
    input.addEventListener('keydown', (e) => {
      if (mentionPopKey(e, input)) return;
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !touch) { e.preventDefault(); send(); }
      if (e.key === 'Escape') closeChat();
    });
    input.addEventListener('input', () => { fit(input); mentionPopUpdate(input); });
    input.addEventListener('blur', () => setTimeout(mentionPopClose, 150));
    $('chat-send').addEventListener('click', send);
  }

  function fit(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; }

  function send() {
    const input = $('chat-input');
    const text = input.value.trim();
    if (!text || !currentUser) return;
    const mentions = parseMentions(text);
    appState.wfComments.push({ id: uid('ch'), cardId: CHAT, by: currentUser.id, at: Date.now(), text, ...(mentions.length ? { mentions } : {}) });
    input.value = ''; fit(input); mentionPopClose();
    markRead(); draw(); syncToCloudIfConfigured();
  }

  function markRead() {
    const last = msgs().slice(-1)[0];
    localStorage.setItem(readKey(), String(Math.max(getNum(readKey()), last ? last.at || 0 : 0, Date.now())));
    badge();
  }

  function dayLabel(t) {
    const d = new Date(t), today = new Date();
    const y = new Date(); y.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Hari ini';
    if (d.toDateString() === y.toDateString()) return 'Kemarin';
    return d.toLocaleDateString(uiLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function draw() {
    const list = $('chat-list');
    if (!list || !open) return;
    const all = msgs().slice(-200);
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    let day = '', prevBy = '', prevAt = 0, h = '';
    all.forEach((m) => {
      const dl = dayLabel(m.at);
      if (dl !== day) { h += `<div class="chat-day"><span>${escapeHTML(dl)}</span></div>`; day = dl; prevBy = ''; }
      const mine = m.by === currentUser.id;
      const cont = prevBy === m.by && m.at - prevAt < 5 * 60000;
      const time = new Date(m.at).toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' });
      h += `<div class="chat-msg ${mine ? 'mine' : ''} ${cont ? 'cont' : ''}">${!cont && !mine ? `<div class="chat-who">${escapeHTML(wfPersonName(m.by) || m.by)}</div>` : ''}<div class="chat-bub">${mentionHTML(m.text)}<small>${time}</small>${mine || isKoordinator() ? `<button type="button" class="chat-del" data-id="${escapeHTML(m.id)}" title="Hapus pesan">✕</button>` : ''}</div></div>`;
      prevBy = m.by; prevAt = m.at;
    });
    list.innerHTML = h || '<p class="chat-empty">Belum ada pesan. Sapa tim di sini 👋</p>';
    list.querySelectorAll('.chat-del').forEach((b) => b.addEventListener('click', () => {
      appState.wfComments = appState.wfComments.filter((m) => m.id !== b.dataset.id);
      syncToCloudIfConfigured(); draw();
    }));
    if (all.length !== lastN || atBottom) list.scrollTop = list.scrollHeight;
    lastN = all.length;
  }

  function badge() {
    const b = $('chat-badge');
    if (!b || !currentUser) return;
    const n = unread();
    b.textContent = n > 9 ? '9+' : String(n);
    b.classList.toggle('hidden', !n);
    $('chat-fab').classList.toggle('has-unread', n > 0);
  }

  function openChat() {
    if (!currentUser) return;
    ensureUI();
    open = true; lastN = -1;
    $('chat-panel').classList.remove('hidden');
    $('chat-fab').classList.add('on');
    draw(); markRead();
    setTimeout(() => $('chat-input').focus(), 60);
    // saat chat terbuka: tarik pesan baru lebih sering
    clearInterval(fastT);
    fastT = setInterval(() => { if (document.visibilityState === 'visible' && typeof scheduleSync === 'function') scheduleSync(0); }, 8000);
    if (typeof scheduleSync === 'function') scheduleSync(0);
  }
  function closeChat() {
    open = false;
    clearInterval(fastT); fastT = null;
    $('chat-panel')?.classList.add('hidden');
    $('chat-fab')?.classList.remove('on');
  }

  /** dipanggil setelah sinkron / render: lencana, notifikasi perangkat untuk pesan baru */
  function chatCheck() {
    ensureUI();
    const fab = $('chat-fab');
    if (!currentUser || !appState) { fab.classList.add('hidden'); closeChat(); return; }
    fab.classList.remove('hidden');
    const all = msgs();
    let nt = getNum(notiKey());
    if (!nt) { nt = Date.now(); localStorage.setItem(notiKey(), String(nt)); } // perangkat baru: pesan lama tidak diumumkan
    const fresh = all.filter((m) => m.by !== currentUser.id && (m.at || 0) > nt);
    if (fresh.length) {
      localStorage.setItem(notiKey(), String(Math.max(...fresh.map((m) => m.at || 0))));
      const seen = open && document.visibilityState === 'visible';
      if (!seen) {
        const m = fresh[fresh.length - 1];
        const me = (m.mentions || []).includes(currentUser.id);
        osNotify(`💬 ${wfPersonName(m.by) || m.by}${me ? ' menyebutmu' : ''} · Chat tim`, fresh.length > 1 ? `${fresh.length} pesan baru — ${m.text}` : m.text, 'chat', { chat: 1 });
        fab.classList.remove('bump'); void fab.offsetWidth; fab.classList.add('bump');
      }
    }
    if (open) { draw(); if (document.visibilityState === 'visible') markRead(); }
    badge();
  }

  window.chatCheck = chatCheck;
  window.chatOpen = openChat;
  document.addEventListener('visibilitychange', () => { if (open && document.visibilityState === 'visible') markRead(); });
  // tampilkan tombol setelah login / saat render
  setInterval(() => { try { if (currentUser && appState) chatCheck(); else if ($('chat-fab')) $('chat-fab').classList.add('hidden'); } catch (e) {} }, 4000);
  setTimeout(() => { try { chatCheck(); } catch (e) {} }, 800);
})();
