/* Studio Task Hub: tampilan cozy (Luxia).
   Tampilan saja: data, hak akses, dan sinkron tetap dari app.js (appState, currentUser, syncToCloudIfConfigured).
   Sudah ada: login, sambutan, urgent, rencana, task hari ini, laporan task, project, lonceng, target dan KPI, dashboard. Halaman lain masih dibuka dengan tampilan lama. */
{
const C=document.getElementById('cozy'),$=i=>C.querySelector('#'+i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,EZ='cubic-bezier(.22,1,.36,1)';
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),pick=a=>a[Math.floor(Math.random()*a.length)],R=document.documentElement.style;
const WAKTU=['pagi','siang','sore','malam'],STUDIO='Studio Task Hub';
/* Tema mengikuti jam: pagi 04.00, siang 11.00, sore 15.00, malam 18.00 */
const kini=(j=new Date().getHours())=>j<4?3:j<11?0:j<15?1:j<18?2:3;let w=kini();
let HARI=getTodayISO(),NAMA='',L=null,masuk=false,buka='';

/* ---------- data asli, dibaca langsung dari appState ---------- */
const TANPA='__none';   // task lama tanpa orang, hanya terlihat oleh Koordinator
const orang=()=>appState.users||[],milik=t=>userById(t.assignee)?t.assignee:TANPA;
const TL=o=>currentUser?byOrder(liveDaily().filter(t=>t.date===getTodayISO()&&milik(t)===o)):[];
const aku=()=>currentUser?.id,cariT=id=>{const t=appState.dailyTasks.find(t=>t.id===id);return t&&{t,o:milik(t)}};
/* Siapa mengatur siapa memakai aturan asli: Koordinator semua, Admin dirinya dan Ilustrator, Ilustrator dirinya sendiri */
const LIHAT=()=>{const l=assignableUsers().map(u=>u.id).filter(i=>i!==aku());return [aku(),...l,...isKoordinator()&&TL(TANPA).length?[TANPA]:[]]};
const nama=o=>o===TANPA?'Belum ditugaskan':personName(o),peran=o=>o===TANPA?'':roleShortLabel(userById(o)?.role);
const S={pg:'sambut',pilih:[],buat:[],fl:'semua',p:'',cer:{},get T(){return TL(aku())}};
const simpanS=()=>{try{localStorage.setItem('taskhub-cozy',JSON.stringify({h:HARI,u:aku(),cer:S.cer}))}catch{}};
const ubah=()=>{syncToCloudIfConfigured();segar()};
const prog=t=>t.done?100:taskProgress(t);
const hariKe=x=>Math.round((Date.parse(x)-Date.parse(getTodayISO()))/864e5);

/* Project urgent = belum selesai, dan deadline dekat atau lama tanpa update.
   shortcut: batas hari masih tetap, dipindah ke pengaturan Koordinator saat Dashboard dibangun */
const AT={due:4,diam:3};
/* Kabar terbaru: komentar atau catatan aktivitas, mana yang lebih baru */
const terakhirC=c=>[c.log?.at(-1),wfCommentsOf(c.id).at(-1),...wfFilesOf(c).map(f=>({at:f.at,text:'Menambahkan file '+f.name}))].reduce((a,b)=>b&&(b.at||0)>(a?.at||0)?b:a,null)?.text||'Belum ada catatan';
const proj=c=>{const mk=marketById(c.marketId),ada=wfInfo.stat(c)==='done';return {id:c.id,n:c.title||'Tanpa nama',s:[wfInfo.svcOf(c.service)?.label,c.subtype].filter(Boolean).join(' · ')||'Service belum diisi',
  o:(c.workers||[]).map(i=>userById(i)?.name||(appState.freelancers||[]).find(f=>f.id===i)?.name).filter(Boolean).join(', ')||(c.pic?personName(c.pic):'Belum ada pengerja'),
  m:mk?.name||'',due:c.due?hariKe(c.due):Infinity,diam:Math.max(0,Math.floor((Date.now()-wfInfo.lastAct(c))/864e5)),prog:ada?100:c.progress||0,usai:ada,jeda:!!c.paused&&!ada,prio:!!c.prio,up:terakhirC(c),
  w:mk?.color||'#7f9fd1',img:wfInfo.thumb(c,600),tahap:wfInfo.stageTitle(c),baru:wfInfo.stat(c)==='new',kurang:wfInfo.missing(c),rv:(c.revisions||[]).filter(r=>!r.done).length,pegang:!!mk&&mk.ownerId===aku(),c}};
/* Ilustrator hanya melihat project yang melibatkan dirinya. Admin melihat market yang dipegangnya lebih dulu. Koordinator melihat semua */
function URG(){if(!currentUser)return [];const il=currentUser.role==='ilustrator',ad=currentUser.role==='admin';
  return (appState.wfCards||[]).filter(c=>!c.paused&&!c.removed&&wfInfo.stat(c)!=='done'&&(!il||wfInvolves(c,aku()))).map(proj).filter(o=>o.due<=AT.due||o.diam>=AT.diam)
    .sort((a,b)=>(ad?b.pegang-a.pegang:0)||b.prio-a.prio||(a.due>AT.due)-(b.due>AT.due)||(a.due>AT.due?b.diam-a.diam:a.due-b.due))}
const dl=o=>o.due===Infinity?'Belum ada deadline':o.due<0?`Lewat ${-o.due} hari`:o.due?`${o.due} hari lagi`:'Hari ini',kapan=o=>o.due<=AT.due?dl(o):`${o.diam} hari tanpa update`;
const tgl=x=>new Date(x+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
const gbr=o=>o.img?`<img src="${esc(o.img)}" alt="" referrerpolicy="no-referrer" onerror="this.replaceWith(this.dataset.h)" data-h="${esc(o.n[0])}">`:esc(o.n[0]);

/* ---------- ucapan: tiap daftar bermaksud sama dan dipakai bergantian ---------- */
const UCAPAN={
  timbantu:['Satu task {o} beres!','Mantap, {o} makin ringan.','Oke, task {o} sudah kucentang.'],
  timberi:['Sip, sudah kutitipkan ke {o}.','Oke, {o} dapat task baru.','Siap, masuk ke daftar {o}.'],
  waktu:['Kelihatan semua harinya di sini.','Klik satu hari untuk melihat isinya.','Hari yang kosong bisa kamu isi rencana.'],
  dash:['Mau atur apa hari ini?','Semua yang bisa kamu atur ada di sini.','Santai, kita rapikan satu per satu.'],
  dashsimpan:['Oke, sudah kusimpan!','Sip, sudah berubah.','Siap, tercatat.'],
  istirahat:['Sudah waktunya istirahat. Makan dulu, yuk!','Istirahat dulu, ya. Jangan lupa kirim update siang.'],
  pulang:['Sebentar lagi pulang. Jangan lupa kirim update sore, ya!','Yuk, rapikan task dan kirim laporan sore.'],
  jurnal:['Yuk, kita lihat dulu hasilnya, baru susun langkah berikutnya.','Tidak perlu semuanya dibereskan. Pilih yang paling penting saja.','Santai saja. Kita tengok sebentar, lalu rencanakan.'],
  jurnalisi:['Oke, kutulis di rencana.','Sip, masuk rencana!','Siap, itu langkah yang bagus.'],
  jurnaltutup:['Rencananya sudah kusimpan. Istirahat yang enak, ya!','Besok tinggal mulai. Kerja bagus hari ini!','Semua sudah tercatat. Sekarang santai dulu, yuk.'],
  pagi:['Senang kamu datang. Hari ini pasti bisa, pelan-pelan saja.','Pagi yang bagus untuk mulai hal baru. Yuk!','Tarik napas dulu, lalu kita mulai bersama.','Semoga harimu ringan dan lancar, ya.','Satu langkah kecil dulu. Sisanya menyusul.','Aku sudah menunggu kamu. Semangat hari ini!'],
  siang:['Senang kamu datang. Yuk, isi siang ini dengan hal baik.','Sudah makan siang? Kalau sudah, yuk kita lanjut!','Setengah hari lagi. Kamu pasti bisa.','Siang ini kita santai tapi jalan terus, ya.','Jangan lupa minum dulu, baru kita mulai.','Kamu datang di waktu yang pas. Semangat!'],
  sore:['Senang kamu datang. Sedikit lagi, kamu sudah sejauh ini.','Sore yang tenang untuk merapikan pekerjaan.','Tinggal sedikit lagi, aku temani sampai selesai.','Kerjakan yang penting saja, sisanya bisa besok.','Kamu sudah hebat hari ini. Yuk, satu dorongan lagi.','Sore ini pelan-pelan saja, yang penting jalan.'],
  malam:['Senang kamu datang. Kerjakan yang ringan saja, ya.','Malam ini santai saja, aku temani.','Jangan terlalu larut, ya. Istirahat juga penting.','Selesaikan yang kecil dulu, lalu tidur nyenyak.','Tenang, tidak perlu buru-buru malam ini.','Terima kasih masih semangat sampai malam.'],
  urgent:['Jangan lupa dicek dan segera dikerjakan, ya. Biar client senang dan orderan datang lagi!','Yang ini butuh perhatianmu dulu. Client yang puas pasti balik lagi!','Tolong dicek satu-satu, ya. Makin cepat beres, makin senang client-nya!','Mereka sudah menunggu kabar. Yuk dicek, biar orderan berikutnya cepat datang!','Coba lihat yang paling dekat deadline-nya dulu, ya. Client senang, rezeki lancar!','Jangan sampai kelewat, ya. Update kecil saja sudah bikin client tenang!'],
  tanya:['Hari ini mau mengerjakan apa?','Mau mulai dari mana hari ini?','Hari ini kita kerjakan apa, ya?','Apa yang mau kamu selesaikan hari ini?'],
  pilih:['Pilih aja, atau bikin sendiri.','Pilih yang kamu suka, boleh juga bikin baru.','Ambil beberapa saja, tidak perlu banyak.'],
  siap:['Siap bekerja!','Ayo mulai!','Kita berangkat!','Saatnya berkarya!','Semangat, {n}!'],
  task:['Semangat! Mulai dari yang paling enak dulu.','Satu dulu, baru lanjut ke berikutnya.','Aku temani dari sini, ya!','Pelan-pelan saja, yang penting jalan.','Hari ini pasti beres. Yuk!','Pilih satu, lalu fokus. Kamu bisa!'],
  kosong:['Tulis satu task dulu, yang kecil juga boleh.','Masih kosong. Mau mulai dari apa?','Yuk, catat satu hal yang mau dikerjakan.'],
  beres:['Semua beres. Kamu hebat!','Sudah selesai semua. Santai dulu, yuk!','Tidak ada yang tersisa. Keren!'],
  centang:['Mantap! Tinggal {s} lagi, kamu pasti bisa.','Keren! {s} lagi, lalu selesai.','Nah, gitu dong! Sisa {s} lagi.','Hebat! Lanjut, masih {s} lagi.','Asyik! {s} lagi dan hari ini beres.','Cepat juga kamu! Tinggal {s}.','Satu beres! Sisanya {s}, santai saja.','Aku bangga! {s} lagi, ya.'],
  batal:['Tidak apa-apa, nanti kita lanjut lagi.','Oke, kita kerjakan lagi nanti.','Santai, belum selesai juga tidak apa-apa.'],
  catat:['Oke, sudah kucatat!','Sip, masuk daftar!','Siap, sudah kutulis.','Tercatat! Yuk dikerjakan.'],
  semua:['Ini semua project kita.','Cari apa? Semuanya ada di sini.','Yang paling urgent kutaruh paling atas.'],
  kpi:['Mau naik ke puncak yang mana hari ini?','Targetnya tidak bisa kita paksa, tapi usahanya bisa. Yuk!','Pilih satu gunung, lalu kita naik pelan-pelan.'],
  kpimepet:['{k} tinggal {d} hari. Yuk, dikejar!','Jangan lupa {k}, sisa {d} hari lagi!','{k} butuh kamu, deadline-nya {d} hari lagi.'],
  kpilewat:['{k} sudah lewat deadline. Tidak apa-apa, kita kejar pelan-pelan.','{k} agak tertinggal. Yuk, kita selamatkan!'],
  kpijalan:['Kita naik satu pos dulu, ya.','Puncaknya di ujung jalan. Yuk, lanjut!','Tiap pos yang lewat bikin kita makin dekat.'],
  kpitask:['Pilih satu langkah, lalu masukkan ke hari ini.','Langkah kecil juga tetap maju!','Yang mana mau dikerjakan hari ini?'],
  kpimekar:['Hore! {k} selesai!','{k} beres! Satu pos lagi terlewati.','Keren, {k} sudah selesai!'],
  kpipuncak:['Kita sampai di puncak! Semua KPI selesai!','Puncak! Lihat, kamu mendaki sejauh ini!','Hore, sampai juga! Semua usahanya selesai!'],
  kpitumbuh:['Satu langkah lebih dekat! Mantap.','Maju terus untuk {k}!','Bagus! Lanjut ke langkah berikutnya.'],
  kpihari:['Sip, sudah masuk task hari ini!','Oke, kita kerjakan hari ini!'],
  projectbaru:['{p} sudah masuk. Kita mulai dari brief-nya, ya!','Order baru! Semoga {p} suka hasilnya.','{p} siap dikerjakan. Lengkapi brief-nya dulu, yuk.'],
  proyek:['Semangat mengerjakan punya {p}!','Yuk, kita bikin {p} senang!','Ini semua tentang {p}. Cek brief-nya dulu, ya.','{p} pasti suka hasilnya nanti!'],
  progres:['Sip, progresnya sudah kucatat!','Maju terus! Sudah kusimpan.','Bagus, makin dekat ke selesai!'],
  update:['Update-nya sudah kucatat!','Sip, kabarnya sudah masuk.','Terima kasih sudah memberi kabar!'],
  file:['File-nya sudah masuk!','Sip, file-nya sudah kusimpan di sini.'],
  revisi:['Revisinya sudah kucatat!','Oke, revisinya masuk daftar.'],
  revisiok:['Revisinya beres. Keren!','Satu revisi selesai. Mantap!'],
  aman:['Mantap! {p} tidak urgent lagi.','Lega! {p} sudah aman.','{p} sudah aman. Terima kasih, ya!'],
  tuntas:['Selesai! {p} pasti senang.','{p} tuntas! Semoga order lagi.','Hore, {p} selesai!'],
  belumj:['Yayy, hari ini selesai!','Yayy, selesai untuk hari ini!','Hore, hari ini sampai sini dulu!','Yayy, waktunya pulang, {n}!'],
  istj:['Selamat istirahat makan siang!','Selamat istirahat makan siang, {n}!'],
  ist:['Makan yang enak dulu, ya. Sisanya kita lanjut lagi setelah ini.','Kerja pagi ini sudah bagus. Isi tenaga dulu, nanti kita lanjut!','Istirahat dulu sebentar. Task-nya menunggu dengan sabar, kok.','Taruh dulu kerjanya, nikmati makan siangmu. Sampai nanti!'],
  belum:['Tak apa belum semuanya beres. Besok kita usahakan lebih baik. Semangat!','Tidak apa-apa masih ada yang tersisa. Besok kita lanjut lebih baik lagi, ya!','Kamu sudah berusaha hari ini. Sisanya kita coba lagi besok. Semangat!','Belum selesai semua juga tidak apa-apa. Istirahat dulu, besok kita kejar bersama!','Yang tersisa bisa menunggu besok. Kita usahakan lebih baik, ya. Semangat!'],
  yayj:['Yayy, {n}!','Hore, {n}!','Hebat, {n}!','Selesai, {n}!','Keren banget, {n}!'],
  nrev:['{o} menyebutmu di revisi {p}. Dicek dulu, ya.','Ada revisi {p} dari {o} untukmu. Lihat lonceng, yuk.'],
  ncmt:['{o} menyebutmu di {p}. Ada di lonceng, ya.','Ada komentar dari {o} untukmu, soal {p}.'],
  nrevdone:['{o} sudah menyelesaikan revisi {p}!','Revisimu di {p} sudah dibereskan {o}.'],
  yay:['Kamu berhasil menyelesaikan hari ini. Istirahat yang enak, ya.','Semua task beres! Sekarang waktunya santai.','Hari ini milikmu. Terima kasih sudah berusaha!','Tidak ada yang tersisa. Kamu pantas istirahat.','Satu hari hebat lagi selesai. Sampai besok, ya!','Lihat, semuanya selesai! Aku bangga sama kamu.','Kerja bagus hari ini. Jangan lupa makan enak!','Beres semua! Tutup laptopnya, nikmati harimu.','Kamu menepati semua rencanamu hari ini. Luar biasa!','Selesai dengan baik. Besok kita lanjut lagi, ya.']};
const KU='taskhub-ucapan';let giliran={};try{giliran=JSON.parse(localStorage.getItem(KU))||{}}catch{}
/* Semua kalimat dipakai sekali sebelum ada yang berulang */
function ucap(k,v={}){const l=UCAPAN[k];let g=(Array.isArray(giliran[k])?giliran[k]:[]).filter(i=>i<l.length);if(g.length>=l.length)g=g.slice(-1);const i=pick(l.map((_,i)=>i).filter(i=>!g.includes(i)));giliran[k]=[...g,i];try{localStorage.setItem(KU,JSON.stringify(giliran))}catch{}return l[i].replace(/\{(\w)\}/g,(_,x)=>({n:NAMA,p:S.pn,s:sisa(),...v})[x])}

/* ---------- tanaman di pot ---------- */
const leaf=(x,y,r,c)=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C8-16 26-18 36-8 28 6 12 8 0 0Z" fill="${c}"/>`;
$('plant').innerHTML=[0,1,2,3].map(i=>{const y=262-i*26;return `<g class="g" style="transform-origin:108px ${y}px"><path d="M108 ${y}V${y-28}" stroke="#3b7d4b" stroke-width="5"/>${leaf(108,y-14,-14,'#4f9d5d')}${leaf(108,y-20,-150,'#69b573')}</g>`}).join('')
 +`<g class="g" style="transform-origin:108px 150px">${[0,72,144,216,288].map(a=>`<ellipse cx="108" cy="137" rx="9" ry="13" fill="#f59fb0" transform="rotate(${a} 108 150)"/>`).join('')}<circle cx="108" cy="150" r="7" fill="#f4b63f"/></g>`;

$('mekar').innerHTML=$('plant').lastElementChild.innerHTML;
const sisa=()=>S.T.filter(t=>!t.done).length;
const grow=()=>{const a=S.T.length,l=a?Math.floor((a-sisa())/a*3):0;[...$('plant').children].forEach((g,i)=>g.classList.toggle('on',i<4?i<=l:a>0&&!sisa()))};
const kata=(e,t,d=0)=>{const a=t.split(' ');e.innerHTML=a.map((x,i)=>`<span class="w" style="animation-delay:${d+i*60}ms">${esc(x)}</span>`).join(' ');L?.bicara(d+a.length*60+500);return d+a.length*60};
const ck='<span class="ck"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="m4 13 5 5L20 6"/></svg></span>';

/* ---------- isi halaman ---------- */
const MIRING=[-2.5,2,2.5,-2,1.5,-1.5],GESER=['0 0','0 8px','-6px 0','6px 8px','-20px 4px','0 6px'],MAKS=6;
function awan(){const u=URG();$('awan').dataset.k=u.map(o=>o.id).join();$('awan').innerHTML=u.slice(0,MAKS).map((o,i)=>`<div class="ap a${i+1}" style="--g:${GESER[i]}"><button data-o="${esc(o.id)}" style="--r:${MIRING[i]}deg;--t:${2.6+i*.37}s;--d:${-i*1.3}s"><h3>${esc(o.n)}${o.prio?BND:''}</h3><b class="${o.due<0?'x':''}">${kapan(o)}</b><small>${esc(o.s)}, ${esc(o.o)}</small></button></div>`).join('')}
/* Yang belum selesai sudah dipindah otomatis ke hari ini oleh app.js. Yang tidak dipilih di sini ditunda ke besok */
const kemarin=()=>S.T.filter(t=>isCarried(t)&&!t.done);
/* Saran: langkah KPI milikku dari deadline terdekat, satu per KPI */
function saran(){const ada=new Set();return (appState.weeklyTasks||[]).filter(x=>x.assignee===aku()&&!x.done&&!x.promoted&&!x.removed&&kpiById(x.kpiId)&&!(x.scheduledDate>getTodayISO()))
  .map(x=>({x,k:kpiById(x.kpiId)})).sort((a,b)=>(a.k.deadline||'9').localeCompare(b.k.deadline||'9')).filter(a=>!ada.has(a.k.id)&&ada.add(a.k.id)).slice(0,3)}
const opsi=(id,t,k)=>`<button class="q" role="checkbox" aria-checked="${S.pilih.includes(id)}" data-p="${esc(id)}">${ck}<span>${esc(t)}<small>${esc(k)}</small></span></button>`;
function rencana(){const isi=(i,h)=>{$(i).innerHTML=h;$(i).parentNode.hidden=!h};
  isi('kemarin',kemarin().map(t=>opsi('k'+t.id,t.title,prog(t)?`Sudah ${prog(t)}%`:'Belum dimulai')).join(''));
  isi('kpi',saran().map(({x,k})=>opsi('p'+x.id,x.title,k.title+(k.deadline?', '+dl({due:hariKe(k.deadline)}).toLowerCase():''))).join(''));
  $('buat').innerHTML=S.buat.map((t,i)=>`<button class="q" role="checkbox" aria-checked="true" data-b="${i}" aria-label="Batalkan ${esc(t)}">${ck}<span>${esc(t)}</span></button>`).join('');$('kmb').hidden=!URG().length;hitung()}
const baruP=()=>S.pilih.filter(p=>p[0]==='p').length+S.buat.length;
const hitung=()=>{const n=baruP(),b=$('mulai');b.disabled=!n&&!S.T.length;b.textContent=n?`Oke, buat ${n} task`:S.T.length?'Ke halaman task':'Pilih dulu task-nya'};
const ket=t=>{const k=kpiById(t.kpiId),c=t.wfCardId&&(appState.wfCards||[]).find(c=>c.id===t.wfCardId);return [k?'KPI: '+k.title:t.isRoutine||t.routineId?'Rutin':isCarried(t)?'Lanjutan kemarin':'',c?'Project: '+c.title:'',t.notes?.[t.date]?'Ada catatan':'',prog(t)&&!t.done?prog(t)+'%':''].filter(Boolean).join(' · ')};
function pilihanKPI(t){const l=(appState.kpis||[]).filter(k=>kpiVisible(k)||k.id===t.kpiId),g=new Map();for(const k of l){const n=targetById(k.targetId)?.title||'KPI lain';g.set(n,[...g.get(n)||[],k])}
  return '<option value="">Tidak tersambung</option>'+[...g].map(([n,a])=>`<optgroup label="${esc(n)}">${a.map(k=>`<option value="${esc(k.id)}"${k.id===t.kpiId?' selected':''}>${esc(k.title)}</option>`).join('')}</optgroup>`).join('')}
/* Langkah KPI yang dijadwalkan (kpiTaskId) tetap milik KPI-nya, jadi sambungannya tidak diganti dari sini */
function dalam(t){const o=milik(t),l=LIHAT().filter(x=>x!==TANPA);return `<label>Judul<input class="in" data-f="title" maxlength="200" value="${esc(t.title)}"></label><label>Progres${geser(`data-f="prog" value="${prog(t)}"`)}</label><div class="dua">${l.length>1?`<label>Dikerjakan oleh<select class="in" data-f="o">${o===TANPA?'<option value="" selected>Belum ditugaskan</option>':''}${l.map(x=>`<option value="${esc(x)}"${x===o?' selected':''}>${esc(nama(x))}</option>`).join('')}</select></label>`:''}${t.kpiTaskId?'':`<label>Tersambung ke KPI<select class="in" data-f="kt">${pilihanKPI(t)}</select></label>`}</div><label>Deskripsi<textarea class="in" rows="2" data-f="desc" placeholder="Penjelasan task ini">${esc(t.desc||'')}</textarea></label><label>Catatan untuk laporan<textarea class="in" rows="3" maxlength="1000" data-f="note" placeholder="Apa saja yang sudah dikerjakan? Satu baris satu hal">${esc(t.notes?.[t.date]||'')}</textarea></label><div class="d3">${kpiVisible(kpiById(t.kpiId))?'<button class="tx" data-a="bukak">Buka KPI-nya</button>':''}<button class="del">${t.kpiTaskId?'Keluarkan dari hari ini':'Hapus task'}</button></div>`}
const baris=t=>`<div class="t${buka===t.id?' open':''}" data-id="${esc(t.id)}"><div class="ln"><button class="q" role="checkbox" aria-checked="${!!t.done}">${ck}<span>${esc(t.title)}<small>${esc(ket(t))}</small></span></button><button class="ed" aria-label="Edit ${esc(t.title)}" aria-expanded="${buka===t.id}"><svg viewBox="0 0 16 12" aria-hidden="true"><path d="M1.500 2h13L8 11Z"/></svg></button></div><div class="dt"><div>${dalam(t)}</div></div></div>`;
const geser=a=>`<span class="gs"><input type="range" min="0" max="100" step="1" aria-label="Progres" ${a}><i class="tr"><i class="is"></i></i><i class="mv" aria-hidden="true"><i class="jp"></i><output><span><svg viewBox="0 0 46 58"><path d="M23 58C20 47 1 40 1 22.500a22 22 0 1 1 44 0C45 40 26 47 23 58Z"/></svg><b></b></span></output></i></span>`;
/* Jempol mengejar jari dengan pegas; pin tertinggal di belakang arah geser, lalu berayun kembali tegak */
const GS=new WeakMap();
function atur(i,v){if(v!==undefined)i.value=v;const g=i.parentNode,mv=g.querySelector('.mv'),is=g.querySelector('.is'),bl=g.querySelector('output'),t=i.value/100;let s=GS.get(i);const awal=!s;if(awal)GS.set(i,s={x:t,v:0,a:0,w:0});s.t=t;mv.querySelector('.jp').textContent=bl.querySelector('b').textContent=i.value+'%';
  const gambar=()=>{mv.style.left=`calc(25px + ${s.x}*(100% - 50px))`;is.style.width=`calc(25px + ${s.x}*(100% - 50px))`;bl.style.transform=`rotate(${s.a}deg)`};
  if(awal||calm){s.x=t;return gambar()}if(s.jalan)return;s.jalan=true;let k=performance.now();
  requestAnimationFrame(function f(n){let d=Math.min(.05,Math.max(0,(n-k)/1000));k=n;for(;d>0;d-=.008){const h=Math.min(d,.008);s.v+=((s.t-s.x)*520-s.v*42)*h;s.x+=s.v*h;const q=Math.max(-28,Math.min(28,-s.v*28));s.w+=((q-s.a)*150-s.w*9)*h;s.a+=s.w*h}
    if(Math.abs(s.t-s.x)<.0005&&Math.abs(s.v)<.002&&Math.abs(s.a)<.15&&Math.abs(s.w)<1){s.x=s.t;s.v=s.a=s.w=0;s.jalan=false;return gambar()}gambar();if(i.isConnected)requestAnimationFrame(f);else s.jalan=false})}
/* Pin hanya muncul kalau benar-benar digeser, bukan saat hover atau klik */
{let g=null;addEventListener('pointerdown',e=>{if(e.target.matches?.('.gs input'))g={e:e.target.parentNode,x:e.clientX}});addEventListener('pointermove',e=>{if(g&&Math.abs(e.clientX-g.x)>4)g.e.classList.add('seret')});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{g?.e.classList.remove('seret');g=null})}
/* Koordinator dan Admin melihat task timnya di bawah task sendiri; pilihan di atas menyaring satu orang */
const TAMPIL=()=>{const l=LIHAT();return S.fl!=='semua'&&l.includes(S.fl)?[S.fl]:l},bul=o=>`<i class="bl" aria-hidden="true">${esc(nama(o)[0].toUpperCase())}</i>`,hit2=l=>l.length?`${l.filter(t=>t.done).length} dari ${l.length}`:'Belum ada task';
const kepalaO=o=>`${bul(o)}<h3>${esc(nama(o))}${o===aku()?' (kamu)':''}<small>${esc(peran(o))}</small></h3><span data-n="${esc(o)}"></span>`;
const kunciTim=()=>TAMPIL().concat('|',LIHAT()).map(o=>o==='|'?o:o+nama(o)+peran(o)).join();let timL='';
function isiTim(){timL=kunciTim();const l=LIHAT(),V=TAMPIL(),tim=l.length>1;$('ft').hidden=!tim;$('ft').innerHTML=[['semua','Semua'],...l.map(o=>[o,o===aku()?'Aku':nama(o)])].map(([k,t])=>`<button data-fl="${esc(k)}" aria-pressed="${k==='semua'?V.length===l.length:V.length===1&&V[0]===k}">${esc(t)}</button>`).join('');
  $('og0').hidden=!V.includes(aku());$('oh0').hidden=!tim;$('oh0').innerHTML=kepalaO(aku());
  $('tim').innerHTML=V.filter(o=>o!==aku()).map(o=>`<section class="grp og"><div class="oh">${kepalaO(o)}</div><div class="grp" data-l="${esc(o)}"></div>${o===TANPA?'':`<form class="add"><input class="in" data-beri="${esc(o)}" placeholder="Beri task ke ${esc(nama(o))}" aria-label="Beri task ke ${esc(nama(o))}" maxlength="200" enterkeyhint="done" autocomplete="off"><button aria-label="Tambah"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></form>`}</section>`).join('')}
function saring(k){S.fl=k;isiTim();daftar();$('ft').querySelector('[aria-pressed=true]').focus({preventScroll:true});if(!calm)[...$('task').querySelectorAll('.og')].filter(e=>!e.hidden).forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:440,delay:i*60,easing:EZ,fill:'backwards'}))}
const wadah=o=>o===aku()?$('list'):[...$('tim').querySelectorAll('[data-l]')].find(e=>e.dataset.l===o),barisDi=id=>[...$('task').querySelectorAll('.t')].find(e=>e.dataset.id===id);
/* Baris meluncur ke tempat barunya */
function daftar(){const W=$('task').querySelector('.sh'),y=new Map([...W.querySelectorAll('.t')].map(e=>[e.dataset.id,e.getBoundingClientRect().top])),ada=new Set(),f=document.activeElement;
  for(const o of TAMPIL()){const l=wadah(o);if(!l)continue;let k=null;for(const t of[...TL(o)].sort((a,b)=>!!a.done-!!b.done)){ada.add(t.id);let e=barisDi(t.id);if(e&&e.parentNode!==l){e.remove();e=null}if(!e){l.insertAdjacentHTML('beforeend',baris(t));e=l.lastElementChild;atur(e.querySelector('[type=range]'))}
    // hanya dipindah bila urutannya berubah, supaya kolom yang sedang diketik tidak kehilangan fokus
    if((k?k.nextElementSibling:l.firstElementChild)!==e)k?k.after(e):l.prepend(e);k=e}}
  for(const e of W.querySelectorAll('.t'))if(!ada.has(e.dataset.id))e.remove();if(f?.isConnected&&f!==document.activeElement)f.focus({preventScroll:true});
  if(!calm)for(const e of W.querySelectorAll('.t')){const a=y.get(e.dataset.id),b=e.getBoundingClientRect().top;if(a===undefined)e.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:400,easing:EZ});else if(Math.abs(a-b)>1)e.animate([{transform:`translateY(${a-b}px)`},{transform:'none'}],{duration:500,easing:EZ})}
  segar()}
function segar(){const V=TAMPIL(),A=V.flatMap(o=>TL(o)),n=A.length,d=A.filter(t=>t.done).length;for(const e of $('task').querySelectorAll('[data-n]'))e.textContent=hit2(TL(e.dataset.n));$('pct').textContent=n?`${d} dari ${n} task selesai`:'Belum ada task';$('maju').firstChild.style.width=(n?d/n*100:0)+'%';grow()}
function isiBaris(t){const e=barisDi(t.id);if(!e)return;const q=e.querySelector('.q'),h=`${esc(t.title)}<small>${esc(ket(t))}</small>`;q.setAttribute('aria-checked',!!t.done);if(q.lastElementChild.dataset.h!==h){q.lastElementChild.innerHTML=h;q.lastElementChild.dataset.h=h}
  const R=e.querySelector('[type=range]');if(!e.contains(document.activeElement)){const D=e.querySelector('.dt>div'),k=[t.title,t.desc,t.notes?.[t.date],t.assignee,t.kpiId,prog(t)].join('|');if(D.dataset.k!==undefined&&D.dataset.k!==k){D.innerHTML=dalam(t);atur(D.querySelector('[type=range]'))}D.dataset.k=k}else if(document.activeElement!==R)atur(R,prog(t))}
const tandaC=o=>o.up+'|'+o.c.lastAct,sudahC=o=>S.cer[o.id]===tandaC(o);
function urgent(){const U=URG(),n=U.length,V=Math.max(innerHeight,560),hp=innerWidth<900,muat=hp?99:Math.max(3,Math.floor((V*.54-134)/60)),u=U.slice(0,muat);$('uj').textContent=n?`${n} project urgent`:'Tidak ada yang urgent';$('sm2').textContent=n>u.length?`${n-u.length} lagi di semua project`:'Semua project';
  const h=u.map((o,i)=>`<button class="u${sudahC(o)?' lihat':''}" data-o="${esc(o.id)}" style="--o:${hp?1:Math.max(.3,1-i*.14)}"><i class="th${o.due<0?' x':''}">${gbr(o)}</i><span>${esc(o.n)}${o.prio?BND:''}<small><b class="${o.due<0?'x':''}">${kapan(o)}</b></small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join('');if($('urg').h!==h)$('urg').innerHTML=$('urg').h=h}
/* Luxia bicara sebentar lalu diam, dan sesekali menyapa lagi */
let td,ts,tb;function omong(i,t,d=0){const e=$(i);clearTimeout(td);clearTimeout(ts);clearTimeout(tb);if(d){e.classList.add('diam');tb=setTimeout(()=>e.classList.remove('diam'),d-150)}else e.classList.remove('diam');const l=kata(e,t,d);td=setTimeout(()=>e.classList.add('diam'),l+5200);
  ts=setTimeout(()=>{if(S.pg!=='task'||document.hidden||C.querySelector('dialog[open]')||L?.keadaan.pet)return ts=setTimeout(()=>S.pg==='task'&&omong('kata',ajak()),30000);L?.aksi('senang',pick(['peace','duduk']),2600,{you:1});omong('kata',ajak())},l+40000+Math.random()*25000)}
const ajak=()=>ucap(S.T.length?sisa()?'task':'beres':'kosong');

/* ---------- pindah halaman ---------- */
const PG=['sambut','ingat','rencana','task','semua','proyek','target','tgt','kpx','dash','usai'],AWAL=['sambut','ingat','rencana'];
const sapa=()=>{const d=kata($('sambut').querySelector('h1'),`Selamat ${WAKTU[w]}, ${NAMA}!`,250);kata($('sambut').querySelector('p'),ucap(WAKTU[w]),d+200)};
const MASUK={
  sambut(){sapa();L?.dasar('senang','kucing',true)},
  ingat(){awan();kata($('pesan'),ucap('urgent'),1050);L?.dasar('biasa','duduk',true);L?.aksi('biasa','anoo',3400,{then:['senang','peace',2600,{you:1}]});L?.lihat($('awan'),2600)},
  rencana(){S.pilih=kemarin().map(t=>'k'+t.id);rencana();L?.dasar('biasa','duduk',true);kata($('rencana').querySelector('h1'),(URG().length?'':'Semua aman! ')+ucap('tanya'),500);kata($('rencana').querySelector('.st p'),ucap('pilih'),600);L?.aksi('senang','duduk',2600,{you:1})},
  task(){$('stu').textContent=STUDIO;$('tgl').textContent=new Date(getTodayISO()+'T00:00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long'});urgent();$('list').innerHTML='';isiTim();daftar();L?.dasar('biasa','duduk');omong('kata',sebutN()||ajak(),500);L?.aksi('senang','peace',3000,{you:1})},
  semua(){semua();L?.dasar('biasa','duduk');omong('kata3',ucap('semua'),400);L?.aksi('senang','duduk',1800);L?.lihat($('ls'),1800)},
  proyek(){proyek();L?.dasar('biasa','duduk');omong('kata2',ucap('proyek'),400);L?.aksi('senang','duduk',1800);L?.lihat($('rk'),1800)},
  target(){for(const g of targetL())ingatQ(g);isiT();naikT();L?.dasar('biasa','duduk');omong('kata4',sapaK(),950);L?.aksi('senang','duduk',2400,{you:1})},
  tgt(){ingatQ(TG());S.kx=sidikK();isiJalan();L?.dasar('biasa','duduk');omong('kata5',sapaK(TG().k,'kpijalan'),950);L?.aksi('senang','duduk',2200);L?.lihat($('pt'),1800);const k=S.lalu==='kpx';requestAnimationFrame(()=>{if(S.pg!=='tgt')return;if(!k){jejak(true);keGiliran(true)}setTimeout(()=>S.pg==='tgt'&&majuJ(),k||calm?0:2100)})},
  kpx(){$('kx').innerHTML='';isiX();$('kx').scrollTop=0;L?.dasar('biasa','duduk');omong('kata6',ucap('kpitask'),800);L?.aksi('senang','duduk',2200);L?.lihat($('kx'),1800)},
  usai(){const d=kata($('usai').querySelector('h1'),ucap(sisa()?'belumj':'yayj'),450);kata($('usai').querySelector('p'),ucap(sisa()?'belum':'yay'),d+200);L?.dasar('senang','kucing');L?.aksi('senang','kucing',3000,{you:1,then:['malu','hati',4500,{you:1}]});setTimeout(()=>S.pg==='usai'&&confetti(),calm?0:500)}};
const WC=['#e8577a','#1c7c8c','#fff','#f28c38','#3f9464','#7a5bc7'];
function confetti(){if(calm)return;const W=innerWidth,V=innerHeight;for(let i=0;i<80;i++){const e=document.createElement('i'),x=Math.random()*W,g=(Math.random()-.5)*220,p=(Math.random()<.5?-1:1)*(400+Math.random()*700);e.className='cf';e.style.cssText=`left:${x}px;top:-24px;background:${WC[i%6]};${i%3?'':'width:11px;height:11px;border-radius:50%'}`;$('fx').append(e);
  e.animate([{transform:'none'},{transform:`translate(${g}px,${V*.5}px) rotate3d(1,.6,.4,${p*.5}deg)`,offset:.45},{transform:`translate(${g*.3}px,${V+60}px) rotate3d(1,.6,.4,${p}deg)`}],{duration:2600+Math.random()*2200,delay:Math.random()*2600,easing:'cubic-bezier(.3,.2,.6,1)',fill:'backwards'}).onfinish=()=>e.remove()}}
let cerita,tataL=null;
function tataT(lebar){if(tataL===lebar)return;tataL=lebar;const T=$('task'),l=T.querySelector('.l'),r=T.querySelector('.r'),k=T.querySelector('.kk'),u=T.querySelector('.ur');if(lebar){l.prepend($('stu'));$('sm2').before(k,u)}else{r.querySelector('.st').prepend($('stu'));l.prepend(k,u)}if(S.pg==='task')urgent()}
/* Tempat duduk Luxia dan letak papan untuk tiap halaman */
function ukur(p,lompat){
  const gu=p==='tgt'||p==='kpx',pr=gu||p==='proyek',W=document.documentElement.clientWidth,V=Math.max(innerHeight,560),lebar=W>=900,set=o=>{for(const k in o)R.setProperty('--'+k,typeof o[k]==='number'?o[k]+'px':o[k])};let x,y,atas,balik=false,kepala=false,H=V,pot=0;
  set({V});document.documentElement.dataset.pg=p;tataT(lebar);tataP(lebar);
  if(p==='sambut'||p==='usai'){const t=$(p).firstElementChild.getBoundingClientRect().bottom+scrollY+V*.05;atas=Math.min((V-t)/.74,W*1.65);y=V-atas*.74+atas;x=W/2;kepala=true;set({hs:atas*.74});if(p==='usai')H=0;else set({pl:lebar?'36%':'0px',pw:lebar?'64%':'100%',pt:V+60})}
  else if(p==='ingat'){const hv=lebar?V*.62:Math.min(240,V*.31);atas=hv/.68;y=V-hv+atas;const cx=Math.max(28,W*.05),aw=Math.min(680,W-Math.max(atas*.6,410)-cx-16);x=lebar?(cx+aw+W)/2:W-atas*.27;kepala=true;set({hv,lw:atas*.55,aw,cx,rg:Math.max(20,W-x-185),pl:lebar?'36%':'0px',pw:lebar?'64%':'100%',pt:V+60});}
  else{
    const lb=p==='rencana'?W*.36:p==='task'?W*.38:280;
    if(p==='rencana'){const st=$('rencana').querySelector('.st');st.style.paddingTop='';const ti=st.querySelector('p').getBoundingClientRect().bottom-st.getBoundingClientRect().top;atas=lebar?Math.min(V*.5,lb*.8,(V-ti-30)/1.66):158;H=lebar?V-15-atas*.66:196;if(lebar)st.style.paddingTop=parseFloat(getComputedStyle(st).paddingTop)+Math.max(0,H+3-atas-14-ti)+'px';x=lebar?lb/2:12+atas*.42;balik=true}
    else if(p==='task'){H=lebar?V*.46:184;atas=lebar?Math.min(V*.32,lb*.44):144;x=W-(lebar?22:34)-atas*.45;pot=lebar?.7:.28}
    else if(gu){H=lebar?V*.79:Math.min(230,V*.25);atas=lebar?Math.min(V*.25,190):Math.min(128,H-50);x=W-(lebar?18:12)-atas*.45}
    else if(p==='semua'||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'){H=lebar?Math.min(210,V*.27):124;atas=lebar?H-34:98;x=lebar?W-atas*.9:W-68-atas*.45}
    else{H=lebar?Math.min(190,V*.235):116;atas=lebar?H-22:98;x=lebar?W*.79:W-68-atas*.45}   // satu project: Luxia duduk di atas kolom komentar
    y=H+3;const s=$(p),kaki=atas*.61;set({kaki,ky:p==='task'?H-187*pot-(lebar?10:6):lebar&&gu?Math.max(120,y-atas-60):y-atas*.52,lx:p==='semua'||p==='proyek'&&lebar||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'||gu?W-x+atas*.5:p==='task'?W-x+atas*.46:p!=='task'&&p!=='rencana'&&!lebar?W-x+atas*.55:atas*.95+(p==='rencana'?6:20)});
    if(p==='rencana'&&!lebar)R.setProperty('--lx',atas*.92+'px');R.setProperty('--H',H+'px');
    const top=p==='task'&&!lebar?V+60:p==='semua'||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'||pr&&!lebar?H+13:lebar?0:s.querySelector('.l').getBoundingClientRect().top+scrollY-2;
    set({pt:top,pl:p==='rencana'&&lebar?W-W*.64:0,pw:lebar?p==='rencana'?W*.64+40:p==='task'||gu?W*.62:p==='proyek'?W*.54:W-280:W});if(p!=='rencana'&&lebar)set({pl:-40,pw:p==='semua'||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'?W+80:(p==='task'||gu?W*.62:p==='proyek'?W*.54:W-280)+40});skalaB();
    $('pot').style.transform=`scale(${pot||.5})`;set({px:lebar?W*.62+8:6});
  }
  if(H){$('pot').style.opacity=pot?1:0;set({H})}   // Yayy menutupi pemandangan halaman task, jadi tidak digeser
  if(p==='ingat')set({hb:Math.max(lebar?0:V-y+atas,$('ingat').querySelector('.say').offsetHeight+24)});$('papan').classList.toggle('kaca',p==='rencana'&&lebar);
  L?.taruh(x,y,atas,balik,lompat,kepala);if(L)$('hit').hidden=AWAL.includes(p);
}
let jalan=null;
/* Tiap halaman punya penutup layar sendiri. Task: warna menyebar dari tombol lalu terangkat. Project: empat kolom papan turun. Satu project: kartunya membesar. */
const LY='cubic-bezier(.6,0,.2,1)',ganti=p=>{$('latar').classList.add('diam');ke(p,true);void $('latar').offsetHeight;$('latar').classList.remove('diam')},tidur=ms=>new Promise(f=>setTimeout(f,ms));
let nutup=false;async function tutup(p,t,f){if(nutup)return;if(calm)return ke(p);nutup=true;clearTimeout(td);const M=C.querySelector('main');M.inert=true;menu(false);lon(false);t.style.visibility='visible';
  try{await f()}finally{t.getAnimations({subtree:true}).forEach(a=>a.cancel());t.style.visibility='';M.inert=false;nutup=false;const h=$(p).querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true})}}
const naik=(e,d,o=1)=>e.animate([{opacity:0,transform:'translateY(16vh)'},{opacity:o,transform:'none'}],{duration:900,delay:d,easing:EZ,fill:'backwards'});
/* cepat: kembali dari halaman lain, tanpa menunggu lama */
function tirai(b,cepat){const t=$('tirai'),r=b.getBoundingClientRect(),c=n=>`circle(${n} at ${r.x+r.width/2}px ${r.y+r.height/2}px)`,bar=t.querySelector('div');t.firstElementChild.innerHTML=(cepat?'Task hari ini':ucap('siap')).split(' ').map((x,i)=>`<span class="w" style="animation-delay:${(cepat?180:320)+i*(cepat?80:140)}ms">${x}</span>`).join(' ');bar.hidden=!!cepat;
  return tutup('task',t,async()=>{await t.animate([{clipPath:c('0px')},{clipPath:c('150vmax')}],{duration:cepat?520:620,easing:LY,fill:'both'}).finished;ganti('task');
    if(cepat)await tidur(420);else await t.querySelector('i').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:1150,easing:'cubic-bezier(.5,0,.3,1)'}).finished;
    L?.aksi('senang','peace',3600,{you:1});naik($('task').querySelector('.l'),150);naik($('urg'),260);naik($('sm2'),340);
    await t.animate([{transform:'none',borderRadius:'0'},{transform:'translateY(-104%)',borderRadius:'0 0 50% 50% / 0 0 18% 18%'}],{duration:820,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'}).finished})}
/* Luxia mengintip dari bawah layar, lalu melompat naik; ucapannya menyusul dari bawah */
function dariBawah(d=0){if(calm)return;$('lux').animate([{translate:'0 100vh',easing:'cubic-bezier(.2,.8,.3,1)'},{translate:'0 calc(var(--hs)*.8)',offset:.26,easing:'linear'},{translate:'0 calc(var(--hs)*.77)',offset:.5,easing:'cubic-bezier(.3,.7,.3,1)'},{translate:'0 -34px',offset:.76,easing:'ease-in-out'},{translate:'0 8px',offset:.9,easing:'ease-in-out'},{translate:'0 0'}],{duration:1300,delay:d,fill:'backwards'});L?.aksi('senang','kucing',d+4200,{you:1});
  [...$('sambut').firstElementChild.children].forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(42vh)'},{opacity:1,transform:'none'}],{duration:950,delay:d+820+i*130,easing:EZ,fill:'backwards'}))}
function ke(p,awal){
  if(p==='ingat'&&!URG().length)p='rencana';
  const a=S.pg,A=$(a),B=$(p),maju=PG.indexOf(p)>=PG.indexOf(a)?1:-1;jalan?.();henti?.();S.pg=p;buka='';menu(false);
  for(const x of PG)$(x).hidden=x!==p;scrollTo(0,0);MASUK[p]();if(p==='task'&&innerWidth<900)$('task').querySelector('.l').scrollTop=0;ukur(p,!awal||awal==='geser');$('polos').classList.toggle('on',p==='usai');for(const i of['av','lo'])$(i).classList.toggle('sem',AWAL.includes(p));if(p!=='proyek'&&S.si)sisi('',true);if(a==='usai')for(const e of $('fx').querySelectorAll('.cf'))e.animate([{opacity:1},{opacity:0}],250).onfinish=()=>e.remove();
  if(awal||calm||a===p)return;
  if(p==='usai'||a==='usai'){   // kelopak bunga di pot membesar menutupi layar, lalu warna tengahnya mengisi; saat kembali menguncup lagi
    const z=$('plant').lastElementChild.getBoundingClientRect(),x=z.x+z.width/2,y=z.y+z.height/2,c=n=>`circle(${n} at ${x}px ${y}px)`,M=$('mekar'),m=26/Math.max(innerWidth,innerHeight),o={duration:p==='usai'?1350:1050,easing:'cubic-bezier(.5,0,.25,1)',direction:p==='usai'?'normal':'reverse'};M.style.left=x+'px';M.style.top=y+'px';
    M.animate([{visibility:'visible',transform:`scale(${m}) rotate(0)`},{visibility:'visible',transform:'scale(3.4) rotate(110deg)'}],o);
    $('polos').animate([{clipPath:c('0px'),background:'#f4b63f'},{clipPath:c('3vmax'),background:'#f4b63f',offset:.4},{clipPath:c('150vmax'),background:'var(--py)'}],o)}
  const tegak=['sambut','ingat','usai'].includes(a)||['sambut','ingat','usai'].includes(p),T=n=>tegak?`translateY(${n*12}vh)`:`translateX(${n*14}vw)`;
  A.hidden=false;A.classList.add('out');A.inert=true;const an=A.animate([{opacity:1,transform:'none'},{opacity:0,transform:a==='sambut'?'scale(.97)':T(-maju)}],{duration:a==='sambut'?460:320,easing:EZ,fill:'both'});
  const muncul=(e,k,d,ms=900)=>e.animate([{opacity:0,...k},{opacity:1,transform:'none'}],{duration:ms,delay:d,easing:EZ,fill:'backwards'});
  if(p==='ingat')[...$('awan').children].forEach((e,i)=>e.animate([{opacity:0,transform:`translateY(${9+i*2}vh) scale(.7)`},{opacity:1,offset:.4},{transform:'none'}],{duration:1000,delay:200+i*110,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'backwards'})),B.querySelector('.say').animate([{opacity:0,transform:'translateY(50px) scale(.5)'},{opacity:1,offset:.5},{transform:'none'}],{duration:800,delay:750,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'backwards'}),B.querySelector('.go').animate([{opacity:0,transform:'translateY(18px) scale(.7)'},{opacity:1,transform:'none'}],{duration:600,delay:1500,easing:'cubic-bezier(.3,1.5,.5,1)',fill:'backwards'});
  else if(p==='rencana'&&maju>0)[...B.querySelectorAll('.naik')].forEach((e,i)=>muncul(e,{transform:'translateY(60vh)'},80+i*110,1000));
  else if(p==='usai')[...B.firstElementChild.children].forEach((e,i)=>muncul(e,{transform:'translateY(5vh)'},380+i*110,900));
  else if(p==='sambut')dariBawah();
  else{const tg=a==='usai'?600:140;if(a==='usai')muncul(B,{},tg,380);muncul(B.querySelector('.l')||B,{transform:T(maju)},tg,p==='task'?800:560)}
  if(p==='task'){[$('sm'),...$('urg').children,$('sm2')].forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(9vh)'},{opacity:e.style.getPropertyValue('--o')||1,transform:'none'}],{duration:750,delay:(a==='usai'?680:160)+i*80,easing:EZ,fill:'backwards'}));}
  jalan=()=>{A.classList.remove('out');A.inert=false;an.cancel();if(S.pg!==a)A.hidden=true;jalan=null};const j=jalan;an.finished.then(()=>jalan===j&&j(),()=>{});
  const h=B.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true});
}
let tr;addEventListener('resize',()=>{cancelAnimationFrame(tr);tr=requestAnimationFrame(()=>{if(!aktif())return;ukur(S.pg);if(S.pg==='target')$('kl').classList.toggle('rapat',$('kl').children.length>(innerWidth<900?1:3));jejak()})});document.fonts?.ready.then(()=>aktif()&&ukur(S.pg));

/* ---------- penggulung ---------- */
function gulir(el,wadah=C,k='y'){const hal=el===document,e=hal?document.scrollingElement:el,g=document.createElement('div'),y=k==='y',P=y?'scrollTop':'scrollLeft';g.className='gl '+k;g.setAttribute('aria-hidden','true');wadah.append(g);let tm,t=null,ruang=1,sisaG=0;
  const tampil=()=>{const c=y?e.clientHeight:e.clientWidth,n=y?e.scrollHeight:e.scrollWidth;if(nutup||!c||n-c<3)return g.classList.remove('on');const b=hal?{top:0,left:0,right:innerWidth,bottom:innerHeight}:e.getBoundingClientRect(),a=y?b.top:b.left,l=(y?b.bottom:b.right)-a-20,p=Math.max(44,l*c/n);ruang=l-p;sisaG=n-c;const m=a+10+ruang*e[P]/sisaG;
    g.style.cssText=y?`left:${b.right-18}px;width:18px;top:${m}px;height:${p}px`:`top:${b.bottom-18}px;height:18px;left:${m}px;width:${p}px`;g.classList.add('on');clearTimeout(tm);if(!t)tm=setTimeout(()=>g.matches(':hover')?tampil():g.classList.remove('on'),1100)};
  el.addEventListener('scroll',tampil,{passive:true});if(!hal)el.addEventListener('pointerenter',tampil);(hal?window:el).addEventListener('pointermove',x=>{const b=hal?{right:innerWidth,bottom:innerHeight}:e.getBoundingClientRect();if((y?b.right-x.clientX:b.bottom-x.clientY)<44)tampil()},{passive:true});
  g.onpointerdown=x=>{x.preventDefault();g.setPointerCapture(x.pointerId);t={p:y?x.clientY:x.clientX,s:e[P]};g.classList.add('tarik')};g.onpointermove=x=>{if(t)e[P]=t.s+((y?x.clientY:x.clientX)-t.p)*sisaG/ruang};g.onpointerup=g.onpointercancel=()=>{t=null;g.classList.remove('tarik');tampil()}}
gulir(document);gulir($('task').querySelector('.l'));gulir($('lp'),$('lp'));for(const i of['ls','pgs','sib','kml','kl','pt','kx'])gulir($(i));gulir($('fm'),$('fm'));

/* ---------- project: daftar semua project ----------
   Aturan status, brief, dan aktivitas memakai wfInfo dari workflow2.js, sama dengan tampilan lama */
const WF=window.wfInfo,IK=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`,TBH='<path d="M12 5v14M5 12h14"/>',SIL='<path d="M6 6l12 12M18 6 6 18"/>',KR='<path d="m14 6-6 6 6 6"/>',KN='<path d="m10 6 6 6-6 6"/>';
const BND='<svg class="bnd" viewBox="0 0 24 24" role="img" aria-label="Prioritas"><path d="M6 21V4h12l-3 4 3 4H6"/></svg>';
const kartuC=id=>(appState.wfCards||[]).find(c=>c.id===id&&!c.removed),P=()=>{const c=kartuC(S.p);return c?proj(c):null},hp=()=>innerWidth<900;
const isi=(e,h)=>{if(e.h===h)return false;e.innerHTML=h;e.h=h;return true};
const status=o=>o.usai?'Selesai':o.jeda?'Dijeda':!o.baru&&URG().some(u=>u.id===o.id)?kapan(o):dl(o);
const warnaM=o=>`style="--m0:${esc(o.w)}"`,jam=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}),hariT=t=>{const d=new Date(t),s=d.toLocaleDateString('sv'),n=new Date();if(s===n.toLocaleDateString('sv'))return 'Hari ini';n.setDate(n.getDate()-1);if(s===n.toLocaleDateString('sv'))return 'Kemarin';return d.toLocaleDateString('id-ID',{day:'numeric',month:'short',...d.getFullYear()===new Date().getFullYear()?{}:{year:'numeric'}})};
let finishSemua=false;
/* Urutan: prioritas, lalu yang urgent, lalu deadline. Ilustrator melihat projectnya sendiri lebih dulu, Admin melihat market yang dipegangnya lebih dulu. Yang dijeda paling bawah */
function semua(){const k=$('cari').value.trim().toLowerCase(),U=URG().map(o=>o.id),il=currentUser.role==='ilustrator',ad=currentUser.role==='admin',A=(appState.wfCards||[]).filter(c=>!c.removed).map(proj);
  const nilai=o=>(o.jeda?1e6:0)+(il&&!wfInvolves(o.c,aku())?1e5:0)-(o.prio?2e4:0)+(U.includes(o.id)?U.indexOf(o.id):1e3+Math.min(o.due,8e3)),l=A.filter(o=>[o.n,o.s,o.o,o.m].join(' ').toLowerCase().includes(k)).sort((a,b)=>nilai(a)-nilai(b));
  const N=l.filter(o=>o.baru),F=l.filter(o=>o.usai).sort((a,b)=>(b.c.doneAt||b.c.createdAt||0)-(a.c.doneAt||a.c.createdAt||0)),todo=l.filter(o=>!o.baru&&!o.usai),jalanS=A.filter(o=>!o.baru&&!o.usai);
  const M=getMarkets().filter(m=>jalanS.some(o=>o.c.marketId===m.id)).sort((a,b)=>ad?(b.ownerId===aku())-(a.ownerId===aku()):0).map(m=>[m.id,m.name]);if(jalanS.some(o=>!o.m))M.push(['','Tanpa market']);
  const kartu=o=>`<button class="pj${o.jeda?' jeda':''}" ${warnaM(o)} data-o="${esc(o.id)}"><span class="th">${gbr(o)}</span><span><b>${esc(o.n)}</b>${o.prio?BND:''}<small>${esc(o.s)}, ${esc(o.o)}</small></span><span class="ss"><span class="${o.due<0&&!o.usai&&!o.jeda?'x':''}">${status(o)}</span><small>${o.baru||o.usai?esc(o.m):o.rv?o.rv+' revisi':o.c.due?tgl(o.c.due):''}</small></span>${o.baru&&o.kurang.length?`<small class="kr">Brief belum lengkap: ${esc(o.kurang.join(', ').toLowerCase())}</small>`:!o.usai&&!o.baru?`<span class="bar" role="img" aria-label="Progres ${o.prog}%"><i style="width:${o.prog}%"></i></span>`:''}</button>`,
   jalur=(a,t='',w='')=>`<div class="jr"${w}>${t&&`<h3>${esc(t)}<span>${a.length}</span></h3>`}<div>${a.map(kartu).join('')||`<p>${k?'Tidak ada yang cocok':'Kosong'}</p>`}</div></div>`,
   blok=(t,a,h)=>`<section class="lj"><h2>${t}<span>${a.length}</span></h2>${h}</section>`,nm=Math.max(1,Math.min(M.length,innerWidth<1400?2:3)),f=finishSemua||k?F:F.slice(0,12);
  $('ls').style.cssText=`--nm:${nm};--gk:1fr ${nm}fr 1fr`;
  isi($('ls'),blok('New',N,`<button class="pjb" data-pj="baru">${IK(TBH)}Project baru</button>`+jalur(N))+blok('To-do',todo,`<div class="mk">${M.map(([m,t])=>jalur(todo.filter(o=>m?o.c.marketId===m:!o.m),t)).join('')||jalur([])}</div>`)+blok('Finish',F,jalur(f)+(f.length<F.length?`<button class="tx" data-pj="finish">Tampilkan semua ${F.length}</button>`:'')));
  $('aturP').hidden=!canManageBoard()}

/* ---------- satu project: kiri detail, kanan komentar atau alat ---------- */
const bolehP=c=>wfCanEdit(c),potretC=c=>{const k=['status','stage','progress','doneAt','lastAct','lastActBy'],o=k.map(x=>[x,c[x]]),n=(c.log||[]).length,id=c.id;return ()=>{const c=kartuC(id);if(!c)return;for(const[x,v]of o)v===undefined?delete c[x]:c[x]=v;c.log=(c.log||[]).slice(0,n);syncToCloudIfConfigured();segarP()}};
const ringkasT=c=>{const s=WF.stat(c);return s==='wip'?WF.stageOf(c):s};
/* Batas bawah progres tiap tahap. Pindah tahap memulai progres dari sini, lalu boleh digeser sendiri */
const mulaiT=(i,n)=>Math.round(i/n*20)*5;
function kabar(k,dulu){const o=P();if(!o)return;const beres=dulu&&!URG().some(u=>u.id===o.id);L?.aksi('senang',o.usai?'hati':'peace',2400,{you:1});if(o.usai)L?.pesta();omong('kata2',ucap(o.usai?'tuntas':beres?'aman':k))}
const mendesak=()=>URG().some(o=>o.id===S.p);
function keTahap(t){const c=kartuC(S.p);if(!c||!bolehP(c)||t===ringkasT(c))return;const dulu=mendesak(),urung=potretC(c),T=WF.cfg().stages,i=T.findIndex(x=>x.id===t);
  if(t==='queue'){delete c.doneAt;WF.cardAct(c,'toqueue')}else if(t==='done')WF.cardAct(c,'tocomplete');
  else{const a=mulaiT(i,T.length),b=mulaiT(i+1,T.length),p=WF.stat(c)==='done'?101:c.progress||0;c.status='wip';delete c.doneAt;c.stage=t;if(p<a||p>=b)c.progress=a;WF.touch(c,'Tahap → '+T[i].title)}
  segarP();kabar('progres',dulu);toast(t==='done'?'Project ditandai selesai':`Pindah ke ${t==='queue'?'Antrian':T[i].title}`,urung)}
function setProg(v){const c=kartuC(S.p);if(!c||!bolehP(c))return;const s=WF.stat(c),dulu=mendesak(),urung=potretC(c);if(s!=='wip'&&s!=='done'&&!v)return;
  if(v>=100){if(s==='done')return;WF.cardAct(c,'tocomplete')}else{c.status='wip';delete c.doneAt;c.stage=c.stage||WF.cfg().stages[0]?.id||'';c.progress=v;WF.touch(c,`Progres digeser → ${v}%`)}
  segarP();kabar('progres',dulu);if(v>=100||s==='done')toast(v>=100?'Project ditandai selesai':'Project dibuka lagi',urung)}

const warga=()=>[...orang().map(u=>({i:u.id,n:u.name,k:roleShortLabel(u.role)})),...(appState.freelancers||[]).map(f=>({i:f.id,n:f.name,k:'Freelance',f:true}))];
const timC=c=>[...new Set([c.pic,...(c.workers||[])].filter(Boolean))].map(i=>warga().find(w=>w.i===i)).filter(Boolean);
const bulW=(w,c,x='')=>`<i class="bl${w.f?' fl':''}${w.i===c.pic?' pic':''}" data-i="${esc(w.i)}"${x}>${esc((w.n||'?')[0].toUpperCase())}</i>`;
const pilOrg=c=>`<div class="chp" role="group" aria-label="Pengerja">${warga().map(w=>`<button type="button" class="hi og1" data-w="${esc(w.i)}" aria-pressed="${(c.workers||[]).includes(w.i)}">${bulW(w,{})}<span>${esc(w.n)}<small>${esc(w.k)}</small></span></button>`).join('')}</div><label>PIC<select class="in" data-e="pic">${orang().map(u=>`<option value="${esc(u.id)}"${u.id===c.pic?' selected':''}>${esc(u.name)}</option>`).join('')}</select></label>`;
/* Lingkaran yang baru bergeser masuk, yang dilepas mengecil lalu hilang */
function gambarOrg(c){const E=$('orl'),t=timC(c),ada=new Map([...E.querySelectorAll('.bl:not(.pergi)')].map(e=>[e.dataset.i,e])),kini=new Set(t.map(w=>w.i)),sama=E.dataset.p===c.id,x=new Map([...ada].map(([i,e])=>[i,e.getBoundingClientRect().left]));
  if(!sama){E.innerHTML='';ada.clear()}E.dataset.p=c.id;
  for(const[i,e]of ada)if(!kini.has(i)){e.classList.add('pergi');if(calm)e.remove();else e.animate([{opacity:1,scale:1},{opacity:0,scale:.2}],{duration:260,easing:'ease-in',fill:'forwards'}).onfinish=()=>e.remove()}
  let k=null;for(const w of t){let e=ada.get(w.i);const baru=!e;if(baru){const d=document.createElement('div');d.innerHTML=bulW(w,c);e=d.firstChild}e.classList.toggle('pic',w.i===c.pic);e.title=w.n;k?k.after(e):E.prepend(e);k=e;
    if(calm||!sama)continue;if(baru)e.animate([{opacity:0,transform:'translateX(46px) scale(.3)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.3,1.5,.5,1)'});else{const d=x.get(w.i)-e.getBoundingClientRect().left;if(Math.abs(d)>1)e.animate([{transform:`translateX(${d}px)`},{transform:'none'}],{duration:480,easing:EZ})}}
  $('orn').textContent=t.map(w=>w.n+(w.i===c.pic?' (PIC)':'')).join(', ')||'Belum ada pengerja'}

/* Kontak client bebas formatnya: link, email, atau nomor dibuka langsung, selain itu disalin */
function hubungi(t){const u=/https?:\/\/\S+/i.exec(t)?.[0]||(/(?:^|\s)((?:www\.|discord\.gg\/|wa\.me\/|t\.me\/|instagram\.com\/|fiverr\.com\/|etsy\.com\/)\S+)/i.exec(t)||[])[1],e=/[^\s:<>]+@[^\s<>]+\.[a-z]{2,}/i.exec(t)?.[0],n=/(?:\+|\b)[\d][\d\s().-]{7,}\d/.exec(t)?.[0].replace(/[^\d]/g,'');
  const l=u?(/^http/i.test(u)?u:'https://'+u):e?'mailto:'+e:n?'https://wa.me/'+n.replace(/^0/,'62'):'';if(l)return open(l,'_blank','noopener');
  const s=t.replace(/^\s*(?:discord|dc|line|ig|instagram|telegram|vgen|etsy)\s*[:\-]\s*/i,'').trim();navigator.clipboard?.writeText(s).then(()=>toast(`${s} disalin. Tempel di aplikasi chat`),()=>toast(`Kontak: ${s}`))}

const logTeks=t=>String(t||'').replace('Mark as On Progress','Mulai dikerjakan').replace('Mark as Completed','Ditandai selesai').replace(/^Kartu dibuat/,'Project dibuat');
const baruF=c=>wfFilesOf(c).filter(f=>!f.legacy);
function gambarP(){const o=P();if(!o)return;const c=o.c,b=bolehP(c),s=WF.stat(c),T=WF.cfg().stages,kini=ringkasT(c);S.pn=o.n;
  const h=$('proyek').querySelector('h1');isi(h,`<span>${esc(o.n)}</span>${o.prio?BND:''}`);
  isi($('rk'),[['Deadline',c.due?`${tgl(c.due)}, ${dl(o).toLowerCase()}`:'Belum diisi',o.due<0&&!o.usai&&!o.jeda],['Market',o.m||'Belum diisi'],...o.jeda?[['Status','Dijeda']]:[]].map(([a,t,x])=>`<div><small>${a}</small><b class="${x?'x':''}">${esc(t)}</b></div>`).join('')+(String(c.contact||'').trim()?`<button class="kon" data-k><small>Kontak client</small><b>${esc(c.contact)}</b></button>`:''));
  const n=baruF(c).length+(c.links||[]).length;for(const x of $('aks').children){const k=x.dataset.si;x.setAttribute('aria-pressed',S.si===k);if(k==='file')x.textContent=n?`File ${n}`:'File';if(k==='edit')x.hidden=!b}
  isi($('thp'),[['queue','Antrian'],...T.map(t=>[t.id,t.title]),['done','Selesai']].map(([i,t])=>`<button data-th="${esc(i)}" aria-pressed="${i===kini}"${b?'':' disabled'}>${esc(t)}</button>`).join(''));
  const R=$('pp');R.disabled=!b;if(document.activeElement!==R||+R.value!==o.prog)atur(R,o.prog);
  const lm=o.diam>=AT.diam&&!o.usai&&!o.baru&&!o.jeda;$('ua').className=lm?'x':'';$('ua').textContent=`Update terakhir ${o.diam>1?o.diam+' hari lalu':hariT(wfInfo.lastAct(o.c)).toLowerCase()}: ${logTeks(o.up)}`;$('fu').hidden=!b;
  gambarOrg(c);$('orb').disabled=!b;if(!b)S.org=false;$('orb').setAttribute('aria-expanded',!!S.org);$('orp').hidden=!S.org;if(S.org&&!$('orp').contains(PLH?.s||null))isi($('orp'),pilOrg(c));
  const det=WF.detailsOf(c).filter(d=>String(d.label||'').trim()),O=WF.ordersOf(c),TK=[...appState.dailyTasks||[],...appState.weeklyTasks||[]].filter(t=>!t.removed&&t.wfCardId===c.id);
  isi($('rin'),`${o.baru&&o.kurang.length?`<p class="krg">Brief belum lengkap. Masih ditunggu: ${esc(o.kurang.join(', ').toLowerCase())}.</p>`:''}<dl class="bf"><div><dt>Service</dt><dd>${esc(o.s)}</dd></div><div><dt>Cakupan gambar</dt><dd>${esc((c.scopes||[]).join(', ')||'Belum diisi')}</dd></div>${det.map(d=>`<div><dt>${esc(d.label)}</dt><dd>${esc(d.value||'Ya')}</dd></div>`).join('')}<div class="p"><dt>Catatan client</dt><dd>${esc(c.desc||'Belum ada catatan.')}</dd></div></dl>`
   +(O.length>1?`<section class="dp"><h2>Order ke-${WF.orderRank(c)} dari client ini</h2>${O.filter(x=>x!==c).map(x=>{const y=proj(x);return `<button class="jr2 lo" data-lo="${esc(x.id)}"><span>Order ke-${WF.orderRank(x)}<small>${esc(y.s)}, ${esc(y.usai?'selesai':y.tahap.toLowerCase())}</small></span>${IK(KN)}</button>`}).join('')}</section>`:'')
   +(TK.length?`<section class="dp"><h2>Task terkait<span>${TK.length}</span></h2>${TK.slice(0,12).map(t=>`<div class="jr2"><span>${esc(t.title)}<small>${esc(nama(milik(t)))}${t.date||t.scheduledDate?', '+tgl(t.date||t.scheduledDate):''}</small></span><small>${t.done?'Selesai':'Belum'}</small></div>`).join('')}</section>`:''));
  gambarRv(c,b);isiKom();if(S.si==='file')isiFile();else if(S.si==='edit'&&!$('sib').contains(document.activeElement)&&!PLH&&$('sib').k!==kunciE(c))formE($('sib'),c)}
/* Data berubah: simpan sudah dilakukan pemanggilnya, di sini hanya menggambar ulang */
function segarP(){if(S.pg==='proyek'){if(P())gambarP();else hilangP()}else if(S.pg==='semua')semua();else if(S.pg==='task')urgent()}
function hilangP(){if(nutup)return;sisi('');lipat()}
function proyek(){$('pgs').scrollTop=0;S.org=false;S.rvb=false;S.rvf=new Set();S.kml=60;$('rvf').innerHTML='';$('kmi').value='';$('up').value='';$('kml').h=null;sisi('',true);gambarP();$('kml').scrollTop=hp()?0:1e6}

/* ---------- revisi ---------- */
function gambarRv(c,b){const R=(c.revisions||[]).slice().reverse().sort((x,y)=>!!x.done-!!y.done),n=R.filter(r=>!r.done).length,F=wfFilesOf(c);
  isi($('rvh'),`<h2>Revisi${n?`<span>${n} belum selesai</span>`:''}</h2>${b?`<button class="hi" data-rvb aria-pressed="${!!S.rvb}">${S.rvb?'Batal':'Tambah revisi'}</button>`:''}`);
  isi($('rvl'),R.map(r=>`<div class="rv${r.done?' ok':''}"><small>${r.done?`Selesai${r.doneBy?', dikonfirmasi '+esc(wfPersonName(r.doneBy)):''}`:'Belum selesai'}. ${esc(wfPersonName(r.by)||'')}, ${hariT(r.at).toLowerCase()} ${jam(r.at)}</small><span>${mentionHTML(r.text)}</span>${(r.files||[]).length?`<div class="rvg">${r.files.map(i=>{const f=F.find(x=>x.id===i);return f?`<button data-f="${esc(i)}" aria-label="Lihat ${esc(f.name)}"><img src="${esc(WF.imgSrc(f,200))}" alt="" referrerpolicy="no-referrer"></button>`:''}).join('')}</div>`:''}${!r.done&&(b||r.by===aku())?`<button class="kc" data-r="${esc(r.id)}">Tandai selesai</button>`:''}</div>`).join('')||(S.rvb?'':'<p class="kos">Belum ada revisi.</p>'))}
function bukaRv(on){S.rvb=on;S.rvf=new Set();const c=kartuC(S.p),e=$('rvf');gambarRv(c,bolehP(c));if(!on){e.innerHTML='';return}
  e.innerHTML=`<div class="dp"><div class="wf-cmt-new"><textarea class="in" rows="3" maxlength="2000" id="rvt" placeholder="Apa yang perlu direvisi? Ketik @ untuk menyebut orang" aria-label="Isi revisi"></textarea></div><div class="chp">${timC(c).filter(w=>!w.f).map(w=>`<button type="button" class="hi" data-sb="${esc(w.i)}">@${esc(w.n)}</button>`).join('')}</div>${WF.imgFiles(c).length?`<div class="rvg plh" role="group" aria-label="Gambar pendukung">${WF.imgFiles(c).map(f=>`<button type="button" data-rf="${esc(f.id)}" aria-pressed="false" aria-label="${esc(f.name)}"><img src="${esc(WF.imgSrc(f,160))}" alt="" referrerpolicy="no-referrer"></button>`).join('')}</div>`:''}<button class="kc" data-rvs>Simpan revisi</button></div>`;
  if(!calm)e.firstChild.animate([{opacity:0,transform:'translateY(-14px)'},{opacity:1,transform:'none'}],{duration:380,easing:EZ});$('rvt').focus({preventScroll:true});$('rvt').scrollIntoView({block:'nearest'})}
function simpanRv(){const c=kartuC(S.p),t=$('rvt').value.trim();if(!t)return $('rvt').focus();const m=parseMentions(t);(c.revisions=c.revisions||[]).push({id:uid('rv'),text:t,files:[...S.rvf],at:Date.now(),by:aku(),done:false,...m.length?{mentions:m}:{}});WF.touch(c,'Revisi ditandai: '+t.slice(0,60));bukaRv(false);segarP();kabar('revisi')}
function beresRv(i){const c=kartuC(S.p),r=(c.revisions||[]).find(x=>x.id===i),dulu=mendesak();if(!r||r.done)return;const u=potretC(c);r.done=true;r.doneAt=Date.now();r.doneBy=aku();WF.touch(c,'Revisi dikonfirmasi selesai');segarP();kabar('revisiok',dulu);
  toast('Revisi ditandai selesai',()=>{const r=(kartuC(c.id)?.revisions||[]).find(x=>x.id===i);if(r){r.done=false;delete r.doneAt;delete r.doneBy}u()})}

/* ---------- komentar dan aktivitas ---------- */
function isiKom(){const c=kartuC(S.p),e=$('kml');if(!c)return;const A=[...wfCommentsOf(c.id).map(m=>({at:m.at||0,m})),...(c.log||[]).map(l=>({at:l.at||0,by:l.by,t:esc(logTeks(l.text))})),...(appState.wfFiles||[]).filter(f=>f.cardId===c.id&&!f.deleted).map(f=>({at:f.at||0,by:f.by,t:`Menambahkan file ${esc(f.name)}`}))].sort((a,b)=>a.at-b.at);
  const l=A.slice(-S.kml),blk=hp(),bawah=e.scrollHeight-e.scrollTop-e.clientHeight<60||!e.h;let d='',o='';const B=[];
  for(const x of l){const h=hariT(x.at);if(h!==d){B.push([h]);d=h;o=''}const m=x.m;if(m){const aq=m.by===aku(),ikut=!blk&&o===m.by;B.at(-1).push(`<div class="cm${aq?' aku':''}${ikut?' ikut':''}">${aq||ikut?'':`<small>${esc(wfPersonName(m.by)||m.by)}</small>`}<div><span>${commentHTML(m)}</span><time>${jam(m.at)}</time>${aq||isKoordinator()?`<button class="bx" data-kh="${esc(m.id)}" aria-label="Hapus komentar">${IK(SIL)}</button>`:''}</div></div>`);o=m.by}else{B.at(-1).push(`<p class="akt"><b>${esc(wfPersonName(x.by)||'')}</b> ${x.t}<time>${jam(x.at)}</time></p>`);o=''}}
  if(blk)for(const g of B.reverse())g.splice(1,g.length-1,...g.slice(1).reverse());
  const lg=A.length>l.length?`<button class="tx" data-kl>Lihat yang lebih lama</button>`:'',H=B.map(([h,...i])=>`<p class="hrc">${h}</p>${i.join('')}`).join('')||'<p class="kos">Belum ada komentar atau aktivitas.</p>';
  if(isi(e,blk?H+lg:lg+H)&&bawah&&!blk)e.scrollTop=e.scrollHeight}
function kirimKom(){const i=$('kmi'),c=kartuC(S.p),t=i.value.trim();if(!t||!c)return i.focus({preventScroll:true});const m=parseMentions(t),f=parseFileTags(t,c),dulu=mendesak();(appState.wfComments=appState.wfComments||[]).push({id:uid('cm'),cardId:c.id,by:aku(),at:Date.now(),text:t,...m.length?{mentions:m}:{},...f.length?{files:f}:{}});
  i.value='';cmtFit(i);mentionPopClose();syncToCloudIfConfigured();segarP();if(!hp())$('kml').scrollTop=1e6;const e=$('kml').querySelector(hp()?'.cm':'.cm:last-child');if(!calm)e?.animate([{opacity:0,transform:'translateY(20px) scale(.9)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.3,1.4,.5,1)'});kabar('update',dulu)}
function hapusKom(i){const a=appState.wfComments,n=a.findIndex(m=>m.id===i),m=a[n];if(!m)return;appState.wfComments=a.filter(x=>x!==m);syncToCloudIfConfigured();segarP();toast('Komentar dihapus',()=>{appState.wfComments.splice(n,0,m);syncToCloudIfConfigured();segarP()})}

/* ---------- sisi kanan: Edit, Brief, File, Order lagi. Di HP naik sebagai lembar dari bawah ---------- */
const SISI={edit:['Edit project',()=>formE($('sib'),kartuC(S.p))],brief:['Brief',isiBrief],file:['File',()=>{$('sib').h=null;S.fi='';isiFile();cekDrive()}],ulang:['Order lagi',isiUlang]};
function sisi(k,diam){const E=$('sisi'),b=$('sib'),dulu=S.si||'';if(k&&k===dulu)k='';S.si=k;if(dulu&&PLH)tutupPil();E.dataset.i=k;for(const x of $('aks').children)x.setAttribute('aria-pressed',x.dataset.si===k);
  const u=SISI[k];$('sit').hidden=!u;if(u||!hp()){E.querySelector('h2').textContent=u?u[0]:'Komentar dan aktivitas'}if(u||!hp()||diam){b.innerHTML='';b.h=b.k=null;b.className='';b.scrollTop=0}$('kabur').classList.toggle('on',!!k&&hp());E.inert=hp()&&!k;
  if(u){u[1]();if(!diam){const h=E.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true})}}
  if(!calm&&!diam&&!hp()&&k!==dulu)(u?b:$('kmd')).animate([{opacity:0,transform:`translateY(${u?34:-20}px)`},{opacity:1,transform:'none'}],{duration:460,easing:EZ});if(!k&&dulu&&!diam&&S.pg==='proyek'){$('aks').querySelector(`[data-si="${dulu}"]`)?.focus({preventScroll:true});gambarP()}riwayat()}
/* Komentar tinggal di kolom kanan pada layar lebar, dan di bawah detail pada HP */
let tataK=null;function tataP(lebar){if(tataK===lebar)return;tataK=lebar;if(lebar){$('sisi').append($('kmd'));$('aks').before($('rk'))}else{$('pgs').append($('kmd'));$('pgs').prepend($('rk'))}if(S.pg==='proyek'){sisi('',true);$('kml').h=null;isiKom()}}
{const E=$('sisi');let g=null;E.addEventListener('pointerdown',e=>{if(hp()&&S.si&&e.target.closest('.sih')&&!e.target.closest('button')){g={y:e.clientY,t:performance.now()};E.setPointerCapture(e.pointerId);E.style.transition='none'}});
E.addEventListener('pointermove',e=>{if(g)E.style.translate=`0 ${Math.max(0,e.clientY-g.y)}px`});for(const n of['pointerup','pointercancel'])E.addEventListener(n,e=>{if(!g)return;const d=e.clientY-g.y,v=d/(performance.now()-g.t);g=null;E.style.transition='';void E.offsetHeight;E.style.translate='';if(d>120||d>30&&v>.6)sisi('')})}
$('kabur').onclick=()=>S.si&&sisi('');

/* ---------- formulir project: satu isi untuk project baru dan edit. Saat edit, tiap perubahan langsung tersimpan ---------- */
const kunciE=c=>JSON.stringify([c.title,c.marketId,c.due,c.service,c.subtype,c.scopes,c.details,c.desc,c.contact,c.prio,c.paused]);
function formE(h,c,baru){const sv=WF.svcOf(c.service),chp=(l,on,a)=>`<div class="chp">${l.map(([v,t])=>`<button type="button" class="hi" data-${a}="${esc(v)}" aria-pressed="${!!on(v)}">${esc(t)}</button>`).join('')}</div>`,sk=(k,t,s,on)=>`<button type="button" class="jr2 sak" role="switch" aria-checked="${!!on}" data-sk="${k}"><span>${t}<small>${s}</small></span><span class="sk" aria-checked="${!!on}"><i></i></span></button>`,y=h.scrollTop;h.c=c;h.baru=baru;h.k=kunciE(c);
  h.innerHTML=`<div class="fe2"><label>Nama client<input class="in" data-e="title" list="dfn" maxlength="120" value="${esc(c.title)}" placeholder="Contoh: Luma" autocomplete="off"></label><datalist id="dfn">${WF.clientNames().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>${baru?'<p class="lmn" hidden></p>':''}<div class="dua"><label>Market<select class="in" data-e="marketId"><option value="">Belum dipilih</option>${getMarkets().map(m=>`<option value="${esc(m.id)}"${m.id===c.marketId?' selected':''}>${esc(m.name)}</option>`).join('')}</select></label><label>Deadline<input class="in" type="date" data-e="due" value="${esc(c.due||'')}"></label></div>
  <div><h3>Service</h3>${chp(WF.cfg().services.map(s=>[s.id,s.label]),v=>v===c.service,'sv')}</div>${sv?.subs?.length?`<div><h3>Tipe</h3>${chp(sv.subs.map(s=>[s,s]),v=>WF.subsOf(c).includes(v),'sbt')}</div>`:''}<div><h3>Cakupan gambar</h3>${chp(WF.cfg().scopes.map(s=>[s,s]),v=>(c.scopes||[]).includes(v),'cak')}</div>
  <div><h3>Detail tambahan</h3><div class="dtl">${WF.detailsOf(c).map((d,i)=>`<div><input class="in" data-dl="${i}" list="dfd" value="${esc(d.label)}" placeholder="Contoh: Outfit" aria-label="Nama detail"><input class="in" data-dv="${i}" value="${esc(d.value)}" placeholder="Contoh: 3" aria-label="Keterangan detail"><button type="button" class="bx" data-dx="${i}" aria-label="Hapus detail">${IK(SIL)}</button></div>`).join('')}</div><datalist id="dfd">${WF.cfg().toggles.map(t=>`<option value="${esc(t)}">`).join('')}</datalist><button type="button" class="tx" data-dt>Tambah detail</button></div>
  <label>Catatan client<textarea class="in" rows="4" data-e="desc" placeholder="Karakter, warna, permintaan khusus">${esc(c.desc||'')}</textarea></label><label>Kontak client<input class="in" data-e="contact" value="${esc(c.contact||'')}" placeholder="Link chat, email, WhatsApp, atau Discord" autocomplete="off"></label>
  ${baru?`<div><h3>Pengerja</h3><div class="orp">${pilOrg(c)}</div></div><p class="slh" role="alert" hidden></p><div class="nb"><button type="submit" class="go">Simpan project</button><button type="button" class="tx" data-tutup>Batal</button></div>`:`<div class="dp">${sk('prio','Prioritas','Diberi bendera dan naik ke urutan pertama',c.prio)}${sk('pause','Jeda','Memudar dan tidak dianggap urgent selama dijeda',c.paused)}</div><div class="nb">${WF.stat(c)==='new'?'':'<button type="button" class="tx" data-ul>Order lagi</button>'}<button type="button" class="del" data-hp>Hapus project</button></div>`}</div>`;h.scrollTop=y;if(baru)lamaN(h)}
const lamaN=h=>{const e=h.querySelector('.lmn');if(!e)return;const n=String(h.c.title||'').trim()?WF.ordersOf(h.c).length:1;e.hidden=n<2;e.textContent=n<2?'':`Client lama. Ini jadi order ke-${n}. Untuk membawa referensinya, buka order sebelumnya lalu pilih Edit, Order lagi.`};
function dariE(h,x,ulang){const c=h.c;if(!h.baru){if(!bolehP(c))return;if(WF.briefChanged(c,x)){toast(`Brief lengkap. ${c.title} masuk antrian`);L?.aksi('senang','peace',2400,{you:1})}}if(ulang)formE(h,c,h.baru);else h.k=kunciE(c);if(!h.baru)segarP()}
function klikE(h,b){const d=b.dataset,c=h.c,tg=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1)};
  if(d.sv!==undefined){c.service=c.service===d.sv?'':d.sv;c.subtype='';dariE(h,'Service diubah',true);return h.querySelector(`[data-sv="${CSS.escape(d.sv)}"]`)?.focus({preventScroll:true})}
  if(d.sbt!==undefined){const s=WF.subsOf(c);tg(s,d.sbt);c.subtype=s.join(' + ');b.setAttribute('aria-pressed',s.includes(d.sbt));return dariE(h)}
  if(d.cak!==undefined){tg(c.scopes=c.scopes||[],d.cak);b.setAttribute('aria-pressed',c.scopes.includes(d.cak));return dariE(h)}
  if(d.w!==undefined&&h.baru){tg(c.workers,d.w);return b.setAttribute('aria-pressed',c.workers.includes(d.w))}
  if('dt' in d){WF.detailsOf(c).push({label:'',value:''});formE(h,c,h.baru);return [...h.querySelectorAll('[data-dl]')].at(-1).focus()}
  if(d.dx!==undefined){WF.detailsOf(c).splice(+d.dx,1);return dariE(h,'Detail dihapus',true)}
  if(d.sk){WF.cardAct(c,d.sk);formE(h,c);segarP();return h.querySelector(`[data-sk=${d.sk}]`).focus({preventScroll:true})}
  if('ul' in d)return sisi('ulang');
  if('hp' in d)return hapusP(b)}
function hapusP(b){if(!b.dataset.y){b.dataset.y=1;b.textContent='Yakin hapus? Ketuk lagi';return setTimeout(()=>{if(b.isConnected){delete b.dataset.y;b.textContent='Hapus project'}},4000)}
  const c=kartuC(S.p),k=['wfCards','wfComments','wfBriefItems','wfFiles'],d=k.map(x=>(appState[x]||[]).filter(i=>x==='wfCards'?i===c:i.cardId===c.id));WF.removeCard(c);sisi('');lipat();
  setTimeout(()=>toast(`${c.title||'Project'} dihapus`,()=>{k.forEach((x,i)=>appState[x].push(...d[i]));syncToCloudIfConfigured();segarP()}),calm?0:1300)}
for(const h of[$('sib'),$('fm').firstElementChild]){
  h.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&h.c&&(h.baru||S.si==='edit'))klikE(h,b)});
  h.addEventListener('change',e=>{const t=e.target,d=t.dataset,c=h.c;if(!c||!(h.baru||S.si==='edit'))return;if(d.e){const v=d.e==='title'?t.value.trim():t.value;if(d.e==='title'&&!v&&!h.baru)return t.value=c.title;if((c[d.e]||'')===v)return;c[d.e]=v;if(d.e==='title')lamaN(h);return dariE(h,d.e==='marketId'?'Market diubah':undefined)}
    const r=WF.detailsOf(c)[+(d.dl??d.dv)];if(r){r[d.dl!==undefined?'label':'value']=t.value;dariE(h)}})}
function projectBaru(){const D=$('fm'),F=D.firstElementChild;formE(F,WF.newCard(),true);F.insertAdjacentHTML('afterbegin','<h2 id="fj">Project baru</h2>');D.showModal();D.scrollTop=0;if(matchMedia('(hover:hover)').matches)F.querySelector('input').focus()}
$('fm').firstElementChild.onsubmit=e=>{e.preventDefault();const F=e.currentTarget,c=F.c;document.activeElement?.blur();if(!String(c.title||'').trim()){const s=F.querySelector('.slh');s.textContent='Nama client belum diisi.';s.hidden=false;return F.querySelector('input').focus()}
  c.details=WF.detailsOf(c).filter(d=>String(d.label||'').trim());const ok=WF.addCard(c);F.c=null;tutupD($('fm'),()=>{$('cari').value='';S.p=c.id;semua();const k=[...$('ls').querySelectorAll('[data-o]')].find(x=>x.dataset.o===c.id);k?.scrollIntoView({block:'center',inline:'nearest',behavior:calm?'auto':'smooth'});k?.focus({preventScroll:true});if(!calm)k?.animate([{opacity:0,scale:.7},{opacity:1,scale:1}],{duration:620,easing:'cubic-bezier(.3,1.5,.5,1)'});
    L?.aksi('senang','peace',2200,{you:1});omong('kata3',ucap('projectbaru',{p:c.title}));toast(ok?`${c.title} masuk antrian`:`${c.title} masuk New`,()=>bukaKartu(c.id,k),'Buka')})};

/* ---------- order lagi dari client yang sama ---------- */
function isiUlang(){const c=kartuC(S.p),G=WF.imgFiles(c),F=wfFilesOf(c).filter(f=>!WF.isImg(f)),n=(appState.wfBriefItems||[]).filter(i=>i.cardId===c.id&&i.type!=='config').length,h=$('sib'),sk=(k,t,s)=>`<button type="button" class="jr2 sak" role="switch" aria-checked="true" data-uk="${k}"><span>${t}<small>${s}</small></span><span class="sk" aria-checked="true"><i></i></span></button>`;
  h.innerHTML=`<div class="fe2"><p>Order baru dibuat untuk ${esc(c.title)} di market yang sama. Deadline, progres, dan revisi mulai dari awal. Matikan yang tidak perlu dibawa.</p><div class="dp">${sk('spec','Service dan detail','Service, tipe, cakupan gambar, detail tambahan')}${sk('notes','Catatan dan kontak','Catatan client dan kontaknya')}${sk('team','Pengerja','PIC dan semua pengerja')}${n?sk('canvas','Kanvas brief',`${n} elemen, disalin sehingga kanvas lama tidak berubah`):''}${F.length?sk('files','File lain',`${F.length} file, hanya ditautkan`):''}</div>${G.length?`<div><h3>Gambar yang dibawa</h3><div class="rvg plh">${G.map(f=>`<button type="button" data-ug="${esc(f.id)}" aria-pressed="true" aria-label="${esc(f.name)}"><img src="${esc(WF.imgSrc(f,160))}" alt="" referrerpolicy="no-referrer"></button>`).join('')}</div></div>`:''}<button type="button" class="go" data-uo>Buat order ke-${WF.ordersOf(c).length+1}</button></div>`}
function buatUlang(){const c=kartuC(S.p),h=$('sib'),on=k=>h.querySelector(`[data-uk=${k}]`)?.getAttribute('aria-checked')==='true',ug=new Set([...h.querySelectorAll('[data-ug][aria-pressed=true]')].map(e=>e.dataset.ug)),F=wfFilesOf(c),n=WF.createRepeat(c,{spec:on('spec'),notes:on('notes'),team:on('team'),canvas:on('canvas'),files:F.filter(f=>WF.isImg(f)?ug.has(f.id):on('files'))});syncToCloudIfConfigured();
  S.p=n.id;proyek();if(!calm)$('proyek').querySelector('.l').animate([{opacity:0,transform:'translateX(60px)'},{opacity:1,transform:'none'}],{duration:480,easing:EZ});L?.aksi('senang','peace',2200,{you:1});omong('kata2',ucap('projectbaru',{p:n.title}));toast(`Order ke-${n.orderNo} dibuat. Isi deadline-nya di Edit`)}

/* ---------- brief: pratinjau dan ekspor PDF memakai openExport dari workflow2.js ---------- */
function isiBrief(){const h=$('sib'),c=kartuC(S.p);h.className='brf';h.innerHTML='<div class="nb"><button class="kc" data-kv>Buka kanvas</button><button class="hi" data-ab aria-pressed="false">Atur isi</button></div><div class="brw"></div>';const w=h.querySelector('.brw');WF.openExport(c,w);
  const g=w.querySelector('#x-go');g.textContent='Unduh PDF';g.className='kc';h.firstChild.prepend(g);h.firstChild.append(w.querySelector('#x-msg'));if(!bolehP(c))h.querySelector('[data-ab]').hidden=true;skalaB()}
function skalaB(){const v=$('sib').querySelector('.w2-xprev'),p=v?.firstElementChild;if(p)p.style.zoom=hp()?'':Math.min(1,(v.clientWidth-24)/680)}
function bukaKanvas(){const c=kartuC(S.p);S.kanvas=c.id;lama('workflow',()=>openBrief(c))}

/* ---------- file project ---------- */
const adaDrive=c=>hasSharedStorage()||!!marketById(c.marketId)?.storageUrl,bolehHF=(c,f)=>f.legacy?bolehP(c):f.by===aku()||isKoordinator();
let pesanF='';const kataF=t=>{pesanF=t.replace(/^[^\p{L}\p{N}]+/u,'');const e=$('sib').querySelector('#fms');if(e)e.textContent=pesanF};
const isiG=(f,z)=>WF.isImg(f)?`<img class="gb" src="${esc(WF.imgSrc(f,z))}" alt="" loading="lazy" referrerpolicy="no-referrer">`:`<span class="gb">${esc(/\.(\w{1,5})$/.exec(f.name||'')?.[1].toUpperCase()||'LINK')}</span>`;
function isiFile(){const c=kartuC(S.p),F=wfFilesOf(c),b=bolehP(c),dp=WF.thumbFile(c),O=WF.ordersOf(c).filter(x=>x!==c),ada=new Set(F.map(f=>driveIdOf(f.url)||f.url||f.src)),L0=S.fi==='lama'?O.flatMap(x=>wfFilesOf(x).filter(f=>!f.legacy&&!ada.has(driveIdOf(f.url)||f.url||f.src)).map(f=>({f,x}))):[];
  const h=$('sib'),tl=h.querySelector('#ftl');if(tl&&tl.contains(document.activeElement)&&S.fi==='link')return;   // link sedang diketik
  isi(h,`${b?`<label class="unf"><b>Unggah file</b><span>Pilih file, jatuhkan di halaman ini, atau tempel gambar</span><small>${adaDrive(c)?`Masuk ke Drive, folder ${esc(wfFolderOf(c))}`:'Belum ada penyimpanan Drive untuk market ini. Tempel link dulu'}</small><input type="file" id="fi" multiple></label>`:''}<div class="chp">${b?`<button class="hi" data-fa="link" aria-pressed="${S.fi==='link'}">Tempel link</button>`:''}<button class="hi" data-fa="folder">Buka folder Drive</button><button class="hi" data-fa="cek">Cek isi Drive</button>${b&&O.length?`<button class="hi" data-fa="lama" aria-pressed="${S.fi==='lama'}">Dari order sebelumnya</button>`:''}</div><p id="fms" role="status"></p>
  ${S.fi==='link'?`<form class="dp fe2" id="ftl"><label>Link<input class="in" id="flu" type="url" placeholder="https://drive.google.com/…" required></label><label>Nama file<input class="in" id="fln" placeholder="Boleh kosong" maxlength="120"></label><button class="kc">Simpan link</button></form>`:''}${S.fi==='lama'?`<div class="dp"><h2>Dari order sebelumnya</h2>${L0.map(({f,x})=>`<div class="jr2"><span>${esc(f.name)}<small>Order ke-${WF.orderRank(x)}</small></span><button class="hi" data-fb="${esc(f.id)}">Bawa</button></div>`).join('')||'<p>Semua filenya sudah ada di sini.</p>'}</div>`:''}
  ${F.length?`<div class="rf">${F.map(f=>`<button data-f="${esc(f.id)}">${isiG(f,400)}<b>${esc(f.name)}</b><small>${[f===dp?'Gambar depan':'',f.linkedFrom?'Dari order sebelumnya':'',wfPersonName(f.by)||'',f.at?hariT(f.at):'',fmtFileSize(f.size)].filter(Boolean).map(esc).join(', ')}</small></button>`).join('')}</div>`:'<p class="kos">Belum ada file.</p>'}`);kataF(pesanF)}
async function unggahP(l){const c=kartuC(S.p);l=[...l||[]];if(!l.length||!c||!bolehP(c))return;if(S.si!=='file')sisi('file');if(!adaDrive(c)){kataF('Belum ada penyimpanan Drive untuk market ini. Tempel link file-nya, atau minta Koordinator mengatur penyimpanan.');return}
  const dulu=mendesak();kataF(`Mengunggah 0 dari ${l.length}`);const r=await wfUploadMany(c,l,(d,n,nm)=>kataF(`Mengunggah ${d} dari ${n}. ${nm}`));if(r.ok){c.lastAct=Date.now();c.lastActBy=aku();syncToCloudIfConfigured()}kataF(r.failed.length?`${r.ok} terunggah, ${r.failed.length} gagal: ${r.failed.join('. ')}`:`${r.ok} file terunggah`);if(S.p===c.id&&S.pg==='proyek'){segarP();if(r.ok)kabar('file',dulu)}}
async function cekDrive(paksa){const c=kartuC(S.p);if(!paksa)pesanF='';if(!adaDrive(c))return paksa&&kataF('Belum ada penyimpanan Drive untuk market ini.');if(paksa)kataF('Membaca folder Drive');const r=await wfSyncDriveFolder(c,{force:!!paksa});if(S.p!==c.id||S.si!=='file')return;if(r.added){segarP();kataF(`${r.added} file dari Drive ditambahkan`)}else if(r.error)kataF(r.outdated?'Penyimpanan market ini perlu diperbarui ke Storage.gs terbaru.':r.error);else if(paksa)kataF('Sudah sama dengan isi folder Drive')}
function simpanLink(){const c=kartuC(S.p);let u=$('flu').value.trim();if(!u)return;if(!/^https?:\/\//i.test(u))u='https://'+u;if(!/^https?:\/\/\S+\.\S+$/i.test(u))return kataF('Link-nya belum benar.');document.activeElement?.blur();appState.wfFiles.push({id:uid('wfl'),cardId:c.id,by:aku(),at:Date.now(),name:$('fln').value.trim()||'Link Drive',url:u,kind:'link'});syncToCloudIfConfigured();S.fi='';kataF('Link tersimpan');segarP();kabar('file')}
function hapusF(c,f){if(f.legacy){const i=f.idx,l=c.links[i];c.links.splice(i,1);syncToCloudIfConfigured();segarP();return toast(`${f.name} dihapus`,()=>{kartuC(c.id)?.links.splice(i,0,l);syncToCloudIfConfigured();segarP()})}
  const r=appState.wfFiles.find(x=>x.id===f.id);wfRemoveFile(f.id);segarP();toast(`${f.name} dihapus`,()=>{const a=appState.wfFiles.find(x=>x.id===f.id);if(a)delete a.deleted;else{delete r.deleted;appState.wfFiles.push(r)}syncToCloudIfConfigured();segarP()})}
/* Lihat satu file: gambar langsung, video dan dokumen Drive lewat pratinjau Drive */
function lihatF(i){const c=kartuC(S.p),F=wfFilesOf(c),n=F.findIndex(f=>f.id===i),f=F[n],D=$('gb');if(!f)return;const id=WF.driveId(f),dp=WF.thumbFile(c);D.dataset.f=i;
  D.firstElementChild.innerHTML=WF.isImg(f)?`<img src="${esc(WF.imgSrc(f,1600))}" alt="${esc(f.name)}" referrerpolicy="no-referrer">`:id?`<iframe src="https://drive.google.com/file/d/${esc(id)}/preview" title="${esc(f.name)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`:`<span class="gb">${esc(/\.(\w{1,5})$/.exec(f.name||'')?.[1].toUpperCase()||'LINK')}</span>`;
  D.children[1].innerHTML=`${esc(f.name)}<small>${n+1} dari ${F.length}</small>`;
  D.children[2].innerHTML=`${F.length>1?`<button class="pls" data-g="-1" aria-label="File sebelumnya">${IK(KR)}</button><button class="pls" data-g="1" aria-label="File berikutnya">${IK(KN)}</button>`:''}<a class="hi" href="${esc(WF.dlUrl(f))}" target="_blank" rel="noopener">${id?'Unduh':'Buka link'}</a>${id?`<a class="hi" href="${esc(f.url)}" target="_blank" rel="noopener">Drive</a>`:''}${WF.isImg(f)&&f!==dp&&bolehP(c)?'<button class="hi" data-g="depan">Jadikan gambar depan</button>':''}${bolehHF(c,f)?'<button class="del" data-g="hapus">Hapus</button>':''}<button class="tx" data-tutup>Tutup</button>`;if(!D.open)D.showModal()}
$('gb').addEventListener('click',e=>{const d=e.target.closest('[data-g]')?.dataset.g,c=kartuC(S.p);if(!d||!c)return;const F=wfFilesOf(c),n=F.findIndex(f=>f.id===$('gb').dataset.f);if(+d)return lihatF(F[(n+ +d+F.length)%F.length].id);if(d==='depan'){c.thumb=F[n].id;WF.touch(c,'Gambar depan diganti');segarP();lihatF(F[n].id);return toast('Jadi gambar depan')}tutupD($('gb'),()=>hapusF(c,F[n]))});
$('gb').addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k)$('gb').querySelector(`[data-g="${k}"]`)?.click()});
$('gb').addEventListener('close',()=>$('gb').firstElementChild.innerHTML='');
/* File bisa dijatuhkan atau ditempel di mana saja pada halaman project */
for(const H of[$('proyek'),$('sisi')]){const ok=e=>e.dataTransfer?.types.includes('Files')&&P()&&bolehP(P().c);H.addEventListener('dragover',e=>{if(!ok(e))return;e.preventDefault();H.classList.add('jatuh')});H.addEventListener('dragleave',e=>{if(!H.contains(e.relatedTarget))H.classList.remove('jatuh')});H.addEventListener('drop',e=>{H.classList.remove('jatuh');if(!ok(e))return;e.preventDefault();unggahP(e.dataTransfer.files)})}
document.addEventListener('paste',e=>{if(!aktif()||S.pg!=='proyek')return;const l=[...e.clipboardData?.files||[]];if(!l.length)return;e.preventDefault();const s=new Date().toISOString().slice(0,19).replace(/[T:]/g,'-');unggahP(l.map((f,i)=>f.name&&f.name!=='image.png'?f:new File([f],`tempel-${s}${i?'-'+i:''}.${(f.type.split('/')[1]||'png').replace('jpeg','jpg')}`,{type:f.type})))});

/* ---------- ketukan di halaman project ---------- */
function klikP(b){const d=b.dataset;
  if(d.si)return sisi(d.si);if(b.id==='sit')return sisi('');if(d.th)return keTahap(d.th);if('k' in d)return hubungi(kartuC(S.p).contact);
  if(b.id==='orb'){S.org=!S.org;gambarP();if(S.org&&!calm)[...$('orp').querySelectorAll('.og1,label')].forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(-12px)'},{opacity:1,transform:'none'}],{duration:340,delay:i*30,easing:EZ,fill:'backwards'}));return}
  if(d.w!==undefined&&b.closest('#orp')){const c=kartuC(S.p),a=c.workers=c.workers||[],i=a.indexOf(d.w);i<0?a.push(d.w):a.splice(i,1);WF.briefChanged(c,`${wfPersonName(d.w)} ${i<0?'ditambahkan':'dilepas'} dari pengerja`);gambarP();return $('orp').querySelector(`[data-w="${CSS.escape(d.w)}"]`)?.focus({preventScroll:true})}
  if(d.lo){S.p=d.lo;proyek();if(!calm)$('proyek').querySelector('.l').animate([{opacity:0,transform:'translateX(60px)'},{opacity:1,transform:'none'}],{duration:480,easing:EZ});return}
  if('rvb' in d)return bukaRv(!S.rvb);if('rvs' in d)return simpanRv();if(d.r)return beresRv(d.r);
  if(d.sb){const t=$('rvt'),k='@'+mentionTokenFor(userById(d.sb));if(!t.value.includes(k))t.value=(t.value&&!/\s$/.test(t.value)?t.value+' ':t.value)+k+' ';return t.focus()}
  if(d.rf){S.rvf.has(d.rf)?S.rvf.delete(d.rf):S.rvf.add(d.rf);return b.setAttribute('aria-pressed',S.rvf.has(d.rf))}
  if(d.kh)return hapusKom(d.kh);if('kl' in d){S.kml+=100;const e=$('kml'),y=e.scrollHeight;isiKom();if(!hp())e.scrollTop+=e.scrollHeight-y;return}
  if(d.f)return lihatF(d.f);
  if('kv' in d)return bukaKanvas();if('ab' in d){const on=$('sib').classList.toggle('atur');b.setAttribute('aria-pressed',on);return skalaB()}
  if(d.fa){const c=kartuC(S.p);if(d.fa==='folder'){kataF('');return wfOpenCardFolder(c,{set textContent(t){kataF(t)}})}if(d.fa==='cek')return cekDrive(true);S.fi=S.fi===d.fa?'':d.fa;isiFile();return $('sib').querySelector('#flu')?.focus()}
  if(d.fb){const f=appState.wfFiles.find(x=>x.id===d.fb),c=kartuC(S.p);WF.linkFilesTo(c,[f]);WF.touch(c);segarP();return toast(`${f.name} dibawa ke order ini`)}
  if(d.uk){const on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',on);return b.querySelector('.sk').setAttribute('aria-checked',on)}
  if(d.ug)return b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');if('uo' in d)return buatUlang()}
$('sisi').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!nutup)klikP(b)});
$('sisi').addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='ftl')simpanLink();if(e.target.id==='kmf')kirimKom()});
$('sisi').addEventListener('change',e=>{if(e.target.id==='fi'){unggahP(e.target.files);e.target.value=''}});
$('proyek').addEventListener('input',e=>{if(e.target.id==='pp')atur(e.target)});
$('proyek').addEventListener('change',e=>{if(e.target.id==='pp')setProg(Math.round(+e.target.value));if(e.target.dataset.e==='pic'){const c=kartuC(S.p);c.pic=e.target.value;WF.touch(c,`PIC diganti ke ${wfPersonName(c.pic)}`);gambarP()}});
/* @ menyebut orang dan # menandai file memakai daftar dari app.js */
C.addEventListener('input',e=>{const t=e.target;if(t.id!=='kmi'&&t.id!=='rvt')return;cmtFileCard=kartuC(S.p);if(t.id==='kmi')cmtFit(t);mentionPopUpdate(t)});
C.addEventListener('keydown',e=>{const t=e.target;if(t.id!=='kmi'&&t.id!=='rvt')return;if(mentionPopKey(e,t))return;if(t.id==='kmi'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();kirimKom()}});
C.addEventListener('focusout',e=>{if(e.target.id==='kmi'||e.target.id==='rvt')setTimeout(mentionPopClose,150)});

/* ---------- perpindahan halaman project ---------- */
function kolom(){const t=$('sampul'),k=[...t.querySelectorAll('i')],h=t.querySelector('p');h.textContent='Project';
  return tutup('semua',t,async()=>{h.animate([{opacity:0,transform:'translateY(-.5em)'},{opacity:1,transform:'none'}],{duration:500,delay:420,easing:EZ,fill:'both'});
    await Promise.all(k.map((e,i)=>e.animate([{transform:'translateY(-101%)'},{transform:'none'}],{duration:560,delay:i*85,easing:LY,fill:'both'}).finished));ganti('semua');await tidur(420);
    h.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(.5em)'}],{duration:260,easing:'ease-in',fill:'forwards'});[...$('ls').children].forEach((e,i)=>naik(e,260+i*110));
    await Promise.all(k.map((e,i)=>e.animate([{transform:'none'},{transform:'translateY(101%)'}],{duration:620,delay:120+i*85,easing:LY,fill:'both'}).finished))})}
/* Nama client terbang dari kartunya ke tengah layar, lalu masuk ke kepala halaman project; saat menutup arahnya dibalik */
const NM=$('nama'),namaDi=e=>{const g=document.createRange();g.selectNodeContents(e.firstChild||e);const b=g.getBoundingClientRect(),k=parseFloat(getComputedStyle(e).fontSize)/parseFloat(getComputedStyle(NM).fontSize);return `translate(${b.x}px,${b.y+(b.height-NM.offsetHeight*k)/2}px) scale(${k})`},
 namaTengah=()=>{const k=Math.min(1,(innerWidth-40)/NM.offsetWidth);return `translate(${(innerWidth-NM.offsetWidth*k)/2}px,${(innerHeight-NM.offsetHeight*k)/2}px) scale(${k})`},
 terbang=(a,b,o)=>NM.animate([{transform:a},{transform:b}],{fill:'forwards',easing:LY,...o}).finished,namaKartu=e=>e.querySelector('b,h3')?.closest('.pj,.ap')?e.querySelector('b,h3'):e.querySelector('span:not(.th)')||e,namaHapus=()=>{NM.style.visibility='';NM.getAnimations().forEach(a=>a.cancel());$('proyek').querySelector('h1').style.visibility=''};
async function bukaProject(e){if(nutup)return;const t=$('lembar'),H=$('proyek').querySelector('h1');NM.textContent=S.pn=P().n;await tutup('proyek',t,async()=>{const a=bingkaiC(e);NM.style.visibility='visible';terbang(namaDi(namaKartu(e)),namaTengah(),{duration:580});
    await t.animate([{clipPath:a},{clipPath:'inset(0 round 0px)'}],{duration:580,easing:LY,fill:'both'}).finished;H.style.visibility='hidden';ganti('proyek');await tidur(200);
    t.animate([{opacity:1},{opacity:0}],{duration:460,delay:140,easing:'ease',fill:'both'});naik($('rk'),260);naik($('aks'),300);naik($('pgs'),340);if(!hp())naik($('sisi'),420);await terbang(namaTengah(),namaDi(H),{duration:680,easing:'cubic-bezier(.6,-.12,.25,1.1)'})});namaHapus()}
async function lipat(){if(nutup)return;const t=$('lembar'),n=S.p,p=S.dari==='semua'?'semua':'task',H=$('proyek').querySelector('h1');NM.textContent=S.pn;await tutup(p,t,async()=>{const a=namaDi(H);NM.style.visibility='visible';H.style.visibility='hidden';
    t.animate([{opacity:0},{opacity:1}],{duration:340,fill:'both'});await terbang(a,namaTengah(),{duration:520});ganti(p);await tidur(90);
    const k=[...$(p).querySelectorAll('[data-o]')].find(x=>x.dataset.o===n),e=k||$(p).querySelector(p==='task'?'#urg':'#ls');e.scrollIntoView({block:'nearest',inline:'nearest'});await tidur(30);
    if(k)terbang(namaTengah(),namaDi(namaKartu(k)),{duration:600});else NM.animate([{opacity:1},{opacity:0}],{duration:240,fill:'forwards'});
    await t.animate([{clipPath:'inset(0 round 0px)',opacity:1},{clipPath:bingkaiC(e),opacity:1,offset:.88},{clipPath:bingkaiC(e),opacity:0}],{duration:680,easing:LY,fill:'forwards'}).finished});namaHapus()}
/* Buka satu project dari mana saja. Dari halaman lain, tombol Kembali pulang ke halaman asalnya */
function bukaKartu(id,e){if(nutup)return;if(!kartuC(id))return toast('Project ini sudah dihapus');menu(false);lon(false);if(S.pg==='proyek'){if(S.p===id)return;S.p=id;return proyek()}S.p=id;S.dari=S.pg==='semua'?'semua':'task';return bukaProject(e?.isConnected?e:$('lo'))}

/* ---------- lonceng ---------- */
const bacaN=()=>mentionStoreLoad()||{read:[],notified:[]},isiN=()=>currentUser?mentionsForMe().filter(m=>kartuC(m.cardId)):[],VN={cmt:'menyebutmu di komentar',rev:'menyebutmu di revisi',revdone:'menyelesaikan revisimu'};
let nLalu=0;const sudahN=new Set();
function lonceng(){const r=bacaN().read,n=isiN().filter(m=>!r.includes(m.id)).length,B=$('lo');B.querySelector('b').textContent=n>9?'9+':n||'';B.classList.toggle('ada',!!n);B.setAttribute('aria-label',n?`Notifikasi, ${n} baru`:'Notifikasi');if(n>nLalu&&!calm)B.firstElementChild.animate([0,22,-18,13,-9,5,0].map(d=>({transform:`rotate(${d}deg)`})),{duration:1100,delay:500,easing:'ease-in-out'});nLalu=n;if(!$('ln').inert)gambarN()}
function gambarN(){const r=bacaN().read,l=isiN().slice(0,30);isi($('ln'),`<div class="lnh"><h2>Notifikasi</h2>${l.some(m=>!r.includes(m.id))?'<button class="tx" data-nb>Tandai dibaca</button>':''}</div>`+(l.map(m=>`<button class="nt${r.includes(m.id)?'':' baru'}" data-n="${esc(m.id)}"><i class="bl">${esc((wfPersonName(m.by)||'?')[0].toUpperCase())}</i><span><b>${esc(wfPersonName(m.by)||m.by)} ${VN[m.kind]} ${esc(kartuC(m.cardId).title)}</b><small>${esc(m.text)}</small><small>${hariT(m.at)}, ${jam(m.at)}</small></span></button>`).join('')||'<p class="kos">Belum ada notifikasi. Kalau ada yang menyebutmu, muncul di sini.</p>'))}
const lon=on=>{const e=$('ln');if(on){menu(false);gambarN();e.scrollTop=0}const dulu=!e.inert;e.classList.toggle('off',!on);e.inert=!on;$('lo').setAttribute('aria-expanded',!!on);if(on&&!dulu&&!calm)[...e.children].slice(0,9).forEach((x,i)=>x.animate([{opacity:0,transform:'translateY(-16px)'},{opacity:1,transform:'none'}],{duration:360,delay:60+i*45,easing:EZ,fill:'backwards'}))};
const tandaiN=l=>{const s=bacaN();for(const m of l)if(!s.read.includes(m.id))s.read.push(m.id);mentionStoreSave(s);renderBell();lonceng()};
$('lo').onclick=()=>lon($('ln').inert);
$('ln').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('nb' in b.dataset)return tandaiN(isiN());const m=isiN().find(x=>x.id===b.dataset.n);if(!m)return;tandaiN([m]);bukaKartu(m.cardId,b);if(m.kind!=='cmt')setTimeout(()=>S.pg==='proyek'&&$('rvs').scrollIntoView({block:'start',behavior:calm?'auto':'smooth'}),calm?0:1900)};
addEventListener('pointerdown',e=>{if(aktif()&&!$('ln').inert&&!e.target.closest?.('#ln,#lo'))lon(false)});addEventListener('keydown',e=>{if(!aktif()||e.key!=='Escape')return;if(!$('ln').inert){lon(false);$('lo').focus()}else if(S.pg==='proyek'&&S.si&&!PLH&&!C.querySelector('dialog[open]'))sisi('')});
/* Luxia hanya menyebut satu yang paling penting: revisi dulu, lalu komentar */
function sebutN(){const r=bacaN().read,u={rev:0,cmt:1,revdone:2},m=isiN().filter(m=>!r.includes(m.id)&&!sudahN.has(m.id)).sort((a,b)=>u[a.kind]-u[b.kind])[0];if(!m)return '';sudahN.add(m.id);return ucap('n'+m.kind,{o:wfPersonName(m.by)||'Seseorang',p:kartuC(m.cardId).title})}

/* ---------- target (gunung), KPI (pos di jalan), dan task-nya ----------
   Dibaca ulang dari appState tiap kali dipakai. Hitungan dan hak lihat memakai aturan app.js.
   Letak terakhir yang dilihat disimpan di perangkat, supaya kemajuan baru dimainkan saat gunungnya terlihat */
const LEPAS='lepas';   // KPI yang belum tersambung ke target
let SQ={};try{SQ=JSON.parse(localStorage.getItem('taskhub-cozy-kpi'))||{}}catch{}
const simpanQ=()=>{try{localStorage.setItem('taskhub-cozy-kpi',JSON.stringify(SQ))}catch{}};
/* Langkah KPI ada di weeklyTasks, dan punya salinan di dailyTasks selama dikerjakan */
const salinanX=()=>{const s=carriedFromIds(),m=new Map();for(const d of appState.dailyTasks||[])if(d.kpiTaskId&&!d.removed&&!s.has(d.id))m.set(d.kpiTaskId,d);return m};
const objX=({t,coll},m)=>{const d=coll==='weeklyTasks'?m.get(t.id):t;return {id:t.id,c:t,d,hr:coll==='dailyTasks',t:t.title,o:milik(t),done:!!t.done,jd:d?.date||t.scheduledDate||'',prog:t.done?100:taskProgress(d||t)||taskProgress(t)}};
const objK=(k,m)=>({id:k.id,c:k,t:k.title,o:k.pic,due:k.deadline?hariKe(k.deadline):Infinity,x:kpiTasksOf(k.id).filter(a=>canViewItem(a.t)).map(a=>objX(a,m))});
const bulanS=m=>m?new Date(m+'-01T00:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'}):'';
const objG=(g,m)=>{const i=aku()+':'+g.id,ing=n=>({get:()=>SQ[i]?.[n],set(v){(SQ[i]??=[])[n]=v;simpanQ()},configurable:true}),uang=g.kind==='income'&&+g.amount>0?+g.amount:0;
  return Object.defineProperties({id:g.id,c:g,t:g.title,j:[g.id===LEPAS?'':catInfo(g.category).label,bulanS(g.month)].filter(Boolean).join(', '),m:g.marketId||'',mn:g.id===LEPAS?'Belum ada target':marketById(g.marketId)?.name||'Semua market',uang,kini:uang?incomeActual(g):0,k:(appState.kpis||[]).filter(k=>(g.id===LEPAS?!targetById(k.targetId):k.targetId===g.id)&&kpiVisible(k)).map(k=>objK(k,m))},{q0:ing(0),v0:ing(1)})};
function targetL(){const m=salinanX(),l=(appState.targets||[]).filter(targetVisible).map(g=>objG(g,m)),x=objG({id:LEPAS,title:'KPI tanpa target'},m);if(x.k.length)l.push(x);return l.map((g,i)=>({g,i})).sort((a,b)=>menang(a.g)-menang(b.g)||a.i-b.i).map(a=>a.g)}
const TG=()=>targetL().find(g=>g.id===S.tg),KP=()=>TG()?.k.find(k=>k.id===S.kp),koor=()=>isKoordinator();
const beresK=k=>k.x.length>0&&k.x.every(x=>x.done),pctK=k=>k.x.length?k.x.filter(x=>x.done).length/k.x.length:0,lewatK=k=>k.due<0&&!beresK(k),merahK=k=>!beresK(k)&&k.due<=3;
const ketK=k=>beresK(k)?k.c.deadline&&k.x.some(x=>x.c.doneAt>k.c.deadline)?'Selesai terlambat':'Selesai':dl(k),uang=x=>'$'+Number(x).toLocaleString('id-ID'),nK=g=>g.k.filter(beresK).length,usaha=g=>g.k.length?g.k.reduce((a,k)=>a+pctK(k),0)/g.k.length:0;
/* Urutan jalan: yang selesai dulu, lalu deadline terdekat */
const jalanK=g=>[...g.k].sort((a,b)=>beresK(b)-beresK(a)||(a.due===b.due?0:a.due-b.due)),giliranK=g=>jalanK(g).find(k=>!beresK(k));
const hasil=g=>g.uang?{q:g.kini/g.uang,t:`${uang(g.kini)} dari ${uang(g.uang)}`}:{q:g.k.length?nK(g)/g.k.length:0,t:g.k.length?`${nK(g)} dari ${g.k.length} KPI selesai`:'Belum ada KPI'};
/* Target tidak punya deadline sendiri: mengikuti KPI yang paling akhir */
const akhirT=g=>{const l=g.k.map(k=>k.due).filter(d=>d<Infinity);return l.length?Math.max(...l):null};
/* Jenis gunung mengikuti market. j = jalan di lereng dari kaki ke puncak */
const pohon=(x,y,k,a,b)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v-16" stroke="#7a4b2c" stroke-width="5"/><circle cy="-25" r="14" fill="${a}"/><circle cx="8" cy="-18" r="9" fill="${b}"/></g>`,cemara=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v-8" stroke="#6b4a35" stroke-width="5"/><path d="M0-44 11-26H6L15-8H-15L-6-26H-11Z" fill="#2f6b57"/></g>`,kristal=(x,y,k,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M-8 0-10-26 0-42 10-26 8 0Z" fill="#7fe3e6"/><path d="M0-42 10-26 8 0H1Z" fill="#45b8cb"/></g>`;
const JENIS={
  // Etsy: bukit musim gugur dengan kios kerajinan
  Etsy:{w:'#a9552c',j:[[98,262],[236,234],[92,204],[216,172],[114,140],[192,108],[138,78],[160,46]],g:`<path d="M0 281C26 214 62 158 100 100 122 64 138 42 160 42S198 64 218 102C254 166 294 214 320 281Z" fill="#dd9150"/><path d="M160 42C182 42 198 64 218 102 254 166 294 214 320 281H196C232 206 214 110 160 42Z" fill="#c4743b"/><path d="M128 62C142 46 150 42 160 42S182 50 194 64C184 76 176 66 166 74S146 70 128 62Z" fill="#f4cf8a"/><path d="M34 214C90 190 120 222 176 204M84 126C112 116 130 134 160 126M190 168C214 158 234 172 258 166" fill="none" stroke="#f1b878" stroke-width="4" stroke-linecap="round" opacity=".55"/>`,
    d:pohon(70,232,.9,'#c8432e','#e0693c')+pohon(250,204,.8,'#f0b43c','#e08e2d')+pohon(118,186,.6,'#e0693c','#f0b43c')+pohon(224,148,.55,'#c8432e','#e0693c')+pohon(300,280,1.15,'#f0b43c','#e08e2d')+`<g transform="translate(228 280)"><path d="M0-34H46V0H0Z" fill="#8a5636"/><path d="M7-22H39V-9H7Z" fill="#ffe3ab"/><path d="M-5-34 2-50H44L51-34Z" fill="#fff6e6"/><path d="M5-34 9-50H19L17-34ZM29-34 27-50H37L41-34Z" fill="#d6543c"/><path d="M-4-34H50" stroke="#b5432f" stroke-width="3"/></g>`},
  // VGen: puncak kristal yang tajam
  VGen:{w:'#4d3f96',j:[[100,262],[240,238],[96,214],[208,188],[114,164],[186,138],[138,112],[168,84],[160,46]],g:`<path d="M2 281 66 162 90 194 160 38 206 146 232 112 318 281Z" fill="#7768c9" stroke="#7768c9" stroke-width="5" stroke-linejoin="round"/><path d="M160 38 206 146 184 176 214 281H318L232 112 222 150 206 146Z" fill="#5d4dad"/><path d="M160 38 118 132 144 152 158 100ZM66 162 90 194 74 236 48 232Z" fill="#a79bea"/><path d="M232 112 250 160 236 196 222 150Z" fill="#9285dc"/><path d="M160 38 176 76 162 92 146 72Z" fill="#e4defd"/>`,
    d:kristal(292,280,1.05,14)+kristal(270,282,.75,-12)+kristal(60,230,.6,-18)+kristal(250,206,.55,12)+kristal(84,164,.42,-10)+kristal(20,282,.8,-14)+[[214,92],[106,92],[262,96]].map(([x,y])=>`<path d="M${x} ${y-9}Q${x} ${y} ${x+9} ${y}Q${x} ${y} ${x} ${y+9}Q${x} ${y} ${x-9} ${y}Q${x} ${y} ${x} ${y-9}Z" fill="#fff"/>`).join('')},
  // Semua market: gunung salju dengan hutan cemara dan air terjun
  'Semua market':{w:'#3f5f7a',j:[[98,264],[250,236],[84,204],[224,172],[108,142],[192,112],[138,86],[160,44]],g:`<path d="M4 281 160 38 316 281Z" fill="#7d9db6" stroke="#7d9db6" stroke-width="8" stroke-linejoin="round"/><path d="M160 38 316 281H206L176 190 196 130Z" fill="#62839e"/><path d="M160 34 202 100 186 112 172 98 156 118 140 100 120 108 116 102Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M262 196C258 220 266 236 260 281H282C284 246 276 226 274 214Z" fill="#bfe6f5"/><path d="M268 210V276" stroke="#fff" stroke-width="3" stroke-dasharray="9 7"/>`,
    d:cemara(70,232,.8)+cemara(50,262,.9)+cemara(232,206,.7)+cemara(116,186,.6)+cemara(300,281,1.1)+cemara(240,281,.9)+cemara(22,281,1)+cemara(214,150,.5)}};
/* Bentuk dipilih di pengaturan market. Market lama yang belum memilih mengikuti namanya */
const gunungM=m=>m&&(JENIS[m.gunung]?m.gunung:Object.keys(JENIS).find(j=>m.name.toLowerCase().includes(j.toLowerCase())))||'Semua market',jenis=g=>JENIS[gunungM(marketById(g.m))];
const titik=(q,J)=>{const P=J.slice(1).map((b,i)=>Math.hypot(b[0]-J[i][0],b[1]-J[i][1]));let d=q*P.reduce((a,b)=>a+b);for(let i=0;i<P.length;i++){if(d<=P[i]||i===P.length-1){const r=Math.min(1,d/P[i]),a=J[i],b=J[i+1];return [a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r]}d-=P[i]}};
/* Letak kita di gunung: rata-rata task selesai dari semua KPI, jadi tiap task yang dicentang menaikkan jalannya. Puncak hanya kalau semua KPI selesai */
const letak=g=>!g.k.length?0:nK(g)===g.k.length?1:Math.min(.985,usaha(g));
/* Letak di jalan KPI, dalam hitungan pos: semua pos yang selesai, ditambah bagian dari pos berikutnya */
const langkah=g=>{const n=giliranK(g);return !g.k.length?0:n?nK(g)+pctK(n):g.k.length+1};
const ingatQ=g=>{g.q0??=letak(g);g.v0??=langkah(g)},tamat=g=>letak(g)===1,menang=g=>tamat(g)&&(g.q0??1)===1;
/* Target kedua dari market yang sama dibalik arahnya supaya tidak kembar */
const gunung=(g,q=letak(g),balik=(appState.targets||[]).filter(a=>(a.marketId||'')===g.m).findIndex(a=>a.id===g.id)%2===1)=>{const J=jenis(g),[x,y]=titik(q,J.j),d='M'+J.j.map(a=>a.join(' ')).join('L');return `<svg class="gg" viewBox="0 0 320 280" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g${balik?' transform="translate(320 0) scale(-1 1)"':''}>${J.g}<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path class="nyl" pathLength="1" d="${d}" fill="none" stroke="${J.w}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${q} 2"/><path class="nyl" pathLength="1" d="${d}" fill="none" stroke="var(--ac)" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${q} 2"/>${J.d}<path d="M160 46V10" stroke="${J.w}" stroke-width="4" stroke-linecap="round"/><path class="bd" d="M162 10h30l-8 9 8 9h-30Z" fill="var(--ac)"/><g class="pdk" style="transform:translate(${x}px,${y}px)"><circle r="9" fill="#fff" stroke="${J.w}" stroke-width="5"/></g></g></svg>`};
/* Titik dan jalan yang menyala selalu bergerak bersama */
const tandaiG=(w,g,q)=>{const[x,y]=titik(q,jenis(g).j);w.querySelector('.pdk').style.transform=`translate(${x}px,${y}px)`;for(const e of w.querySelectorAll('.nyl'))e.setAttribute('stroke-dasharray',`${q} 2`)};
/* Gunung berpijak di tanah: yang mulur dan berayun adalah puncaknya */
const goyangG=(w,k=1,ms=620)=>calm||w.querySelector('.gg')?.animate([{transform:'none'},{transform:`scale(${1+.035*k},${1-.05*k})`,offset:.22},{transform:`scale(${1-.02*k},${1+.045*k}) skewX(${-1.6*k}deg)`,offset:.5},{transform:`scale(1,${1-.012*k}) skewX(${1*k}deg)`,offset:.76},{transform:'none'}],{duration:ms,easing:'ease-in-out'});
/* Mendaki dari a ke b. NAIK menyimpan letak saat ini supaya gambar ulang di tengah jalan tidak melompat */
let NAIK=null;function mendaki(w,g,a,b,d,tunda,tiap,usai){const t0=performance.now()+tunda,m=w.querySelector('.pdk'),N=NAIK={g,q:a};requestAnimationFrame(function f(n){if(!m.isConnected||NAIK!==N){if(NAIK===N)NAIK=null;return}const k=Math.max(0,Math.min(1,(n-t0)/d)),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;N.q=a+(b-a)*e;tandaiG(w,g,N.q);tiap?.(e);if(k<1)return requestAnimationFrame(f);NAIK=null;if(b>a)goyangG(w);usai?.()})}
/* Penghargaan: medali emas berisi gunung target itu */
const KERANG=Array.from({length:28},(_,i)=>{const a=i*Math.PI/14,r=i%2?47:53;return (60+Math.cos(a)*r).toFixed(1)+' '+(54+Math.sin(a)*r).toFixed(1)}).join('L'),
 isiM=(g,k='')=>{const J=jenis(g);return `<svg class="${k}" viewBox="0 0 120 142" aria-hidden="true"><path d="M38 84 22 136 40 130 52 141 64 92Z" fill="${J.w}"/><path d="M82 84 98 136 80 130 68 141 56 92Z" fill="${J.w}"/><path d="M82 84 98 136 80 130 74 112Z" fill="#fff" opacity=".18"/><path d="M${KERANG}Z" fill="#eda62b" stroke="#eda62b" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="54" r="43" fill="#ffd968"/><circle cx="60" cy="54" r="36" fill="#fff1c4"/><g transform="translate(33 26) scale(.169)">${J.g}<path d="M160 46V-6" stroke="${J.w}" stroke-width="9"/><path d="M162-6h44l-12 13 12 13h-44Z" fill="#e8577a"/></g></svg>`},
 medali=(g,k='kil')=>`<span class="mdl ${k}">${isiM(g)}</span>`;

const papanM=g=>`<span class="pl">${esc(g.mn)}</span>`;
const kabarT=g=>{const l=g.k.filter(lewatK).length,n=giliranK(g);return l?`<small class="pn x">${l} KPI lewat deadline</small>`:`<small class="pn">${n?'Berikutnya: '+esc(n.t):g.k.length?menang(g)?'Target selesai':'Buka untuk merayakan':koor()?'Buka untuk menambah KPI':'Belum ada KPI'}</small>`};
/* Saringan market dan kategori ada di satu daftar */
function saringT(l){const e=$('kf'),f=S.ft||'',M=[...new Set((appState.targets||[]).map(g=>g.marketId).filter(i=>marketById(i)))],K=KPI_CATEGORIES.filter(c=>(appState.targets||[]).some(g=>g.category===c.id));
  isi(e,`<option value="">Semua target</option>${M.length?`<optgroup label="Market">${M.map(i=>`<option value="m${esc(i)}">${esc(marketById(i).name)}</option>`).join('')}</optgroup>`:''}${K.length?`<optgroup label="Kategori">${K.map(c=>`<option value="k${c.id}">${esc(c.label)}</option>`).join('')}</optgroup>`:''}`);e.value=f;if(e.selectedIndex<0)e.value=S.ft='';e.hidden=M.length+K.length<2;
  const v=e.value;return !v?l:l.filter(g=>v[0]==='m'?g.m===v.slice(1)||g.k.some(k=>k.c.marketId===v.slice(1)):g.c.category===v.slice(1)||g.k.some(k=>k.c.category===v.slice(1)))}
function isiT(){const S0=saringT(targetL());$('target').querySelector('[data-a=tbaru]').hidden=!koor();$('kl').classList.toggle('rapat',S0.length>(innerWidth<900?1:3));isi($('kl'),S0.map(g=>{const h=hasil(g),a=akhirT(g);return `<button class="tk${menang(g)?' ok':''}" data-tt="${esc(g.id)}"><span class="gp">${gunung(g,g.q0)}${papanM(g)}</span><span class="ik"><b>${esc(g.t)}</b><small>${[g.j,a===null||tamat(g)?'':dl({due:a}).toLowerCase()].filter(Boolean).map(esc).join(', ')}</small><span class="bar"><i style="width:${Math.min(100,h.q*100)}%"></i></span><span class="ds"><span>${h.t}</span>${g.uang&&g.k.length?`<small>${nK(g)} dari ${g.k.length} KPI selesai</small>`:''}</span>${kabarT(g)}</span>${menang(g)?medali(g):''}</button>`}).join('')||`<p style="align-self:center">${S.ft?'Tidak ada target yang cocok.':koor()?'Belum ada target. Tambahkan satu dulu, ya.':'Belum ada target yang melibatkanmu.'}</p>`)}
const CEK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>',HIAS=['<path d="M40 92V58" stroke="#8a5a3c" stroke-width="7"/><circle cx="40" cy="38" r="27" fill="var(--h2)"/><circle cx="56" cy="50" r="17" fill="var(--h3)"/>','<path d="M8 90C4 66 24 56 36 66c6-20 38-14 36 8 8 4 8 12 4 16Z" fill="var(--h2)"/><circle cx="26" cy="74" r="4" fill="#f59fb0"/><circle cx="46" cy="70" r="4" fill="#f7c65b"/><circle cx="62" cy="80" r="4" fill="#f59fb0"/>','<path d="M40 92V70" stroke="#8a5a3c" stroke-width="7"/><path d="M40 8 64 44H54L70 74H10L26 44H16Z" fill="var(--h3)"/>','<path d="M6 90 24 54 44 44 66 60 76 90Z" fill="color-mix(in srgb,var(--mut) 60%,var(--wall))"/><path d="M44 44 66 60 76 90H50Z" fill="color-mix(in srgb,var(--mut) 80%,var(--wall))"/>','<path d="M40 92V70" stroke="#8a5a3c" stroke-width="7"/><path d="M40 8 64 44H54L70 74H10L26 44H16Z" fill="var(--h3)"/><path d="M40 8 56 32 46 30 40 38 33 30 24 32ZM26 44 54 44 60 56 46 52 34 58 20 55Z" fill="#fff"/>','<path d="M18 66a14 14 0 0 1 2-27 20 20 0 0 1 38-4 15 15 0 0 1 4 31Z" fill="#fff" opacity=".85"/>'],
 BENDERA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4h12l-3 4 3 4H6"/></svg>',TENDA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20 12 5l9 15ZM12 12l-4 8h8Z"/></svg>';
/* Di halaman semua target, gunung yang task-nya baru dicentang ikut naik. Yang siap dirayakan menunggu dibuka */
const naikT=()=>targetL().forEach(g=>{const a=g.q0,b=letak(g);if(a===b||b===1)return;const w=$('kl').querySelector(`[data-tt="${CSS.escape(g.id)}"] .gp`);if(!w)return;g.q0=b;if(calm)return tandaiG(w,g,b);const t0=performance.now()+1000;requestAnimationFrame(function f(n){if(!w.isConnected)return;const k=Math.max(0,Math.min(1,(n-t0)/1100)),e=k*k*(3-2*k);tandaiG(w,g,a+(b-a)*e);if(k<1)requestAnimationFrame(f);else if(b>a)goyangG(w)})});
const urutX=(a,b)=>(a.jd||'9').localeCompare(b.jd||'9'),dsk=s=>s?.trim()?`<p class="dsk">${esc(s.trim())}</p>`:'';
/* Urutan di dokumen dari kaki ke puncak; di layar dibalik, jadi jalannya dimulai dari bawah */
function isiJalan(){const g=TG(),h=hasil(g),J=jalanK(g),n=giliranK(g)?.id,N=J.length,atur=koor()&&g.id!==LEPAS;$('tgt').querySelector('h1').textContent=g.t;$('ut').textContent=g.id===LEPAS?'Sambungkan ke target lewat Ubah KPI':`Target ${g.m?g.mn:'semua market'}, ${g.j[0].toLowerCase()+g.j.slice(1)}`;$('g5').innerHTML=gunung(g,NAIK?.g.id===g.id?NAIK.q:g.q0)+papanM(g);
  $('rt').innerHTML=`<div class="hs"><small>${g.uang?'Hasil, dari laporan market':'Hasil'}</small><b>${h.t}</b><div class="bar"><i style="width:${Math.min(100,h.q*100)}%"></i></div></div>${g.uang&&N?`<div class="hp0"><small>Usaha</small><b>${nK(g)} dari ${N} KPI selesai</b></div>`:''}${atur?'<button class="kc" data-a="kbaru">Tambah KPI</button><button class="tx" data-a="tubah" style="margin-left:-20px">Ubah target</button>':''}${dsk(g.c.desc)}`;
  const ok=N&&nK(g)===N,kurang=g.uang?g.kini<g.uang?(ok?`Semua usahanya selesai. Hasilnya masih kurang ${uang(g.uang-g.kini)}`:`Kurang ${uang(g.uang-g.kini)} lagi`):'Target tercapai!':ok?'Target tercapai!':'Selesaikan semua KPI untuk sampai di sini',hias=r=>{const t=r/Math.max(1,N-1);return HIAS[(t<.34?0:t<.7?2:4)+r%2]};
  $('pt').innerHTML=`<div id="jl"><svg aria-hidden="true"></svg><div class="ps uj b"><span class="nd">${TENDA}</span><span>${N?'Mulai dari sini':koor()?'Belum ada KPI. Tambahkan usaha pertama untuk mulai mendaki.':'Belum ada KPI di target ini.'}</span></div>${J.map((k,r)=>{const d=k.x.filter(x=>x.done).length,nx=k.x.filter(x=>!x.done).sort(urutX)[0],ok=beresK(k),i=k.id;return `<button class="ps${r%2?' b':''}" data-kk="${esc(i)}"><span class="nd${ok?' ok':''}${lewatK(k)?' x':''}${i===n?' kini':''}" style="--q:${pctK(k)*100}">${ok?CEK:`<span>${r+1}</span>`}</span><span class="kr2">${i===n?'<em>Lanjut di sini</em>':''}<b>${esc(k.t)}</b><span class="ds"><span>PIC ${esc(nama(k.o))}</span><b class="${merahK(k)?'x':''}">${ketK(k)}</b></span><span class="ds"><span>${k.x.length?`${d} dari ${k.x.length} task selesai`:'Belum ada task'}</span></span>${nx?`<small class="nx">Langkah berikutnya: ${esc(nx.t)}</small>`:''}</span><svg class="hs2" viewBox="0 0 80 96" aria-hidden="true">${hias(r)}</svg></button>`}).join('')}${g.id===LEPAS?'':`<div class="ps uj pk${N%2?' b':''}">${ok?`<button class="nd ${menang(g)?'md':'kini'}" data-a="raya" aria-label="Rayakan lagi">${menang(g)?medali(g):BENDERA}</button>`:`<span class="nd">${BENDERA}</span>`}<span><b>${esc(g.t)}</b>${kurang}</span></div>`}</div>`}
/* Jalan digambar mengikuti letak pos yang sebenarnya, jadi tetap pas untuk nama panjang dan banyak KPI */
let POS=[],kiniP=0,JG=null,UJ=[];
function jejak(gambar){const w=$('jl');if(!w||!w.offsetWidth)return;const s=w.firstElementChild,ps=[...w.querySelectorAll('.ps')],t=ps.map(e=>{const n=e.querySelector('.nd');return [e.offsetLeft+n.offsetLeft+n.offsetWidth/2,e.offsetTop+n.offsetTop+n.offsetHeight/2]});POS=t;kiniP=Math.max(0,ps.findIndex(e=>e.querySelector('.kini')));const g=TG(),v=g.v0??langkah(g),R=ps.map(e=>e.querySelector('.nd').offsetWidth/2);
  const L=a=>`M${a[0].join(' ')}`+a.slice(1).map((b,i)=>{const[x,y]=a[i],h=(b[1]-y)*.55;return `C${x} ${y+h} ${b[0]} ${b[1]-h} ${b[0]} ${b[1]}`}).join('');
  s.innerHTML=`<path d="${L(t)}" stroke="color-mix(in srgb,var(--wall),var(--ink) 13%)" stroke-width="26"/><path class="nyl" d="${L(t)}" stroke="var(--ac)" stroke-width="26"/><path d="${L(t)}" stroke="var(--card)" stroke-opacity=".75" stroke-width="3" stroke-dasharray="2 13"/>`;
  const n=s.children[1];UJ=t.map((_,i)=>{if(!i)return{p:0,r:R[0]};const q=document.createElementNS('http://www.w3.org/2000/svg','path');q.setAttribute('d',L(t.slice(0,i+1)));return{p:q.getTotalLength(),r:R[i]}});nyalakan(v);
  if(gambar&&!calm&&v){const l=panjangJ(v);n.animate([{strokeDasharray:'0 99999'},{strokeDasharray:`${l} 99999`}],{duration:600+v*90,delay:320,easing:'cubic-bezier(.4,0,.2,1)',fill:'backwards'})}}
/* Bagian dari satu pos diukur dari tepi lingkaran ke tepi lingkaran, supaya 1 task pun terlihat */
const panjangJ=v=>{const i=Math.min(Math.floor(v),UJ.length-1),a=UJ[i],b=UJ[i+1],q=v-i;return !a?0:!b||!q?a.p:a.p+a.r+(b.p-b.r-a.p-a.r)*q},nyalakan=v=>$('jl').querySelector('svg .nyl')?.setAttribute('stroke-dasharray',`${panjangJ(v)} 99999`);
/* Kemajuan sejak terakhir dilihat dimainkan: gunung dan jalan KPI naik bersama. Kalau sampai puncak, dirayakan */
function majuJ(){const g=TG();if(!g)return;const a=g.q0??letak(g),b=letak(g),va=g.v0??langkah(g),vb=langkah(g);g.q0=b;g.v0=vb;if(a===b&&va===vb)return;const sampai=()=>b===1&&a<1&&g.id!==LEPAS&&S.pg==='tgt'&&rayakan();
  if(calm){tandaiG($('g5'),g,b);nyalakan(vb);return sampai()}const p=$('pt'),s0=p.scrollTop,s1=b===1?0:s0;
  mendaki($('g5'),g,a,b,b===1?1900:1200,500,e=>{if(S.tg!==g.id)return;nyalakan(va+(vb-va)*e);if(s1!==s0)p.scrollTop=s0+(s1-s0)*e},sampai)}
/* ---------- sampai di puncak: gunung menyemburkan koin emas, koinnya mengisi penghargaan ---------- */
let henti=null;
function rayakan(){if(henti)return;const g=TG(),W=$('g5'),J=$('juara'),K=$('koin'),L0=$('tgt').querySelector('.l'),hal=()=>S.pg==='tgt'&&S.tg===g.id;let mati=false,tm=[];const nanti=(f,d)=>tm.push(setTimeout(()=>!mati&&f(),d));
  const isi=()=>{const r=L0.getBoundingClientRect(),y=innerWidth<900?Math.max(r.top,$('sill').getBoundingClientRect().bottom):r.top;J.style.cssText=`left:${r.left}px;top:${y}px;width:${r.width}px;height:${Math.min(innerHeight,r.bottom)-y}px`;
    J.innerHTML=`<span class="mdl">${isiM(g,'ks')}${isiM(g,'em')}</span><h2 id="jh">${g.uang>g.kini?'Semua KPI selesai!':'Target selesai!'}</h2><p>${esc(g.t)}</p><button class="go">Pasang di puncak</button>`;J.hidden=false;L0.inert=true},
   tutupJ=()=>{mati=true;henti=null;tm.forEach(clearTimeout);J.hidden=true;J.innerHTML='';K.hidden=true;L0.inert=false;removeEventListener('keydown',esc2)},esc2=e=>{if(e.key==='Escape'&&J.querySelector('.go')?.style.visibility!=='hidden')pasang()};
  henti=tutupJ;addEventListener('keydown',esc2);
  const pasangN=()=>{const n=$('jl').querySelector('.pk .nd');n.className='nd md';n.innerHTML=medali(g);return n};
  async function pasang(){if(mati||J.dataset.pergi)return;J.dataset.pergi=1;const m=J.querySelector('.mdl'),n=pasangN(),t=n.firstElementChild;$('pt').scrollTop=0;
    if(!calm){const a=m.getBoundingClientRect(),b=t.getBoundingClientRect();t.style.visibility='hidden';J.animate([{backgroundColor:getComputedStyle(J).backgroundColor},{backgroundColor:'transparent'}],{duration:420,fill:'forwards'});for(const e of[...J.children].slice(1))e.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
      await m.animate([{transform:'none'},{transform:`translate(${b.x+b.width/2-a.x-a.width/2}px,${b.y+b.height/2-a.y-a.height/2}px) scale(${b.width/a.width})`}],{duration:720,easing:'cubic-bezier(.6,-.2,.2,1)',fill:'forwards'}).finished;
      t.style.visibility='';if(!mati)n.animate([{scale:1},{scale:1.22},{scale:.94},{scale:1}],{duration:520,easing:'ease-out'})}
    delete J.dataset.pergi;if(!mati){tutupJ();n.focus({preventScroll:true})}}
  const siapJ=()=>{J.querySelector('.go').onclick=pasang};delete J.dataset.pergi;
  L?.pesta();L?.aksi('senang','hati',7000,{you:1});omong('kata5',ucap('kpipuncak'));
  if(calm){isi();siapJ();return J.querySelector('.go').focus()}
  // gunung menarik napas, lalu puncaknya menyembur dan bergetar
  const G=W.querySelector('.gg'),r=kotakG(G),px=r.x+160*r.k,py=r.y+46*r.k,tanah=r.y+280*r.k,X=K.getContext('2d'),D=Math.min(2,devicePixelRatio||1);
  G.animate([{transform:'none'},{transform:'scale(1.07,.88)',offset:.55},{transform:'scale(.95,1.1)',offset:.8},{transform:'none'}],{duration:900,easing:'ease-in-out'});
  nanti(()=>{const f=[];for(let i=0;i<=26;i++){const k=1-i/26,z=i%2?1:-1;f.push({transform:i===26?'none':`scale(${1-.018*z*k},${1+.03*z*k}) skewX(${z*1.5*k}deg)`})}G.animate(f,{duration:3300,easing:'linear'});for(const e of W.querySelectorAll('.nyl'))e.animate([{strokeWidth:e.getAttribute('stroke-width')},{strokeWidth:+e.getAttribute('stroke-width')+4},{strokeWidth:e.getAttribute('stroke-width')}],{duration:640,iterations:5,easing:'ease-in-out'})},900);
  K.width=innerWidth*D;K.height=innerHeight*D;K.hidden=false;
  const S0=document.createElement('canvas'),q=S0.getContext('2d');S0.width=S0.height=64;for(const[c,R]of[['#c97f16',31],['#f7b733',28],['#ffd968',22],['#f2aa2a',19]]){q.fillStyle=c;q.beginPath();q.arc(32,32,R,0,7);q.fill()}q.fillStyle='#fff0b8';q.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,R=i%2?5.500:13;q.lineTo(32+Math.cos(a)*R,32+Math.sin(a)*R)}q.fill();
  const koin=[],kilat=[],TUJU=42,BEBAS=Math.min(110,Math.round(innerWidth/11));let dikirim=0,bebas=0,masukK=0,lalu=performance.now();const t0=lalu+820,acak=Math.random;let em,mm,full=false;
  nanti(()=>{isi();J.querySelector('.em').style.clipPath='inset(100% -10% 0 -10%)';for(const e of[...J.children].slice(1))e.style.visibility='hidden';J.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease'});em=J.querySelector('.em');mm=J.querySelector('.mdl');mm.animate([{transform:'translateY(40px) scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:620,easing:'cubic-bezier(.3,1.5,.5,1)'})},1500);
  const penuh=()=>{full=true;em.style.clipPath='';mm.classList.add('kil');mm.animate([{transform:'none'},{transform:'scale(1.25) rotate(-5deg)'},{transform:'scale(.95) rotate(3deg)'},{transform:'none'}],{duration:760,easing:'ease-out'});const b=mm.getBoundingClientRect();for(let i=0;i<26;i++){const a=i/26*6.28;kilat.push({x:b.x+b.width/2,y:b.y+b.height*.4,a,v:190+acak()*260,t:0})}
    L?.pesta();[...J.children].slice(1).forEach((e,i)=>{e.style.visibility='';e.animate([{opacity:0,transform:'translateY(22px) scale(.92)'},{opacity:1,transform:'none'}],{duration:560,delay:160+i*110,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'backwards'})});siapJ();J.querySelector('.go').focus({preventScroll:true})};
  requestAnimationFrame(function f(n){if(mati)return;if(!hal())return tutupJ();const d=Math.min(.033,(n-lalu)/1000);lalu=n;const T=(n-t0)/1000;X.setTransform(D,0,0,D,0,0);X.clearRect(0,0,innerWidth,innerHeight);
    if(T>0&&T<3.9){const k=Math.min(1,T*5,(3.9-T)*1.6),R=(70+Math.sin(n/70)*9)*Math.max(.6,r.k)*k,c=X.createRadialGradient(px,py,0,px,py,R);c.addColorStop(0,'rgba(255,244,190,.95)');c.addColorStop(.35,'rgba(255,196,60,.55)');c.addColorStop(1,'rgba(255,170,30,0)');X.fillStyle=c;X.fillRect(px-R,py-R,R*2,R*2)}
    const mau=Math.min(BEBAS,Math.max(0,T)/2.900*BEBAS+(T>0?14:0)),sk=Math.min(1.15,Math.max(.62,r.k*.8));while(bebas<mau){bebas++;koin.push({x:px+(acak()-.5)*16*r.k,y:py,vx:(acak()-.5)*Math.min(620,innerWidth*.75),vy:-(520+acak()*430)*Math.min(1,.35+py/420),s:(17+acak()*13)*sk,p:acak()*6,w:5+acak()*9,n:0,o:1})}
    if(mm){const kirim=Math.min(TUJU,Math.max(0,T-1.050)/2.100*TUJU);while(dikirim<kirim){dikirim++;koin.push({u:0,x0:px,y0:py,c:acak(),s:(20+acak()*10)*sk,p:acak()*6,w:9})}}
    const b=mm?.getBoundingClientRect();
    for(let i=koin.length-1;i>=0;i--){const c=koin[i];c.p+=c.w*d;let o=1;
      if(c.u!==undefined){c.u+=d/.95;const u=Math.min(1,c.u),e=u*u*(3-2*u)*.6+u*u*.4,tx=b.x+b.width/2,ty=b.y+b.height*.4,cx=(c.x0+tx)/2+(c.c-.5)*160,cy=Math.max(-60,Math.min(c.y0,ty)-120-c.c*190);c.x=(1-e)*(1-e)*c.x0+2*(1-e)*e*cx+e*e*tx;c.y=(1-e)*(1-e)*c.y0+2*(1-e)*e*cy+e*e*ty;
        if(u===1){koin.splice(i,1);masukK++;em.style.clipPath=`inset(${100-masukK/TUJU*100}% -10% 0 -10%)`;if(masukK%3===0)mm.animate([{scale:1},{scale:1.05},{scale:1}],{duration:160});if(masukK===TUJU)penuh();continue}}
      else{c.vy+=1050*d;c.x+=c.vx*d;c.y+=c.vy*d;if(c.vy>0&&c.n<2&&c.y>tanah-c.s/2&&c.y<tanah+30&&c.x>r.x-40){c.y=tanah-c.s/2;c.vy*=-.42;c.vx*=.6;c.n++}if(c.n>1)c.o-=d*2.200;o=c.o;if(o<=0||c.y>innerHeight+40){koin.splice(i,1);continue}}
      const z=Math.cos(c.p),h=c.s/2;X.globalAlpha=o;X.save();X.translate(c.x,c.y);X.fillStyle='#b8730f';X.beginPath();X.ellipse(h*.12*Math.sign(z),0,Math.max(h*.16,Math.abs(z)*h),h,0,0,7);X.fill();X.scale(Math.max(.08,Math.abs(z)),1);X.drawImage(S0,-h,-h,c.s,c.s);X.restore()}
    for(let i=kilat.length-1;i>=0;i--){const c=kilat[i];c.t+=d*1.300;if(c.t>=1){kilat.splice(i,1);continue}const e=1-Math.pow(1-c.t,3),x=c.x+Math.cos(c.a)*c.v*e,y=c.y+Math.sin(c.a)*c.v*e,z=9*(1-c.t);X.globalAlpha=1-c.t;X.fillStyle=i%2?'#ffd968':'#f2a02a';X.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4,R=j%2?z*.35:z;X.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}X.fill()}
    X.globalAlpha=1;if(full&&!koin.length&&!kilat.length){K.hidden=true;return}requestAnimationFrame(f)})}
/* Masuk dari kaki gunung, lalu pandangan naik sampai pos yang sedang dikerjakan */
/* Selama pandangan bergerak pos tidak bisa diklik, supaya tidak salah buka */
let naikJ=0,selesaiJ=()=>{};function keGiliran(pelan){const p=$('pt'),m=p.scrollHeight-p.clientHeight,t=m>0&&POS[kiniP]?POS[kiniP][1]/(1+p.clientHeight/m):0;cancelAnimationFrame(naikJ);if(!pelan||calm||m<4)return p.scrollTop=t;p.scrollTop=m;const a=performance.now()+250,d=Math.min(1100,500+kiniP*90),w=$('jl');w.style.pointerEvents='none';selesaiJ=()=>{cancelAnimationFrame(naikJ);w.style.pointerEvents=''};naikJ=requestAnimationFrame(function f(n){const q=Math.max(0,Math.min(1,(n-a)/d)),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2;p.scrollTop=m+(t-m)*e;if(q<1)naikJ=requestAnimationFrame(f);else selesaiJ()})}
for(const n of['wheel','pointerdown','keydown'])addEventListener(n,()=>selesaiJ(),{passive:true});
/* ---------- satu KPI ---------- */
const hariS=x=>{const n=hariKe(x);return n?n===1?'Besok':n===-1?'Kemarin':tgl(x):'Hari ini'},kapanX=x=>!x.jd?'Belum dijadwalkan':hariS(x.jd)+(x.jd<getTodayISO()&&!x.done?', terlewat':'');
const ketX=x=>[nama(x.o),x.done||x.o===aku()&&x.jd===getTodayISO()?'':kapanX(x),x.prog&&!x.done?x.prog+'%':'',x.d?.notes?.[x.d.date]?'Ada catatan':''].filter(Boolean).join(' · ');
const bolehA=k=>canManageKpiTasks(k.c)||currentUser.role==='admin';   // sama dengan formulir lama: PIC, Admin, dan Koordinator bisa menambah
const barisX=(x,k)=>{const o=buka==='x'+x.id,h=getTodayISO(),bisa=canEditItem(x.c),ed=bisa||canManageKpiTasks(k.c),l=assignableUsers().map(u=>u.id);if(!l.includes(x.o))l.unshift(x.o);return `<div class="t${o?' open':''}" data-x="${esc(x.id)}"><div class="ln"><button class="q" role="checkbox" aria-checked="${x.done}"${bisa?'':' disabled'}>${ck}<span>${esc(x.t)}<small>${esc(ketX(x))}</small></span></button>${x.o===aku()&&!x.done&&!(x.hr&&x.jd===h)?`<button class="hi" aria-pressed="${x.jd===h}" aria-label="Kerjakan hari ini: ${esc(x.t)}">${x.jd===h?'✓':'+'} Hari ini</button>`:''}${ed?`<button class="ed" aria-label="Edit ${esc(x.t)}" aria-expanded="${o}"><svg viewBox="0 0 16 12" aria-hidden="true"><path d="M1.500 2h13L8 11Z"/></svg></button>`:''}</div>
 ${ed?`<div class="dt"><div><label>Judul<input class="in" data-f="t" maxlength="200" value="${esc(x.t)}"></label>${bisa?`<label>Progres${geser(`data-f="prog" value="${x.prog}"`)}</label>`:''}<div class="d2"><label>Dikerjakan oleh<select class="in" data-f="o">${l.map(i=>`<option value="${esc(i)}"${i===x.o?' selected':''}>${esc(nama(i))}</option>`).join('')}</select></label><label>Tanggal dikerjakan<input class="in" type="date" data-f="jd" value="${esc(x.jd)}"></label></div><label>Deskripsi<textarea class="in" rows="2" data-f="desc" placeholder="Penjelasan task ini">${esc(x.c.desc||'')}</textarea></label>${x.d&&bisa?`<label>Catatan untuk laporan<textarea class="in" rows="2" maxlength="1000" data-f="note">${esc(x.d.notes?.[x.d.date]||'')}</textarea></label>`:''}<button class="del">Hapus task</button></div></div>`:''}</div>`};
function kepalaK(){const g=TG(),k=KP(),d=k.x.filter(x=>x.done).length,H=$('kpx');H.querySelector('h1').textContent=k.t;H.querySelector('.kb span').textContent=S.dk==='task'?'Task hari ini':'Kembali';$('un').textContent=g.id===LEPAS?'KPI ini belum tersambung ke target':'KPI untuk target '+g.t;ingatQ(g);const a=NAIK?.g.id===g.id?NAIK.q:g.q0,b=letak(g);$('g6').innerHTML=gunung(g,a)+papanM(g);/* langkah terakhir ke puncak dimainkan di halaman targetnya */if(a!==b&&b<1){g.q0=b;if(calm)tandaiG($('g6'),g,b);else mendaki($('g6'),g,a,b,900,260)}else if(a!==b&&g.q0===1)tandaiG($('g6'),g,b);
  $('rx').innerHTML=`<div class="hs"><small>Progres</small><b>${k.x.length?`${d} dari ${k.x.length} task selesai`:'Belum ada task'}</b><div class="bar"><i style="width:${pctK(k)*100}%"></i></div></div><div><small>PIC</small><b>${esc(nama(k.o))}</b></div><div><small>Deadline</small><b class="${merahK(k)?'x':''}">${k.c.deadline?`${tgl(k.c.deadline)}, ${ketK(k).toLowerCase()}`:'Belum ada'}</b></div>${koor()?'<button class="tx" data-a="kubah">Ubah KPI</button>':''}${dsk(k.c.desc)}`;$('xb').form.hidden=!bolehA(k)}
/* Baris meluncur ke kelompok barunya */
function isiX(){const w=$('kx'),k=KP(),h=getTodayISO(),y=new Map([...w.querySelectorAll('.t')].map(e=>[e.dataset.x,e.getBoundingClientRect().top])),f=document.activeElement,fx=w.contains(f)&&f.closest('.t')?.dataset.x,fc=fx&&(f.dataset.f?`[data-f=${f.dataset.f}]`:'.'+f.classList[0]),b0=$('rx').querySelector('.bar i')?.style.width;
  const G=[['Hari ini',k.x.filter(x=>!x.done&&x.jd===h)],['Berikutnya',k.x.filter(x=>!x.done&&x.jd!==h).sort(urutX)],['Selesai',k.x.filter(x=>x.done)]].filter(a=>a[1].length);
  w.innerHTML=G.map(([t,a])=>`<section class="kx"><h2>${t}<span>${a.length}</span></h2><div class="grp">${a.map(x=>barisX(x,k)).join('')}</div></section>`).join('')||`<p>Belum ada task.${bolehA(k)?' Tulis langkah pertamanya di atas.':''}</p>`;for(const i of w.querySelectorAll('[type=range]'))atur(i);kepalaK();S.kx=sidikK();
  if(fx)w.querySelector(`[data-x="${CSS.escape(fx)}"] ${fc}`)?.focus({preventScroll:true});
  if(!calm){const b=$('rx').querySelector('.bar i');if(b0&&b0!==b.style.width)b.animate([{width:b0},{width:b.style.width}],{duration:600,easing:EZ});if(y.size)for(const e of w.querySelectorAll('.t')){const a=y.get(e.dataset.x),n=e.getBoundingClientRect().top;if(a===undefined)e.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:400,easing:EZ});else if(Math.abs(a-n)>1)e.animate([{transform:`translateY(${a-n}px)`},{transform:'none'}],{duration:520,easing:EZ})}}}
/* Sidik isi halaman: dipakai supaya data yang datang dari anggota lain hanya menggambar ulang kalau memang berubah */
const sidikK=()=>{const g=TG();return g?JSON.stringify([g.c,g.kini,g.k.map(k=>[k.c,k.x.map(x=>[x.c,x.d?.date,x.d?.progress,x.d?.notes])])]):''};
function segarT(){if(nutup||henti||NAIK||$('fm').open)return;if(S.pg==='target')return isiT();if(!TG()||S.pg==='kpx'&&!KP()){const n=TG()?'tgt':'target';toast(n==='tgt'?'KPI ini sudah dihapus':'Target ini sudah dihapus');return ke(n)}
  const s=sidikK();if(s===S.kx)return;if(S.pg==='kpx'){if(!$('kx').contains(document.activeElement)||document.activeElement.matches('button'))isiX()}else{S.kx=s;const y=$('pt').scrollTop;isiJalan();jejak();$('pt').scrollTop=y;majuJ()}}
/* Task yang sama di KPI dan di task hari ini selalu diubah bersamaan */
const berdua=(x,f)=>{f(x.c);if(x.d&&x.d!==x.c&&canEditItem(x.d))f(x.d)};
/* Masuk ke task hari ini. Salinan lama yang belum selesai digantikan, tidak digandakan */
function hariIniX(w){const d=salinanX().get(w.id),h=getTodayISO();w.scheduledDate=h;w.promoted=true;if(d?.date===h)return d;const id='sch_'+w.id,n=assigneeFields({id:appState.dailyTasks.some(t=>t.id===id)?uid('dy'):id,title:w.title,desc:w.desc||'',date:h,done:false,isRoutine:false,fromWeekly:w.id,scheduledFor:h,kpiId:w.kpiId,kpiTaskId:w.id,...taskProgress(w)?{progress:w.progress}:{},...w.notes?{notes:w.notes}:{},...w.wfCardId?{wfCardId:w.wfCardId}:{},...d&&!d.done?{carriedFrom:d.id}:{}},w.assignee);appState.dailyTasks.push(n);return n}
const lepasX=w=>{const d=salinanX().get(w.id);if(d&&!d.done){if(taskProgress(d))w.progress=d.progress;if(d.notes)w.notes=d.notes;removeDailyTask(d)}w.promoted=false};
function jadwalX(x,v){const h=getTodayISO();if(x.hr){if(v>h){appState.weeklyTasks.push(assigneeFields({id:uid('wk'),title:x.c.title,desc:x.c.desc||'',kpiId:x.c.kpiId,scheduledDate:v,done:false,...taskProgress(x.c)?{progress:x.c.progress}:{},...x.c.wfCardId?{wfCardId:x.c.wfCardId}:{}},x.c.assignee));removeDailyTask(x.c)}else if(v)x.c.date=v}
  else if(v&&v<=h)hariIniX(x.c);else{lepasX(x.c);x.c.scheduledDate=v}ubah()}
function centangX(x,ok,e){const k=KP(),dulu=beresK(k);ingatQ(TG());x.c.progress=0;markDailyDone(x.c,ok);if(!x.hr)delete x.c.doneTs;if(x.d&&x.d!==x.c&&canEditItem(x.d)){x.d.progress=0;markDailyDone(x.d,ok)}ubah();
  e?.querySelector('.q').setAttribute('aria-checked',ok);setTimeout(()=>S.pg==='kpx'&&KP()&&isiX(),calm?0:380);if(ok){const g=TG(),m=beresK(KP())&&!dulu;L?.aksi('senang',m?'hati':'peace',2600,{you:1});if(m)L?.pesta();omong('kata6',ucap(m?'kpimekar':'kpitumbuh',{k:k.t}));if(m&&letak(g)===1&&g.id!==LEPAS)setTimeout(()=>S.pg==='kpx'&&S.kp===k.id&&letak(TG())===1&&dekat('tgt'),calm?0:1500)}}
const xDari=e=>KP()?.x.find(x=>x.id===e.closest('.t')?.dataset.x);
/* Menghapus dari penyimpanan dan mengembalikannya ke tempat semula */
const buang=(l,f)=>{const a=appState[l].map((v,i)=>[v,i]).filter(([v])=>f(v));appState[l]=appState[l].filter(v=>!f(v));return ()=>{for(const[v,i]of a)if(!appState[l].some(x=>x.id===v.id))appState[l].splice(i,0,v)}};
const hapusX=x=>{const u=x.hr?[buang('dailyTasks',t=>t===x.c)]:[buang('weeklyTasks',t=>t===x.c),buang('dailyTasks',d=>d.kpiTaskId===x.id)];ubah();return ()=>{u.forEach(f=>f());ubah()}};
function klikX(b){const r=b.closest('.t'),x=r&&xDari(b);if(!x)return;if(b.classList.contains('q'))return centangX(x,!x.done,r);
  if(b.classList.contains('hi')){const on=x.jd!==getTodayISO();jadwalX(x,on?getTodayISO():'');isiX();if(on){L?.aksi('senang','peace',2200,{you:1});omong('kata6',ucap('kpihari'));toast('Masuk ke task hari ini',()=>tirai($('av'),true),'Lihat')}return}
  if(b.classList.contains('ed')){const i='x'+x.id;buka=buka===i?'':i;for(const e of $('kx').querySelectorAll('.t')){const o='x'+e.dataset.x===buka;e.classList.toggle('open',o);e.querySelector('.ed')?.setAttribute('aria-expanded',o)}return}
  if(b.classList.contains('del')){const u=hapusX(x);buka='';isiX();toast('Task dihapus',()=>{u();if(S.pg==='kpx'&&KP())isiX()})}}
$('kx').addEventListener('input',e=>{if(e.target.dataset.f==='prog')atur(e.target)});
$('kx').addEventListener('change',e=>{const f=e.target.dataset.f,x=xDari(e.target),v=e.target.value;if(!x||!f)return;
  if(f==='prog'){const n=Math.round(+v);if(n>=100!==x.done)return centangX(x,n>=100,e.target.closest('.t'));berdua(x,t=>t.progress=n<100?n:0)}
  if(f==='t')berdua(x,t=>t.title=v.trim()||t.title);if(f==='desc')berdua(x,t=>t.desc=v.trim());if(f==='note')setTaskNote(x.d,v);if(f==='o')berdua(x,t=>assigneeFields(t,v));
  if(f==='jd')jadwalX(x,v);else ubah();if(f==='o'||f==='jd')return isiX();S.kx=sidikK();const n=xDari(e.target);e.target.closest('.t').querySelector('.q>span:last-child').innerHTML=`${esc(n.t)}<small>${esc(ketX(n))}</small>`});
/* ---------- formulir ---------- */
const WRN=[['#7a55f0','Ungu'],['#ee6c1f','Oranye'],['#1f9e78','Hijau'],['#2f7fd6','Biru'],['#d6457c','Merah muda'],['#c79a10','Kuning'],['#0f9bb0','Toska'],['#8a5a3c','Cokelat']];
/* Tiap isian: [nama, label, jenis, nilai, tambahan]. cek mengembalikan kalimat kesalahan, boleh menunggu */
function formulir(judul,isian,simpanF,hapus,cek){const F=$('fm').firstElementChild,warna=v=>WRN.some(a=>a[0]===v)||!v?WRN:[[v,'Warna sekarang'],...WRN];F.innerHTML=`<h2 id="fj">${esc(judul)}</h2>${isian.map(([n,l,j,v,o])=>j==='html'?v:j==='warna'?`<fieldset><legend>${l}</legend>${warna(v).map(([c,t])=>`<label><input type="radio" name="${n}" value="${esc(c)}" aria-label="${t}"${c===v?' checked':''}><i style="background:${esc(c)}"></i></label>`).join('')}</fieldset>`:`<label>${l}${j==='panjang'?`<textarea class="in" name="${n}" rows="3" maxlength="2000">${esc(v)}</textarea>`:j==='pilih'?`<select class="in" name="${n}">${o.map(([a,t])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(t)}</option>`).join('')}</select>`:`<input class="in" name="${n}" type="${j==='uang'?'number':j}" value="${esc(v)}" ${j==='number'?'min="0" step="1" inputmode="numeric"':j==='uang'?'min="0" step="any" inputmode="decimal"':''} ${o||''} maxlength="${j==='url'?500:200}" autocomplete="off">`}</label>`).join('')}<p class="fe" role="alert"></p><div class="nb"><button class="go">Simpan</button><button type="button" class="tx" data-tutup>Batal</button>${hapus?'<button type="button" class="del">Hapus</button>':''}</div>`;
  F.onsubmit=async e=>{e.preventDefault();for(const i of F.querySelectorAll('[required]'))if(!i.value.trim())return i.focus();const d=Object.fromEntries(new FormData(F)),e1=await cek?.(d);if(e1)return F.querySelector('.fe').textContent=e1;tutupD($('fm'),()=>simpanF(d))};const h=F.querySelector('.del');if(h)h.onclick=()=>tutupD($('fm'),hapus);$('fm').showModal()}
const pilM=()=>[['','Semua market'],...getMarkets().map(m=>[m.id,m.name])],pilK=()=>KPI_CATEGORIES.map(c=>[c.id,c.label]),pilO=x=>{const l=assignableUsers().map(u=>[u.id,`${u.name}${u.id===aku()?' (kamu)':''}, ${roleShortLabel(u.role)}`]);if(x&&!l.some(a=>a[0]===x))l.unshift([x,nama(x)]);return l};
/* selesai(pesan, urungkan) menggambar ulang halaman yang sedang dibuka */
function usaiF(p,u){ubah();const g=()=>{if(S.pg==='target')isiT();else if(S.pg==='tgt'&&TG()){isiJalan();jejak();S.kx=sidikK()}else if(S.pg==='kpx'&&KP())isiX();else if(S.pg==='dash')isiD()};g();if(p)toast(p,u&&(()=>{u();ubah();g()}))}
function formT(g){const t=g?.c;formulir(g?'Ubah target':'Target baru',[['t','Apa yang ingin dicapai?','text',t?.title||'','required placeholder="Contoh: Pemasukan Etsy $800"'],['j','Kategori','pilih',t?.category||'marketing',pilK()],['m','Market','pilih',t?.marketId||'',pilM()],['uang','Jumlah pemasukan dalam $ (boleh kosong)','uang',t?.kind==='income'&&t.amount||''],['b','Periode','month',t?.month||getTodayISO().slice(0,7),'required'],['desc','Deskripsi (boleh kosong)','panjang',t?.desc||'']],d=>{const a=Math.max(0,+d.uang||0),n={title:d.t.trim(),desc:d.desc.trim(),category:d.j,marketId:d.m,kind:a?'income':'task',month:d.b,amount:a};
   if(t)Object.assign(t,n);else{n.id=uid('tg');appState.targets.push(n)}usaiF(S.pg==='dash'?t?'Target disimpan':'Target ditambahkan':'');if(!t&&S.pg==='target'){const e=$('kl').querySelector(`[data-tt="${CSS.escape(n.id)}"]`);e?.scrollIntoView({block:'nearest',inline:'nearest'});e?.focus({preventScroll:true})}},
  t&&(()=>{const l=(appState.kpis||[]).filter(k=>k.targetId===t.id).map(k=>k.id),u=buang('targets',x=>x===t);appState.kpis.forEach(k=>{if(l.includes(k.id))k.targetId=''});if(S.pg==='tgt')ke('target');usaiF('Target dihapus. KPI-nya tetap ada',()=>{u();appState.kpis.forEach(k=>{if(l.includes(k.id))k.targetId=t.id})})}))}
function formK(k,tg){const c=k?.c,g=targetById(c?c.targetId:tg);formulir(k?'Ubah KPI':'KPI baru',[['t','Apa usahanya?','text',c?.title||'','required placeholder="Contoh: 8 listing baru di Etsy"'],['g','Untuk target','pilih',g?.id||'',[['','Belum disambungkan'],...(appState.targets||[]).map(t=>[t.id,t.title])]],['o','PIC','pilih',c?.pic||aku(),pilO(c?.pic)],['due','Deadline','date',c?c.deadline||'':addDaysISO(getTodayISO(),7)],['j','Kategori','pilih',c?.category||g?.category||'produksi',pilK()],['m','Market','pilih',(c||g)?.marketId||'',pilM()],['desc','Deskripsi (boleh kosong)','panjang',c?.desc||'']],d=>{const n={v:2,title:d.t.trim(),desc:d.desc.trim(),targetId:d.g,category:d.j,marketId:d.m,pic:d.o,deadline:d.due};
   if(c)Object.assign(c,n);else{n.id=uid('kpi');appState.kpis.push(n)}if(S.pg==='kpx'||S.pg==='tgt')S.tg=targetById(c?d.g:S.tg)?c?d.g:S.tg:LEPAS;usaiF(S.pg==='dash'?c?'KPI disimpan':'KPI ditambahkan':'');
   if(!c&&S.pg==='tgt'){const e=$('jl').querySelector(`[data-kk="${CSS.escape(n.id)}"]`);e?.scrollIntoView({block:'center'});e?.focus({preventScroll:true});if(!calm)e?.animate([{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'none'}],{duration:500,easing:'cubic-bezier(.3,1.5,.5,1)'})}},
  c&&(()=>{const T=[...appState.weeklyTasks,...appState.dailyTasks].filter(t=>t.kpiId===c.id).map(t=>t.id),pasang=v=>{for(const t of[...appState.weeklyTasks,...appState.dailyTasks])if(T.includes(t.id))t.kpiId=v},u=buang('kpis',x=>x===c);pasang('');if(S.pg==='kpx')ke(TG()?'tgt':'target');usaiF('KPI dihapus. Task-nya tetap ada',()=>{u();pasang(c.id)})}));
  const F=$('fm').firstElementChild;F.elements.g.onchange=e=>{const t=targetById(e.target.value);if(t){F.elements.j.value=t.category||'produksi';F.elements.m.value=t.marketId||''}}}
const AKSI={tbaru:()=>formT(),tubah:()=>formT(TG()),kbaru:()=>formK(null,S.tg),kubah:()=>formK(KP()),naik:b=>S.pg==='tgt'?S.dt==='dash'?bukaDash():jelajah('target'):S.dk==='dash'?bukaDash():S.dk==='task'?tirai(b,true):dekat('tgt'),raya:()=>rayakan(),
  bukak:b=>{const t=cariT(b.closest('.t').dataset.id)?.t,k=t&&kpiById(t.kpiId);if(!k)return;S.tg=targetById(k.targetId)?k.targetId:LEPAS;S.kp=k.id;S.dk='task';S.dt='';punggung('kpx',k.title)}};
const sapaK=(l=targetL().flatMap(g=>g.k),n='kpi')=>{const k=l.filter(k=>!beresK(k)).sort((a,b)=>a.due-b.due)[0];return !k||k.due>3||k.due===0?ucap(n):ucap(k.due<0?'kpilewat':'kpimepet',{k:k.t,d:k.due})};
/* ---------- perpindahan halaman target dan KPI ---------- */
/* KPI: punggung gunung muncul berlapis dari bawah, lalu turun lagi dan pemandangannya terbuka */
const RABUNG=['0 26%,14% 10%,24% 17%,42% 2%,56% 15%,70% 6%,84% 19%,100% 8%','0 12%,12% 21%,30% 5%,44% 18%,58% 8%,74% 22%,88% 7%,100% 18%','0 20%,18% 7%,32% 20%,50% 9%,66% 21%,80% 9%,100% 22%','0 14%,16% 22%,34% 10%,52% 22%,68% 12%,86% 22%,100% 13%'];
[...$('tumbuh').querySelectorAll('i')].forEach((e,i)=>{e.style.cssText=`--c:${[46,30,15,0][i]}%;clip-path:polygon(${RABUNG[i]},100% 100%,0 100%)`});
function punggung(p='target',n='KPI'){const t=$('tumbuh'),k=[...t.querySelectorAll('i')],h=t.querySelector('p');h.textContent=n;h.style.fontSize=n.length>12?'clamp(30px,6vw,84px)':'';
  return tutup(p,t,async()=>{h.animate([{opacity:0,transform:'translateY(.6em)'},{opacity:1,transform:'none'}],{duration:520,delay:430,easing:EZ,fill:'both'});
    await Promise.all(k.map((e,i)=>e.animate([{transform:'translateY(101%)'},{transform:'none'}],{duration:760,delay:i*95,easing:'cubic-bezier(.3,.9,.3,1)',fill:'both'}).finished));ganti(p);await tidur(300);
    h.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-.5em)'}],{duration:260,easing:'ease-in',fill:'forwards'});
    if(p==='target')tumbuhG();else naik($(p).querySelector('.l'),260);
    await Promise.all(k.map((e,i)=>e.animate([{transform:'none'},{transform:'translateY(101%)'}],{duration:780,delay:80+(3-i)*100,easing:'cubic-bezier(.6,0,.3,1)',fill:'both'}).finished))})}
/* Kartu naik satu per satu; kartu yang gunungnya sedang pulang cukup memudar masuk di tempatnya */
const tumbuhG=(kecuali,d=240)=>[...$('kl').querySelectorAll('.tk')].forEach((e,i)=>e.animate([{opacity:0,transform:e===kecuali?'none':'translateY(54px) scale(.96)'},{opacity:1,transform:'none'}],{duration:680,delay:d+i*70,easing:EZ,fill:'backwards'}));
/* Semua target <-> satu target: tanpa penutup layar. Gunung yang dipilih berjalan ke tempat barunya, papan dan Luxia ikut bergeser */
const kotakG=e=>{const r=e.getBoundingClientRect(),k=Math.min(r.width/320,r.height/280);return {x:r.x+(r.width-320*k)/2,y:r.bottom-280*k,k}};
/* Halaman lama dibekukan pada ukurannya, memudar di atas halaman baru, lalu dilepas */
function alih(p,keluar,ms=300){const a=S.pg,A=$(a),B=$(p),c=getComputedStyle(document.documentElement),V=['H','lx','kaki','ky'];for(const v of V)A.style.setProperty('--'+v,c.getPropertyValue('--'+v));S.lalu=a;ke(p,'geser');A.hidden=false;A.classList.add('out');A.inert=true;
  const s=[...keluar(A),A.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease',fill:'both'})];return Promise.all(s.map(x=>x.finished)).catch(()=>{}).then(()=>{A.hidden=S.pg!==a;A.classList.remove('out');A.inert=false;s.forEach(x=>x.cancel());for(const v of V)A.style.removeProperty('--'+v);delete S.lalu;return B})}
async function bersama(f){nutup=true;const M=C.querySelector('main');M.inert=true;menu(false);lon(false);try{await f()}finally{M.inert=false;nutup=false;const h=$(S.pg).querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true})}}
const susul=(l,d=180,y=34)=>l.filter(Boolean).forEach((e,i)=>e.animate([{opacity:0,transform:`translateY(${y}px)`},{opacity:1,transform:'none'}],{duration:620,delay:d+i*60,easing:EZ,fill:'backwards'}));
const TANAH='translateY(106%)',bangkit=(e,d,ms=820)=>e.animate([{transform:TANAH+' scale(1,1)',easing:'cubic-bezier(.2,.8,.3,1)'},{transform:'translateY(0) scale(.95,1.09)',offset:.58,easing:'ease-in-out'},{transform:'scale(1.03,.96)',offset:.8,easing:'ease-in-out'},{transform:'none'}],{duration:ms,delay:d,fill:'backwards'}),
 munculP=(e,d)=>e.animate([{opacity:0,scale:.4},{opacity:1,scale:1}],{duration:420,delay:d,easing:'cubic-bezier(.3,1.6,.5,1)',fill:'backwards'});
function jelajah(p,b){if(nutup)return;if(calm)return ke(p);if(p==='tgt')return selam(b);return bersama(async()=>{const A=$('tgt'),e0=$('g5').querySelector('.gg');
    // pulang: gunung masuk ke tanah, lalu muncul dari dasar kartunya
    $('g5').querySelector('.pl').animate([{opacity:1,scale:1},{opacity:0,scale:.5}],{duration:180,fill:'forwards'});$('jl').animate([{transform:'none'},{transform:'translateY(60px)'}],{duration:420,easing:'ease-in',fill:'forwards'});
    const s=e0.animate([{transform:'none',easing:'ease-out'},{transform:'scale(.97,1.05)',offset:.25,easing:'cubic-bezier(.6,0,.9,.5)'},{transform:TANAH}],{duration:460,fill:'forwards'});await tidur(330);
    const usai=alih(p,()=>[],170),k=$('kl').querySelector(`[data-tt="${CSS.escape(S.tg)}"]`);k.scrollIntoView({block:'nearest',inline:'nearest'});bangkit(k.querySelector('.gg'),240);munculP(k.querySelector('.pl'),760);if(k.querySelector('.mdl'))munculP(k.querySelector('.mdl'),900);
    tumbuhG(k,160);susul([$('target').querySelector('h1'),$('target').querySelector('.kt')],230,-20);await usai;s.cancel();await tidur(420)})}
/* Gunung di kartu membesar memenuhi layar, tenggelam ke bawah tanah, lalu muncul lagi di tempatnya di samping jalan */
function selam(b){const t=$('angkasa'),e0=b.querySelector('.gg'),r0=kotakG(e0),a=bingkaiC(b.querySelector('.gp')),W=innerWidth,V=innerHeight,k=Math.min(V*1.2/280,W*2.3/320),x=(W-320*k)/2,y=Math.max(V*.06,V-280*k+4),C=e0.cloneNode(true);t.querySelector('.gg')?.remove();
  C.style.cssText=`left:${x}px;top:${y}px;width:${320*k}px;height:${280*k}px`;t.append(C);e0.style.visibility='hidden';
  return tutup('tgt',t,async()=>{t.firstElementChild.animate([{clipPath:a},{clipPath:'inset(0 round 0px)'}],{duration:640,easing:LY,fill:'both'});
    await C.animate([{transform:`translate(${r0.x-x}px,${r0.y-y}px) scale(${r0.k/k})`},{transform:'none'}],{duration:700,easing:'cubic-bezier(.55,0,.15,1)',fill:'both'}).finished;
    ganti('tgt');e0.style.visibility='';const g=$('g5').querySelector('.gg'),pl=$('g5').querySelector('.pl');g.style.visibility=pl.style.visibility='hidden';await tidur(60);
    C.style.transformOrigin='50% 100%';C.animate([{transform:'none',easing:'ease-out'},{transform:'scale(.98,1.04)',offset:.26,easing:'cubic-bezier(.65,0,.9,.55)'},{transform:`translateY(${V*1.06}px)`}],{duration:760,fill:'both'});await tidur(520);
    g.style.visibility=pl.style.visibility='';jejak(true);keGiliran(true);bangkit(g,230);munculP(pl,900);susul([...$('tgt').querySelector('.l').children],120);
    await t.animate([{opacity:1},{opacity:0}],{duration:420,delay:40,easing:'ease',fill:'both'}).finished})}
/* Satu target <-> satu KPI: gunungnya diam, pandangan mendekat ke posnya dan nama KPI terbang ke judul */
const sebaris=e=>{const g=document.createRange();g.selectNodeContents(e);return new Set([...g.getClientRects()].map(r=>Math.round(r.top))).size===1};
function dekat(p){if(nutup)return;if(calm)return ke(p);return bersama(async()=>{const maju=p==='kpx',kartu=()=>$('jl').querySelector(`[data-kk="${CSS.escape(S.kp)}"]`),pusat=()=>{const n=kartu().querySelector('.nd'),e=kartu();return `${e.offsetLeft+n.offsetLeft+n.offsetWidth/2}px ${e.offsetTop+n.offsetTop+n.offsetHeight/2}px`},H=$('kpx').querySelector('h1'),J=()=>$('jl');
    const a0=maju?kartu().querySelector('.kr2>b'):H,satu=sebaris(a0);NM.textContent=KP().t;const dari=namaDi(a0);if(maju)JG={g:S.tg,t:$('pt').scrollTop};if(maju)J().style.transformOrigin=pusat();
    const usai=alih(p,A=>{a0.style.visibility='hidden';return maju?[J().animate([{transform:'none'},{transform:'scale(1.5)'}],{duration:340,easing:'cubic-bezier(.4,0,.8,.6)',fill:'both'})]:[$('kx').animate([{transform:'none'},{transform:'translateY(40px)'}],{duration:300,easing:'ease-in',fill:'both'})]},150);
    if(!maju){jejak();if(JG&&JG.g===S.tg)$('pt').scrollTop=JG.t;else keGiliran();const e=kartu();if(e.offsetTop<$('pt').scrollTop||e.offsetTop+e.offsetHeight>$('pt').scrollTop+$('pt').clientHeight)$('pt').scrollTop=e.offsetTop-$('pt').clientHeight*.4;J().style.transformOrigin=pusat();J().animate([{transform:'scale(1.5)',opacity:0},{transform:'none',opacity:1}],{duration:620,delay:150,easing:EZ,fill:'backwards'})}
    const a1=maju?H:kartu().querySelector('.kr2>b'),L=$(p).querySelector('.l'),terbangkan=satu&&sebaris(a1);
    susul([...L.children].filter(e=>e!==a1&&!e.contains(a1)),maju?300:190,maju?44:-18);
    if(terbangkan){a1.style.visibility='hidden';NM.style.visibility='visible';await terbang(dari,namaDi(a1),{duration:640,easing:'cubic-bezier(.5,0,.15,1)'})}else if(maju)susul([a1],120);
    a1.style.visibility='';NM.style.visibility='';NM.getAnimations().forEach(a=>a.cancel());await usai;a0.style.visibility=''})}


function isiD(){}function bukaDash(){}
/* ---------- ketukan ---------- */
function puji(e,ok){omong('kata',ucap(ok?'centang':'batal'));if(ok){L?.aksi('senang',pick(['peace','hati']),2400);L?.lihat(e,1000)}}
const PEMBERI={boleh:t=>canEditItem(t)};
function selesai(t,ok,e){if(!PEMBERI.boleh(t))return;t.progress=0;markDailyDone(t,ok);ubah();isiBaris(t);const o=milik(t);setTimeout(()=>S.pg==='task'&&daftar(),calm?0:420);
  if(o!==aku()){if(ok){omong('kata',ucap('timbantu',{o:nama(o)}));L?.aksi('senang','peace',2200)}return}
  if(ok&&!sisa()){L?.lihat(e,500);setTimeout(()=>{if(S.pg==='task'&&S.T.length&&!sisa())ke('usai')},calm?0:1050)}else puji(e,ok)}
const taskBaru=(title,o)=>appState.dailyTasks.push(assigneeFields({id:uid('dy'),title,desc:'',date:getTodayISO(),kpiId:'',done:false,isRoutine:false},o));
/* Menghapus: task biasa hilang, langkah KPI kembali ke KPI-nya tanpa jadwal. Keduanya bisa diurungkan */
function hapus(t){const wk=t.kpiTaskId&&appState.weeklyTasks.find(x=>x.id===t.kpiTaskId),f=wk&&{s:wk.scheduledDate,p:wk.promoted},d=t.done,i=appState.dailyTasks.indexOf(t);
  if(wk&&canEditItem(wk)){wk.scheduledDate='';wk.promoted=false}removeDailyTask(t);buka='';daftar();
  toast(wk?'Dikeluarkan dari hari ini':'Task dihapus',()=>{if(wk&&f){wk.scheduledDate=f.s;wk.promoted=f.p}const a=appState.dailyTasks.find(x=>x.id===t.id);if(a){delete a.removed;a.done=d}else appState.dailyTasks.splice(i,0,t);ubah();if(S.pg==='task')daftar()})}
function pindahT(t,o){const dulu=t.assignee;if(dulu===o)return;const wk=t.kpiTaskId&&appState.weeklyTasks.find(x=>x.id===t.kpiTaskId),geserO=x=>{assigneeFields(t,x);if(wk&&canEditItem(wk))assigneeFields(wk,x);ubah();buka='';if(S.pg==='task')daftar()};geserO(o);toast(`Dipindah ke ${nama(o)}`,()=>geserO(dulu))}
function mulaiKerja(b){const baru=baruP(),tunda=kemarin().filter(t=>!S.pilih.includes('k'+t.id)),besok=addDaysISO(getTodayISO(),1);
  for(const t of tunda)t.date=besok;
  for(const p of S.pilih)if(p[0]==='p'){const x=appState.weeklyTasks.find(x=>x.id===p.slice(1));if(x)hariIniX(x)}
  for(const t of S.buat)taskBaru(t,aku());S.pilih=[];S.buat=[];ubah();
  if(tunda.length)toast(`${tunda.length} task ditunda ke besok`,()=>{for(const t of tunda)t.date=getTodayISO();ubah();if(S.pg==='task')daftar()});return tirai(b,!baru)}
C.querySelector('main').onclick=e=>{if(nutup)return;
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('lap' in d)return laporan();
  if(d.ke)return pergi(d.ke,b);
  if(d.pj)return d.pj==='baru'?projectBaru():d.pj==='atur'?lama('workflow',WF.openCfg):(finishSemua=true,semua());
  if(b.id==='balik')return lipat();
  if(d.a)return AKSI[d.a](b);
  if(d.tt){S.tg=d.tt;S.dt='';return jelajah('tgt',b)}
  if(d.kk){S.kp=d.kk;S.dk='tgt';return dekat('kpx')}
  if(S.pg==='kpx')return klikX(b);
  if(S.pg==='proyek')return klikP(b);
  if(d.o&&S.pg==='semua')return bukaKartu(d.o,b);
  if(d.o&&S.pg==='task')return innerWidth<900?cerita(d.o):bukaKartu(d.o,b);
  if(d.o)return intip(b);
  if(d.p){const i=S.pilih.indexOf(d.p);i<0?S.pilih.push(d.p):S.pilih.splice(i,1);b.setAttribute('aria-checked',i<0);hitung();if(i<0){L?.aksi('senang','duduk',1500);L?.lihat(b,1200)}return}
  if(d.b){S.buat.splice(+d.b,1);return rencana()}
  if(b.id==='mulai')return mulaiKerja(b);
  if(d.fl)return saring(d.fl);
  const r=b.closest('.t'),t=r&&cariT(r.dataset.id)?.t;if(!t)return;
  if(b.classList.contains('q'))return selesai(t,!t.done,b);
  if(b.classList.contains('ed')){buka=buka===t.id?'':t.id;for(const x of $('task').querySelectorAll('.t')){const o=x.dataset.id===buka;x.classList.toggle('open',o);x.querySelector('.ed').setAttribute('aria-expanded',o)}return}
  if(b.classList.contains('del'))return hapus(t)};
const pergi=(p,b)=>p===S.pg?menu(false):p==='semua'?kolom():p==='target'?punggung():p==='task'&&['rencana','semua','proyek','target','tgt','kpx','dash'].includes(S.pg)?tirai(b,true):ke(p);
$('task').addEventListener('input',e=>{if(e.target.dataset.f==='prog')atur(e.target)});
$('task').addEventListener('change',e=>{const r=e.target.closest('.t'),f=e.target.dataset.f,t=r&&cariT(r.dataset.id)?.t;if(!t||!canEditItem(t))return;const v=e.target.value;
  if(f==='o')return v&&pindahT(t,v);
  if(f==='prog'){const n=Math.round(+v);if(n>=100!==!!t.done)selesai(t,n>=100,r);t.progress=n<100?n:0}
  if(f==='title'){t.title=v.trim()||'Task tanpa judul';e.target.value=t.title}
  if(f==='desc')t.desc=v.trim();
  if(f==='note')setTaskNote(t,v);
  if(f==='kt')t.kpiId=v;
  ubah();isiBaris(t)});
$('cari').oninput=semua;$('kf').onchange=e=>{S.ft=e.target.value;isiT()};
C.querySelector('main').onsubmit=e=>{e.preventDefault();if(e.target.id==='kmf')return kirimKom();
  if(e.target.id==='fu'){const c=kartuC(S.p),t=$('up').value.trim(),dulu=mendesak();if(!t||!bolehP(c))return;$('up').value='';WF.touch(c,t);segarP();return kabar('update',dulu)}
  const f=e.target.querySelector('input'),t=f.value.trim();if(!t)return;f.value='';
  if(f.dataset.beri){taskBaru(t,f.dataset.beri);ubah();daftar();omong('kata',ucap('timberi',{o:nama(f.dataset.beri)}));L?.aksi('senang','duduk',1500);return f.focus({preventScroll:true})}
  if(f.id==='xb'){const k=KP(),o=assignableUsers().some(u=>u.id===k.o)?k.o:aku();appState.weeklyTasks.push(assigneeFields({id:uid('wk'),title:t,desc:'',kpiId:k.id,scheduledDate:'',done:false},o));ubah();isiX();L?.aksi('senang','duduk',1500);return f.focus({preventScroll:true})}
  if(f.id==='baru'){S.buat.push(t);rencana()}else{taskBaru(t,aku());ubah();daftar();omong('kata',ucap('catat'))}L?.aksi('senang','duduk',1500);L?.lihat(f,1000);f.focus({preventScroll:true})};

/* ---------- laporan: teksnya dibuat buildTaskReport, sama persis dengan aplikasi sebelumnya ---------- */
let salam='',tmC;
const lihatLap=awal=>{$('pv').textContent=buildTaskReport();const i=$('sl').firstChild;for(const b of $('sl').querySelectorAll('button')){const on=b.dataset.s===salam;b.setAttribute('aria-pressed',on);if(on){i.style.transition=awal?'none':'';i.style.width=b.offsetWidth+'px';i.style.transform=`translateX(${b.offsetLeft}px)`}}
  if(!awal&&!calm)$('pv').animate([{opacity:.15,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420,easing:EZ})};
const SALIN='Salin untuk Discord',TSL='Sudah kusalin';
function laporan(){selectedDate=getTodayISO();reportGreeting=defaultGreeting();salam=currentGreeting();const n=getNotesForDate(selectedDate);$('lc').value=n.catatan||'';$('lh').value=n.challenge||'';$('salin').textContent=SALIN;
  $('sl').innerHTML='<i></i>'+allowedGreetings().map(x=>`<button type="button" data-s="${x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('');
  const J=[['task','Task'],...canAccessMarket()?[['market','Market'],['order','Order']]:[],...isKoordinator()?[['timeline','Timeline']]:[]];$('lj').hidden=J.length<2;$('lj').innerHTML=J.map(([k,t])=>`<button type="button" data-lt="${k}" aria-pressed="${k==='task'}">${t}</button>`).join('');
  $('lp').showModal();$('lp').scrollTop=0;lihatLap(true)}
$('lj').onclick=e=>{const k=e.target.closest('button')?.dataset.lt;if(!k||k==='task')return;simpanC();$('lp').close();lama('daily',()=>openDiscordModal(k))};
$('sl').onclick=e=>{const b=e.target.closest('button');if(b&&salam!==b.dataset.s){reportGreeting=salam=b.dataset.s;$('salin').textContent=SALIN;lihatLap()}};
const simpanC=()=>{if(!tmC)return;clearTimeout(tmC);tmC=0;syncToCloudIfConfigured()};
for(const i of['lc','lh'])$(i).oninput=()=>{appState.notesByDate[notesKey(getTodayISO())]={catatan:$('lc').value,challenge:$('lh').value};$('pv').textContent=buildTaskReport();$('salin').textContent=SALIN;clearTimeout(tmC);tmC=setTimeout(simpanC,500)};
$('lp').addEventListener('close',simpanC);
/* Di HP, tempat salin otomatis bisa ditolak atau tidak menjawab. Urutannya: clipboard, cara lama, lembar bagikan, lalu salin sendiri */
const batas=(p,n)=>Promise.race([p,new Promise((_,x)=>setTimeout(x,n,Error('lama')))]);
async function salinLap(t){try{await batas(navigator.clipboard.writeText(t),900);return true}catch{}
  const a=document.createElement('textarea');a.value=t;a.readOnly=true;a.style.cssText='position:fixed;top:0;opacity:0;font-size:16px';$('lp').append(a);a.focus({preventScroll:true});a.select();a.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();$('salin').focus({preventScroll:true});if(ok)return true;
  if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{await navigator.share({text:t});return true}catch{}return false}
let manual=false,nyalin=false;
function tersalin(){manual=false;$('salin').textContent='Sudah tersalin';if(!calm)$('salin').animate([{scale:1},{scale:.95},{scale:1.03},{scale:1}],{duration:420,easing:'ease-out'});L?.aksi('senang','hati',2600,{you:1});
  // Laporan pagi hanya berisi rencana, jadi penutup hari muncul mulai siang
  if(S.pg==='task'&&sisa()&&salam!=='pagi')setTimeout(()=>{if($('lp').open&&S.pg==='task')hore()},calm?0:700)}
$('salin').onclick=async()=>{if(nyalin||diHore)return;if(manual&&$('salin').textContent===TSL)return tersalin();nyalin=true;const ok=await salinLap(buildTaskReport());nyalin=false;if(!$('lp').open)return;if(ok)return tersalin();
  manual=true;getSelection().selectAllChildren($('pv'));$('salin').textContent=TSL;toast('Teksnya sudah dipilih. Salin, lalu tekan Sudah kusalin')};
document.addEventListener('copy',()=>{if(manual&&$('lp').open)tersalin()});
/* Laporan disalin tapi task belum habis: Luxia menyelinap ke belakang kartu laporan, lalu muncul dari bawahnya. Halaman task tetap di belakang */
let diHore=false;
async function hore(){const D=$('lp'),X=$('lx'),H=document.documentElement;if(diHore)return;diHore=true;D.scrollTop=0;H.classList.add('hore');clearTimeout(td);$('kata').classList.add('diam');
  const r=D.getBoundingClientRect(),a=$('hit').getBoundingClientRect(),lb=r.width>=720,px=lb?.76:.5,dx=r.x+r.width*px-(a.x+a.width/2),u=$('lux').getBoundingClientRect(),ks=Math.min(.8,(r.height-30)/u.height),ay=a.y+a.height/2,dy=r.bottom-16-ks*(u.bottom-ay)-ay;X.style.transformOrigin=`${a.x+a.width/2}px ${ay}px`;D.style.height=Math.max(r.height,Math.min(innerHeight-24,lb?430:560))+'px';D.style.overflow='hidden';
  if(!calm){L?.aksi('senang','peace',1400,{you:1});await X.animate([{transform:'none'},{transform:'translateY(-16px)',offset:.22,easing:'cubic-bezier(.6,0,.3,1)'},{transform:`translate(${dx}px,${dy}px) scale(${ks})`}],{duration:1000,easing:'ease-out',fill:'forwards'}).finished}
  if(!D.open)return;const[h,p,g]=$('yt').children,sg=salam==='siang';h.textContent=p.textContent='';g.style.opacity=0;
  // Warna tombol salin menyebar memenuhi kartu, sama seperti warna kartu login
  const k=$('salin').getBoundingClientRect(),q=D.getBoundingClientRect();$('yl').hidden=false;
  if(!calm)await $('yl').animate([{clipPath:`inset(${k.y-q.y}px ${q.right-k.right}px ${q.bottom-k.bottom}px ${k.x-q.x}px round 26px)`},{clipPath:'inset(0 round 28px)'}],{duration:640,easing:'cubic-bezier(.5,0,.15,1)'}).finished;
  if(!D.open)return;D.classList.add('hore');g.style.opacity='';const jh=ucap(sg?'istj':'belumj'),jp=ucap(sg?'ist':'belum');h.textContent=jh;p.textContent=jp;
  const W=D.clientWidth,V=D.clientHeight,t=$('yt').getBoundingClientRect().bottom-D.getBoundingClientRect().top+8,tp=lb?V*.94:V-t,atas=Math.min(tp/.74,W*(lb?.8:1.65));
  $('yx').append($('lux'));L?.taruh(W*px,V-atas*.74+atas,atas,false,false,true);L?.dasar('senang','kucing',true);L?.aksi('senang','kucing',3200,{you:1,then:['senang','peace',4000,{you:1}]});
  if(!calm){$('yx').animate([{transform:'translateY(105%)'},{transform:'translateY(105%)',offset:.12},{transform:'translateY(-5%)',offset:.55,easing:'ease-in-out'},{transform:'translateY(1.5%)',offset:.78,easing:'ease-in-out'},{transform:'none'}],{duration:950,easing:'cubic-bezier(.2,.9,.3,1)',fill:'backwards'});D.animate([{scale:1},{scale:1.025},{scale:1}],{duration:420,delay:330,easing:'ease-out'});const d=kata(h,jh,420);kata(p,jp,d+200);g.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,delay:1300,easing:EZ,fill:'backwards'})}
  g.focus({preventScroll:true})}
/* Kartu ditutup dari mana pun: Luxia pulang ke tempat duduknya */
$('lp').addEventListener('close',()=>{if(!diHore)return;diHore=false;const X=$('lx'),D=$('lp');X.prepend($('lux'));X.getAnimations().forEach(a=>a.cancel());X.style.transformOrigin='';D.classList.remove('hore');D.style.height=D.style.overflow='';$('yl').hidden=true;document.documentElement.classList.remove('hore');L?.dasar('biasa','duduk');ukur(S.pg);L?.aksi('senang','peace',2400,{you:1});if(!calm)X.animate([{transform:`translateX(${$('hit').offsetWidth*1.6+60}px)`},{transform:'none'}],{duration:900,easing:EZ})});
/* Intip project dari sambutan urgent: hanya untuk mengecek */
function intip(b){const o=URG().find(o=>o.id===b.dataset.o),D=$('ck');if(!o)return;D.innerHTML=`<div class="ckc"><div class="ckh"><span class="th">${gbr(o)}</span><div><h2 id="ckj">${esc(o.n)}</h2><b class="${o.due<0?'x':''}">${kapan(o)}</b></div></div><div><div class="bar" role="img" aria-label="Progres ${o.prog}%"><i style="width:${o.prog}%"></i></div></div><p><small>Update terakhir, ${o.diam>1?o.diam+' hari lalu':hariT(wfInfo.lastAct(o.c)).toLowerCase()}</small>${esc(o.up)}</p><dl><div><dt>Deadline</dt><dd>${o.c.due?tgl(o.c.due):'Belum diisi'}</dd></div><div><dt>Progres</dt><dd>${o.prog}%</dd></div><div><dt>Service</dt><dd>${esc(o.s)}</dd></div><div><dt>Dikerjakan oleh</dt><dd>${esc(o.o)}</dd></div>${o.baru&&o.kurang.length?`<div><dt>Belum lengkap</dt><dd>${esc(o.kurang.join(', '))}</dd></div>`:''}${o.rv?`<div><dt>Revisi</dt><dd>${o.rv} belum selesai</dd></div>`:''}</dl><button class="tx" data-tutup>Tutup</button></div>`;D.showModal();
  if(!calm){const a=b.getBoundingClientRect(),c=D.getBoundingClientRect();D.animate([{transform:`translate(${a.x+a.width/2-c.x-c.width/2}px,${a.y+a.height/2-c.y-c.height/2}px) scale(${a.width/c.width},${a.height/c.height})`,opacity:.3},{transform:'none',opacity:1}],{duration:460,easing:EZ})}}
function tutupD(d,f){if(calm){d.close();return f?.()}d.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(24px) scale(.97)'}],{duration:190,easing:'ease-in',fill:'forwards'}).finished.then(a=>{d.close();a.cancel();f?.()})}
for(const d of C.querySelectorAll('dialog')){d.onclick=e=>{if(e.target===d||e.target.closest('[data-tutup]'))tutupD(d)};d.oncancel=e=>{e.preventDefault();tutupD(d)}}
/* ---------- story project urgent di HP: ketuk kanan/kiri, geser, atau tunggu untuk pindah; tahan untuk berhenti; geser ke bawah untuk menutup ---------- */
const bingkaiC=e=>{const r=e.getBoundingClientRect();return `inset(${Math.max(0,r.top)}px ${Math.max(0,innerWidth-r.right)}px ${Math.max(0,innerHeight-r.bottom)}px ${Math.max(0,r.left)}px round 18px)`};
{const D=$('cer'),ubin=n=>[...$('urg').children].find(e=>e.dataset.o===n);let l=[],i=0,jam=null,tutupan=false,g=null;
cerita=n=>{l=URG();i=Math.max(0,l.findIndex(o=>o.id===n));tutupan=false;D.showModal();gambarC(0);if(!calm)D.animate([{clipPath:bingkaiC(ubin(n).querySelector('.th')),opacity:.6},{clipPath:'inset(0 round 0px)',opacity:1}],{duration:420,easing:LY})};
function gambarC(arah){const o=l[i];jam?.cancel();S.cer[o.id]=tandaC(o);simpanS();ubin(o.id)?.classList.add('lihat');const warna=esc(o.w);
  D.innerHTML=`<div class="cw" style="background:linear-gradient(${warna} 68%,#2b3147 68%)"><div class="ci">${o.img?gbr(o):`<span class="hr">${esc(o.n[0])}</span>`}</div><div class="cb" aria-hidden="true">${l.map((_,j)=>`<i><b${j<i?' style="width:100%"':''}></b></i>`).join('')}</div><div class="ch"><span>${esc(o.n)}<small>${o.diam>1?o.diam+' hari lalu':hariT(wfInfo.lastAct(o.c))}</small></span><button data-c="x" aria-label="Tutup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div><div class="ct" aria-live="polite"><p>${esc(o.up)}</p><small>${esc(o.s)}. Deadline ${dl(o).toLowerCase()}${o.diam>=3?`, ${o.diam} hari tanpa update`:''}</small><div class="bar" role="img" aria-label="Progres ${o.prog}%"><i style="width:${o.prog}%"></i></div><button class="go" data-c="buka">Buka project</button></div></div>`;
  if(calm)return;const c=D.querySelector('.ci'),t=D.querySelector('.ct');if(arah){c.animate([{transform:`translateX(${arah*22}%)`,opacity:.3},{transform:'none',opacity:1}],{duration:360,easing:EZ});t.animate([{transform:`translateX(${arah*50}px)`,opacity:0},{transform:'none',opacity:1}],{duration:420,easing:EZ})}else t.animate([{transform:'translateY(30px)',opacity:0},{transform:'none',opacity:1}],{duration:520,delay:200,easing:EZ,fill:'backwards'});
  c.firstElementChild.animate([{transform:'none'},{transform:'scale(1.07)'}],{duration:6400,fill:'forwards'});jam=D.querySelectorAll('.cb b')[i].animate([{width:'0%'},{width:'100%'}],{duration:6000,fill:'forwards'});jam.onfinish=()=>D.open&&pindahC(1)}
function pindahC(n){if(tutupan)return;if(i+n<0)return gambarC(0);if(i+n>=l.length)return tutupC();i+=n;gambarC(n)}
function tutupC(){if(tutupan||!D.open)return;tutupan=true;jam?.cancel();const e=ubin(l[i].id);if(calm||!e)return D.close();e.scrollIntoView({block:'nearest',inline:'nearest'});D.animate([{clipPath:'inset(0 round 0px)',opacity:1},{clipPath:bingkaiC(e.querySelector('.th')),opacity:1,offset:.85},{clipPath:bingkaiC(e.querySelector('.th')),opacity:0}],{duration:400,easing:LY,fill:'forwards'}).finished.then(a=>{D.close();a.cancel()})}
function bukaC(){const n=l[i].id;tutupan=true;jam?.cancel();D.close();bukaKartu(n,ubin(n))}
D.onclick=e=>{const b=e.target.closest('[data-c]');if(b)b.dataset.c==='x'?tutupC():bukaC()};D.oncancel=e=>{e.preventDefault();tutupC()};D.onclose=()=>{jam?.cancel();D.innerHTML=''};
D.onkeydown=e=>{if(e.key==='ArrowRight')pindahC(1);if(e.key==='ArrowLeft')pindahC(-1)};
D.onpointerdown=e=>{if(tutupan||e.target.closest('button'))return;g={x:e.clientX,y:e.clientY,t:performance.now()};D.setPointerCapture(e.pointerId);jam?.pause()};
D.onpointermove=e=>{if(!g)return;const y=e.clientY-g.y;D.firstElementChild.style.transform=y>8&&y>Math.abs(e.clientX-g.x)?`translateY(${y*.6}px) scale(${1-Math.min(.12,y/2400)})`:''};
D.onpointerup=e=>{if(!g)return;const x=e.clientX-g.x,y=e.clientY-g.y,lama=performance.now()-g.t;g=null;if(y>90&&y>Math.abs(x))return tutupC();const w=D.firstElementChild;if(w.style.transform&&!calm)w.animate([{transform:w.style.transform},{transform:'none'}],{duration:260,easing:EZ});w.style.transform='';if(Math.abs(x)>50)return pindahC(x<0?1:-1);if(lama<350&&Math.hypot(x,y)<12){const r=w.getBoundingClientRect();return pindahC(e.clientX<r.left+r.width*.33?-1:1)}jam?.play()};
D.onpointercancel=()=>{g=null;if(D.firstElementChild)D.firstElementChild.style.transform='';jam?.play()}}
/* ---------- dropdown sendiri: select aslinya tetap ada, daftarnya yang digambar sendiri ---------- */
let PLH=null;
function tutupPil(fokus){if(!PLH)return;const{s,m}=PLH;PLH=null;s.removeAttribute('data-buka');if(fokus)s.focus({preventScroll:true});if(calm)return m.remove();m.inert=true;m.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateY(${m.atas?8:-8}px) scale(.97)`}],{duration:130,easing:'ease-in',fill:'forwards'}).onfinish=()=>m.remove()}
/* Ditempel ke kotaknya, di bawah atau di atas mana yang lebih lega. Ikut bergeser saat keyboard HP turun */
function letakPil(){const{s,m}=PLH,r=s.getBoundingClientRect(),W=innerWidth,V=innerHeight;if(r.bottom<0||r.top>V)return tutupPil();const w=Math.min(W-16,Math.max(r.width,190)),b=V-r.bottom-14,a=r.top-14,ats=b<Math.min(m.scrollHeight,240)&&a>b,x=r.left+w>W-8?r.right-w:r.left;m.atas=ats;m.style.cssText=`width:${w}px;left:${Math.max(8,Math.min(W-w-8,x))}px;max-height:${Math.min(340,ats?a:b)}px;${ats?`bottom:${V-r.top+6}px`:`top:${r.bottom+6}px`};transform-origin:50% ${ats?'100%':'0'}`}
function bukaPil(s){if(PLH){const sama=PLH.s===s;tutupPil(true);if(sama)return}if(s.disabled||!s.options.length)return;const m=document.createElement('div');m.className='pil';m.hidden=true;m.setAttribute('role','listbox');m.setAttribute('aria-label',s.getAttribute('aria-label')||s.closest('label')?.firstChild.textContent||'Pilihan');
  const o=(a,i)=>`<button type="button" role="option" data-pil="${i}" aria-selected="${i===s.selectedIndex}" tabindex="-1"><span>${esc(a.textContent)}</span>${i===s.selectedIndex?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>':''}</button>`,L=[...s.options];
  m.innerHTML=[...s.children].map(c=>c.matches('optgroup')?c.children.length?`<p>${esc(c.label)}</p>`+[...c.children].map(a=>o(a,L.indexOf(a))).join(''):'':o(c,L.indexOf(c))).join('');
  (s.closest('dialog[open]')||C).append(m);if(m.showPopover){m.popover='manual';m.showPopover()}
  PLH={s,m};m.hidden=false;letakPil();const ats=m.atas;s.setAttribute('data-buka','');const k=m.querySelector('[aria-selected=true]')||m.querySelector('button');k.focus({preventScroll:true});k.scrollIntoView({block:'nearest'});
  if(!calm)m.animate([{opacity:0,transform:`translateY(${ats?14:-14}px) scale(.96)`},{opacity:1,transform:'none'}],{duration:300,easing:EZ});
  m.onclick=e=>{e.stopPropagation();e.preventDefault();const b=e.target.closest('[data-pil]');if(!b)return;const i=+b.dataset.pil,ganti=i!==s.selectedIndex;s.selectedIndex=i;tutupPil(true);if(ganti){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}};
  m.onkeydown=e=>{const B=[...m.querySelectorAll('button')],i=B.indexOf(document.activeElement),K=e.key;let n=K==='ArrowDown'?i+1:K==='ArrowUp'?i-1:K==='Home'?0:K==='End'?B.length-1:-9;if(K==='Escape'||K==='Tab'){e.preventDefault();e.stopPropagation();return tutupPil(true)}if(n===-9&&K.length===1&&K!==' '){const c=K.toLowerCase();n=[...B.keys()].map(x=>(i+1+x)%B.length).find(x=>B[x].textContent.toLowerCase().startsWith(c))??-9}if(n>-9){e.preventDefault();B[Math.max(0,Math.min(B.length-1,n))].focus()}}}
/* select tidak menerima ketukan langsung supaya daftar bawaan HP tidak ikut terbuka; letak ketukannya yang dicocokkan */
C.addEventListener('click',e=>{if(!e.isTrusted&&!e.target.matches?.('select'))return;const s=e.target.matches?.('select')?e.target:[...e.target.querySelectorAll?.('select')||[]].find(s=>{const r=s.getBoundingClientRect();return r.width&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});if(s){e.preventDefault();e.stopPropagation();bukaPil(s)}},true);
C.addEventListener('mousedown',e=>{if(e.target.matches?.('select'))e.preventDefault()});
C.addEventListener('keydown',e=>{if(e.target.matches?.('select')&&['Enter',' ','ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();bukaPil(e.target)}});
C.addEventListener('pointerdown',e=>{if(PLH&&!e.target.closest('.pil')){const r=PLH.s.getBoundingClientRect();if(!(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom))tutupPil()}},true);
addEventListener('resize',()=>PLH&&letakPil());C.addEventListener('scroll',e=>{if(PLH&&!PLH.m.contains(e.target))letakPil()},true);
let tt,undo;function toast(s,f,n='Urungkan'){undo=f;$('toast').lastElementChild.textContent=n;$('toast').firstChild.textContent=s;$('toast').lastElementChild.hidden=!f;$('toast').style.paddingBlock=f?'':'14px';$('toast').style.paddingRight=f?'':'18px';$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),f?6000:2600)}
$('toast').lastElementChild.onclick=()=>{$('toast').classList.remove('on');undo?.();undo=null};

/* ---------- menu ---------- */
const menu=on=>{if(on)lon(false);$('menu').classList.toggle('off',!on);$('menu').inert=!on;$('av').setAttribute('aria-expanded',on)};
$('av').onclick=()=>menu($('menu').classList.contains('off'));addEventListener('pointerdown',e=>{if(aktif()&&!e.target.closest?.('#menu,#av'))menu(false)});addEventListener('keydown',e=>{if(aktif()&&e.key==='Escape'&&!$('menu').inert){menu(false);$('av').focus()}});
for(const b of $('menu').querySelectorAll('[data-lama]'))b.onclick=()=>lama(b.dataset.lama);
$('kp').onclick=()=>pergi('semua');$('kt').onclick=()=>pergi('target');
$('stt').onclick=()=>refreshNow();$('ulang').onclick=()=>ke('sambut');$('keluar').onclick=()=>{menu(false);logout()};
document.addEventListener('click',e=>{if(aktif()&&S.pg==='sambut'&&masuk&&!nutup&&!e.target.closest('button,dialog,#login'))ke('ingat')});

/* ---------- waktu dan pergantian hari ---------- */
const waktu=()=>{document.documentElement.dataset.w=WAKTU[w]};
let sentuh=Date.now();for(const n of['pointerdown','pointermove','keydown'])addEventListener(n,()=>{cekHari();sentuh=Date.now()},{passive:true,capture:true});
/* Hari baru: task rutin dibuat saat itu juga, sambutan menunggu sampai ditinggal 30 menit supaya yang lembur tidak terpotong */
function cekHari(){const n=kini();if(n!==w){w=n;waktu()}if(!masuk||!currentUser)return;const h=getTodayISO();
  if(selectedDate<h&&S.pg!=='lama'){selectedDate=h;generateRoutinesForDate(h,true);segarkan()}
  if(h!==HARI&&!nutup&&aktif()&&Date.now()-sentuh>18e5){HARI=h;for(const d of C.querySelectorAll('dialog[open]'))d.close();simpanS();ke('sambut',true);dariBawah();grow()}}
setInterval(()=>{cekHari();if(masuk&&aktif()&&currentUser)lonceng()},30000);document.addEventListener('visibilitychange',()=>document.hidden||cekHari());
{const a=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};$('stars').innerHTML=Array.from({length:54},(_,i)=>{const b=a(i+900)**3,u=1.2+b*2.300;return `<i${i%5?'':' class="kd"'} style="left:${(a(i*3+1)*100).toFixed(1)}%;top:${(a(i*3+2)**1.300*64).toFixed(1)}%;width:${u.toFixed(1)}px;height:${u.toFixed(1)}px;opacity:${(.35+a(i+500)*.65).toFixed(2)};--t:${(1.800+a(i)*2.600).toFixed(1)}s;--d:${(-a(i+7)*4).toFixed(1)}s"></i>`}).join('')}

/* ---------- login: pemeriksaan akun tetap memakai handleLogin dari app.js ---------- */
{const awan='<path d="M12 42a12 12 0 0 1 2-23 18 18 0 0 1 34-4 14 14 0 0 1 20 9 9 9 0 0 1 3 18Z"/>',bukit='M0 120C125 40 375 40 500 120S875 200 1000 120 1375 40 1500 120 1875 200 2000 120V260H0Z';
$('lt').innerHTML=[[9,170,90,-22],[24,110,130,-95],[38,230,110,-62],[15,140,150,-125]].map(([y,l,t,d])=>`<svg class="cl" style="top:${y}%;--cw:${l}px;--ct:${t}s;--cd:${d}s" viewBox="0 0 84 44">${awan}</svg>`).join('')
 +[[36,90,5],[26,62,9],[15,44,13]].map(([t,d,n])=>`<svg class="bk" style="--bh:${t}%;--ct:${d}s" viewBox="0 0 2000 260" preserveAspectRatio="none"><path style="--n:${n}%" d="${bukit}"/></svg>`).join('')
 +Array.from({length:8},(_,i)=>`<i class="kl" style="left:${(i*41)%104-14}%;scale:${.7+i%4*.2};--ct:${22+i*37%13}s;--cd:${-i*4.1}s"></i>`).join('')}
const jarak=()=>$('lg').offsetHeight&&$('lg').style.setProperty('--d',($('lg').offsetHeight-92)/2-40+'px');new ResizeObserver(jarak).observe($('lg'));jarak();
const fok=i=>{if(matchMedia('(hover:hover)').matches)setTimeout(()=>{if(!document.activeElement?.matches('#login input'))$(i).focus({preventScroll:true})},420)};
/* Isi kartu muncul setelah warnanya terisi */
const isiKartu=(f,d)=>{if(!calm)[...$(f).children].forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:480,delay:d+i*80,easing:EZ,fill:'backwards'}))};
const bukaL=on=>{if(on)isiKartu('fl',300);$('lg').classList.toggle('shut',!on);$('kartu').inert=!on;$('logo').setAttribute('aria-expanded',on);if(on)fok('uid')};
$('logo').onclick=()=>bukaL($('lg').classList.contains('shut'));
/* Isi kartu hilang, warna lamanya menyesuaikan ukuran kartu baru, lalu mengecil menjadi tombol utama kartu itu */
let tukar=false;async function db(on,f=true){if(tukar)return;tukar=true;const K=$('kartu'),A=$(on?'fl':'fd'),B=$(on?'fd':'fl'),r=K.getBoundingClientRect(),lapis=$('sisa');A.inert=true;
  const h=calm?[]:[...A.children].map((e,i)=>e.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-10px)'}],{duration:190,delay:i*25,easing:'ease-in',fill:'forwards'}));await Promise.all(h.map(a=>a.finished));
  A.classList.remove('on');h.forEach(a=>a.cancel());B.classList.add('on');K.style.width=on?'min(400px,100%)':'';K.classList.toggle('db',on);
  if(!calm){const b=K.getBoundingClientRect(),g=B.querySelector('.go'),t=g.getBoundingClientRect(),Z='cubic-bezier(.5,0,.15,1)';lapis.style.background=on?'var(--b)':'var(--ac)';
    K.animate([{width:r.width+'px',height:r.height+'px',background:lapis.style.background},{width:b.width+'px',height:b.height+'px',background:lapis.style.background}],{duration:420,easing:Z});
    [...B.children].filter(e=>e!==g).forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:480,delay:780+i*90,easing:EZ,fill:'backwards'}));
    lapis.animate([{opacity:1},{opacity:0}],{duration:160,delay:880,fill:'backwards'});
    await lapis.animate([{visibility:'visible',clipPath:'inset(0 round 28px)'},{visibility:'visible',clipPath:'inset(0 round 28px)',offset:.4,easing:Z},{visibility:'visible',clipPath:`inset(${t.y-b.y}px ${b.right-t.right}px ${b.bottom-t.bottom}px ${t.x-b.x}px round 26px)`,offset:.86},{visibility:'visible',clipPath:`inset(${t.y-b.y}px ${b.right-t.right}px ${b.bottom-t.bottom}px ${t.x-b.x}px round 26px)`}],{duration:1040}).finished}
  B.inert=false;tukar=false;if(f)fok(on?'dbu':'uid')}
const tandai=()=>{const s=!!getSheetsUrl();$('lg').classList.toggle('sambung',s);$('sd').querySelector('b').textContent=STUDIO;$('ctL').hidden=s||!window.betaStorage};
const salahL=t=>{$('salahL').textContent=t;$('salahL').hidden=!t},goyang=e=>calm||e.animate([0,-7,7,-7,0].map(x=>({transform:`translateX(${x}px)`})),350);
$('keDb').onclick=()=>{salahL('');db(true)};$('keLg').onclick=()=>db(false);$('tamu').onclick=()=>lama('');
$('lihatP').onclick=()=>{const p=$('pw'),s=p.type==='password';p.type=s?'text':'password';$('lihatP').textContent=s?'Tutup':'Lihat';$('lihatP').setAttribute('aria-pressed',s)};
$('fd').onsubmit=async e=>{e.preventDefault();const i=$('dbu'),u=i.value.trim(),gagal=t=>{$('salahD').textContent=t;$('salahD').hidden=false;goyang(i);i.focus()};$('salahD').hidden=true;
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u))return gagal('Link database diawali https://script.google.com dan diakhiri /exec.');
  const dulu=getSheetsUrl();await switchTeam(u);if(getSheetsUrl()!==u)return gagal('Itu database Task Hub tim, jadi tidak disambungkan. Beta perlu database salinan.');
  if(u!==dulu)i.value='';await db(false);tandai()};
const pusat=e=>{const r=e.getBoundingClientRect();return `${r.x+r.width/2}px ${r.y+r.height/2}px`},app=on=>{for(const x of[C.querySelector('main'),$('av'),$('lo'),$('hit')])x.inert=!on;menu(false);lon(false);document.body.style.overflowY=on?'':'hidden'};
let sibuk=false,loginCozy=false;
$('fl').onsubmit=async e=>{e.preventDefault();if(sibuk)return;const id=$('uid').value.trim(),pw=$('pw').value.trim(),go=$('go');if(!id||!pw){salahL('Isi ID dan password dulu.');goyang($('kartu'));return $(id?'pw':'uid').focus()}
  sibuk=true;salahL('');go.disabled=true;go.textContent='Memeriksa';document.getElementById('login-id').value=id;document.getElementById('login-password').value=pw;loginCozy=true;
  try{await handleLogin({preventDefault(){}})}catch(x){console.error(x)}loginCozy=false;go.disabled=false;go.textContent='Masuk';document.getElementById('login-password').value='';
  if(!currentUser){sibuk=false;if(!document.getElementById('setup-form').classList.contains('hidden'))return lama('');   // database kosong: buat akun pertama di tampilan lama
    salahL(window.betaStorage&&!getSheetsUrl()?'ID atau password salah.':(document.getElementById('login-error').textContent||'Belum bisa masuk. Coba lagi.').replace(/ ?Tekan 👁[^.]*\./,'').replace('tekan 🏢 Database · Ganti di bawah','tekan Ganti database'));goyang($('kartu'));return $('pw').focus()}
  const g=$('login'),Z='cubic-bezier(.5,0,.2,1)';document.activeElement?.blur();$('pw').value='';
  if(!calm){await $('flood').animate([{clipPath:`circle(0 at ${pusat(go)})`},{clipPath:`circle(150vmax at ${pusat(go)})`}],{duration:520,easing:Z,fill:'forwards'}).finished;$('lg').style.opacity=0;$('lt').style.visibility='hidden';g.style.background='var(--b)';$('flood').getAnimations().forEach(a=>a.cancel())}
  siap();ke('sambut',true);dariBawah(480);grow();
  // warna login menyusut menjadi matahari
  const tj=$('sun'),jr=tj.getBoundingClientRect().width/2;
  if(!calm)await g.animate([{clipPath:`circle(150vmax at ${pusat(tj)})`,background:'var(--b)'},{clipPath:`circle(${jr}px at ${pusat(tj)})`,background:'var(--sun)'}],{duration:760,easing:Z,fill:'forwards'}).finished;
  g.classList.add('off');for(const x of[g,$('flood')])x.getAnimations().forEach(a=>a.cancel());$('lg').style.opacity=$('lt').style.visibility='';g.style.background='';bukaL(false);app(true);sibuk=false};

/* ---------- jembatan dengan tampilan lama ---------- */
const H=document.documentElement,aktif=()=>H.classList.contains('cz');
function gaya(cozy){H.classList.toggle('cz',cozy);document.getElementById('css-lama').media=cozy?'not all':'all';document.getElementById('css-cozy').media=cozy?'all':'not all';scrollTo(0,0)}
function siap(){masuk=true;NAMA=currentUser.name;HARI=selectedDate=getTodayISO();let d=null;try{d=JSON.parse(localStorage.getItem('taskhub-cozy'))}catch{}const sama=d?.h===HARI&&d.u===aku();S.cer=d?.u===aku()&&d.cer||{};Object.assign(S,{fl:'semua',pilih:[],buat:[]});buka='';$('list').innerHTML='';$('av').textContent=(NAMA[0]||'?').toUpperCase();simpanS();nLalu=0;lonceng();return sama}
/* tab '' = layar masuk lama (mode tamu, akun pertama) */
function lama(tab,f){menu(false);for(const d of C.querySelectorAll('dialog[open]'))d.close();document.body.style.overflowY='';S.pg=currentUser?'lama':S.pg;gaya(false);document.getElementById('ke-cozy').textContent=currentUser?'Task hari ini':'Kembali';if(currentUser){renderAll();switchTab(tab||'daily')}f?.();riwayat()}
/* Kembali dari tampilan lama. Kanvas brief pulang ke projectnya */
function kembali(){const id=S.kanvas;S.kanvas='';document.querySelectorAll('body>.modal-backdrop').forEach(m=>m.classList.add('hidden'));gaya(true);tandai();if(!currentUser||!masuk)return app(false);if(activeTab!=='daily')switchTab('daily');selectedDate=getTodayISO();const p=id&&kartuC(id)?'proyek':'task';S.pg=p;if(id)S.p=id;app(true);ke(p,true);riwayat()}
document.getElementById('ke-cozy').onclick=kembali;
/* Data dari anggota lain masuk lewat sini tanpa mengganggu yang sedang diketik */
function segarkan(){if(!masuk||!aktif()||!currentUser)return;lonceng();NAMA=currentUser.name;
  if(S.pg==='task'){urgent();if(timL!==kunciTim()&&!$('tim').contains(document.activeElement))isiTim();daftar();for(const o of TAMPIL())TL(o).forEach(isiBaris)}
  if((S.pg==='semua'||S.pg==='proyek')&&!nutup)segarP();if(['target','tgt','kpx'].includes(S.pg))segarT();
  if(S.pg==='rencana')rencana();if(S.pg==='ingat'&&$('awan').dataset.k!==URG().map(o=>o.id).join())awan()}
{const a={enterApp,logout,renderAll,showToast,showReminder,setSyncStatus,closeBrief,openCardModal};
window.closeBrief=function(){a.closeBrief();if(S.kanvas&&!aktif())kembali()};
/* Notifikasi perangkat dan chip project di kode asli membuka project lewat fungsi ini */
window.openCardModal=function(c,t){return aktif()&&c&&masuk?bukaKartu(c.id):a.openCardModal(c,t)};
window.enterApp=function(){a.enterApp();if(loginCozy)return;const sama=siap();gaya(true);$('login').classList.add('off');app(true);ke(sama?'task':'sambut',true);if(!sama)dariBawah(200);grow()};
window.logout=function(){a.logout();if(currentUser)return;masuk=false;gaya(true);app(false);for(const d of C.querySelectorAll('dialog[open]'))d.close();$('login').classList.remove('off');if(!calm)$('login').animate([{opacity:0},{opacity:1}],{duration:350});S.pg='sambut';$('polos').classList.remove('on');for(const x of PG)$(x).hidden=x!=='sambut';tandai()};
window.renderAll=function(){a.renderAll();segarkan()};
window.showToast=function(m,ms){if(!aktif())return a.showToast(m,ms);toast(String(m).replace(/\s*(?:[\p{Extended_Pictographic}\u2190-\u21ff]\ufe0f?)+\s*$/u,''))};
window.showReminder=function(r){a.showReminder(r);if(!aktif()||!masuk)return;hideReminder();const t=ucap(r.greeting==='siang'?'istirahat':'pulang');toast(t,()=>{if(aktif()&&S.pg!=='lama')laporan()},'Buka laporan');if(S.pg==='task')omong('kata',t);L?.aksi('senang','hai',3200,{you:1})};
window.setSyncStatus=function(t,k){a.setSyncStatus(t,k);$('stt').firstChild.textContent=String(t).replace(/^[^\p{L}]+/u,'');$('stt').classList.toggle('x',k==='error')}}

/* ---------- tombol kembali (HP dan browser): mundur satu lapis. Semua berujung di halaman task ---------- */
let riwayat=()=>{};
{let dalam=history.state?.d|0,tunggu=false,mau=0,tm;
const bukaan=()=>[...document.querySelectorAll('.modal-backdrop:not(.hidden),.w2-ov,.fv-ov')].filter(e=>e.getClientRects().length);
const lapis=()=>!masuk?0:S.pg==='lama'?(S.kanvas?S.dari==='semua'?3:2:1):({sambut:1,ingat:2,rencana:URG().length?3:2,semua:1,proyek:S.dari==='semua'?2:1,target:1,tgt:2,kpx:S.dk==='task'?1:S.dk==='dash'?2:3,dash:1,usai:1}[S.pg]||0)+!$('juara').hidden+!!C.querySelector('dialog[open]')+!$('menu').inert+!$('ln').inert+!!PLH+!!(S.pg==='proyek'&&S.si);
const mundur=()=>{if(S.pg==='lama'){if(document.getElementById('cv-overlay')&&S.kanvas)return window.closeBrief();const n=bukaan().length;if(n){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));if(bukaan().length<n)return}return kembali()}
  if(PLH)return tutupPil(true);const d=C.querySelector('dialog[open]');if(d)return d.dispatchEvent(new Event('cancel',{cancelable:true}));if(!$('menu').inert)return menu(false);if(!$('ln').inert)return lon(false);if(S.pg==='proyek')return S.si?sisi(''):lipat();if(!$('juara').hidden)return $('juara').querySelector('.go')?.click();if(S.pg==='tgt'||S.pg==='kpx')return AKSI.naik($('av'));if(S.pg==='target')return tirai($('av'),true);if(S.pg==='semua')return tirai($('semua').querySelector('.kb'),true);
  if(S.pg==='sambut')return ke('task');if(S.pg==='ingat')return ke('sambut');if(S.pg==='rencana')return ke(URG().length?'ingat':'sambut');ke('task')};
const nanti=(d=60)=>{clearTimeout(tm);tm=setTimeout(selaras,d)};
function selaras(){if(tunggu)return;if(nutup)return nanti(120);const n=lapis();if(dalam>=n)mau=0;else if(mau){mau--;mundur();return nanti(300)}
  try{while(dalam<n){history.pushState({d:dalam+1},'');if(history.state?.d!==dalam+1)throw 0;dalam++}if(dalam>n){const k=dalam-n;dalam=n;tunggu=true;history.go(-k);setTimeout(()=>{if(tunggu){tunggu=false;nanti()}},500)}}catch{tunggu=true}}   // riwayat ditolak: jangan disentuh lagi, supaya tidak menutup halaman induknya
addEventListener('popstate',e=>{dalam=e.state?.d|0;if(tunggu){tunggu=false;return nanti()}if(dalam<lapis())mau=12;clearTimeout(tm);selaras()});
riwayat=nanti;const m=new MutationObserver(()=>nanti());m.observe(C,{subtree:true,attributes:true,attributeFilter:['open','hidden','inert']})}

if(window.betaStorage){$('hapusB').hidden=false;$('hapusB').onclick=e=>{const b=document.getElementById('beta-reset');b.click();e.currentTarget.textContent=b.textContent}}
waktu();app(false);tandai();ukur('sambut',true);
addEventListener('DOMContentLoaded',async()=>{tandai();try{L=await buatLuxia($('lux'),$('hit'),$('tip'),$('fx'));if(aktif())ukur(S.pg==='lama'?'task':S.pg);if(masuk)L.aksi('senang','hai',3500,{you:1})}catch(e){console.error(e)}});
}
