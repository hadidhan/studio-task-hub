/* Studio Task Hub: tampilan cozy (Luxia).
   Tampilan saja: data, hak akses, dan sinkron tetap dari app.js (appState, currentUser, syncToCloudIfConfigured).
   Tahap 1: login, sambutan, urgent, rencana, task hari ini, laporan task. Halaman lain masih dibuka dengan tampilan lama. */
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
const proj=c=>{const mk=marketById(c.marketId),ada=wfInfo.stat(c)==='done';return {id:c.id,n:c.title||'Tanpa nama',s:[wfInfo.svcOf(c.service)?.label,c.subtype].filter(Boolean).join(' · ')||'Service belum diisi',
  o:(c.workers||[]).map(i=>userById(i)?.name||(appState.freelancers||[]).find(f=>f.id===i)?.name).filter(Boolean).join(', ')||(c.pic?personName(c.pic):'Belum ada pengerja'),
  m:mk?.name||'',due:c.due?hariKe(c.due):Infinity,diam:Math.max(0,Math.floor((Date.now()-wfInfo.lastAct(c))/864e5)),prog:ada?100:c.progress||0,up:c.log?.at(-1)?.text||'Belum ada catatan',
  w:mk?.color||'#7f9fd1',img:wfInfo.thumb(c,600),tahap:wfInfo.stageTitle(c),baru:wfInfo.stat(c)==='new',kurang:wfInfo.missing(c),rv:(c.revisions||[]).filter(r=>!r.done).length,pegang:!!mk&&mk.ownerId===aku(),c}};
/* Ilustrator hanya melihat project yang melibatkan dirinya. Admin melihat market yang dipegangnya lebih dulu. Koordinator melihat semua */
function URG(){if(!currentUser)return [];const il=currentUser.role==='ilustrator',ad=currentUser.role==='admin';
  return (appState.wfCards||[]).filter(c=>!c.paused&&wfInfo.stat(c)!=='done'&&(!il||wfInvolves(c,aku()))).map(proj).filter(o=>o.due<=AT.due||o.diam>=AT.diam)
    .sort((a,b)=>(ad?b.pegang-a.pegang:0)||(a.due>AT.due)-(b.due>AT.due)||(a.due>AT.due?b.diam-a.diam:a.due-b.due))}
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
  yay:['Kamu berhasil menyelesaikan hari ini. Istirahat yang enak, ya.','Semua task beres! Sekarang waktunya santai.','Hari ini milikmu. Terima kasih sudah berusaha!','Tidak ada yang tersisa. Kamu pantas istirahat.','Satu hari hebat lagi selesai. Sampai besok, ya!','Lihat, semuanya selesai! Aku bangga sama kamu.','Kerja bagus hari ini. Jangan lupa makan enak!','Beres semua! Tutup laptopnya, nikmati harimu.','Kamu menepati semua rencanamu hari ini. Luar biasa!','Selesai dengan baik. Besok kita lanjut lagi, ya.']};
const KU='taskhub-ucapan';let giliran={};try{giliran=JSON.parse(localStorage.getItem(KU))||{}}catch{}
/* Semua kalimat dipakai sekali sebelum ada yang berulang */
function ucap(k,v={}){const l=UCAPAN[k];let g=(Array.isArray(giliran[k])?giliran[k]:[]).filter(i=>i<l.length);if(g.length>=l.length)g=g.slice(-1);const i=pick(l.map((_,i)=>i).filter(i=>!g.includes(i)));giliran[k]=[...g,i];try{localStorage.setItem(KU,JSON.stringify(giliran))}catch{}return l[i].replace(/\{(\w)\}/g,(_,x)=>({n:NAMA,p:S.p,s:sisa(),...v})[x])}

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
function awan(){const u=URG();$('awan').dataset.k=u.map(o=>o.id).join();$('awan').innerHTML=u.slice(0,MAKS).map((o,i)=>`<div class="ap a${i+1}" style="--g:${GESER[i]}"><button data-o="${esc(o.id)}" style="--r:${MIRING[i]}deg;--t:${2.6+i*.37}s;--d:${-i*1.3}s"><h3>${esc(o.n)}</h3><b class="${o.due<0?'x':''}">${kapan(o)}</b><small>${esc(o.s)}, ${esc(o.o)}</small></button></div>`).join('')}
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
function dalam(t){const o=milik(t),l=LIHAT().filter(x=>x!==TANPA);return `<label>Judul<input class="in" data-f="title" maxlength="200" value="${esc(t.title)}"></label><label>Progres${geser(`data-f="prog" value="${prog(t)}"`)}</label><div class="dua">${l.length>1?`<label>Dikerjakan oleh<select class="in" data-f="o">${o===TANPA?'<option value="" selected>Belum ditugaskan</option>':''}${l.map(x=>`<option value="${esc(x)}"${x===o?' selected':''}>${esc(nama(x))}</option>`).join('')}</select></label>`:''}${t.kpiTaskId?'':`<label>Tersambung ke KPI<select class="in" data-f="kt">${pilihanKPI(t)}</select></label>`}</div><label>Deskripsi<textarea class="in" rows="2" data-f="desc" placeholder="Penjelasan task ini">${esc(t.desc||'')}</textarea></label><label>Catatan untuk laporan<textarea class="in" rows="3" maxlength="1000" data-f="note" placeholder="Apa saja yang sudah dikerjakan? Satu baris satu hal">${esc(t.notes?.[t.date]||'')}</textarea></label><div class="d3"><button class="del">${t.kpiTaskId?'Keluarkan dari hari ini':'Hapus task'}</button></div>`}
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
  const h=u.map((o,i)=>`<button class="u${sudahC(o)?' lihat':''}" data-o="${esc(o.id)}" style="--o:${hp?1:Math.max(.3,1-i*.14)}"><i class="th${o.due<0?' x':''}">${gbr(o)}</i><span>${esc(o.n)}<small><b class="${o.due<0?'x':''}">${kapan(o)}</b></small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join('');if($('urg').h!==h)$('urg').innerHTML=$('urg').h=h}
/* Luxia bicara sebentar lalu diam, dan sesekali menyapa lagi */
let td,ts,tb;function omong(i,t,d=0){const e=$(i);clearTimeout(td);clearTimeout(ts);clearTimeout(tb);if(d){e.classList.add('diam');tb=setTimeout(()=>e.classList.remove('diam'),d-150)}else e.classList.remove('diam');const l=kata(e,t,d);td=setTimeout(()=>e.classList.add('diam'),l+5200);
  ts=setTimeout(()=>{if(S.pg!=='task'||document.hidden||C.querySelector('dialog[open]')||L?.keadaan.pet)return ts=setTimeout(()=>S.pg==='task'&&omong('kata',ajak()),30000);L?.aksi('senang',pick(['peace','duduk']),2600,{you:1});omong('kata',ajak())},l+40000+Math.random()*25000)}
const ajak=()=>ucap(S.T.length?sisa()?'task':'beres':'kosong');

/* ---------- pindah halaman ---------- */
const PG=['sambut','ingat','rencana','task','usai'],AWAL=['sambut','ingat','rencana'];
const henti=null;   // perayaan puncak KPI menyusul bersama halaman KPI
const sapa=()=>{const d=kata($('sambut').querySelector('h1'),`Selamat ${WAKTU[w]}, ${NAMA}!`,250);kata($('sambut').querySelector('p'),ucap(WAKTU[w]),d+200)};
const MASUK={
  sambut(){sapa();L?.dasar('senang','kucing',true)},
  ingat(){awan();kata($('pesan'),ucap('urgent'),1050);L?.dasar('biasa','duduk',true);L?.aksi('biasa','anoo',3400,{then:['senang','peace',2600,{you:1}]});L?.lihat($('awan'),2600)},
  rencana(){S.pilih=kemarin().map(t=>'k'+t.id);rencana();L?.dasar('biasa','duduk',true);kata($('rencana').querySelector('h1'),(URG().length?'':'Semua aman! ')+ucap('tanya'),500);kata($('rencana').querySelector('.st p'),ucap('pilih'),600);L?.aksi('senang','duduk',2600,{you:1})},
  task(){$('stu').textContent=STUDIO;$('tgl').textContent=new Date(getTodayISO()+'T00:00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long'});urgent();$('list').innerHTML='';isiTim();daftar();L?.dasar('biasa','duduk');omong('kata',ajak(),500);L?.aksi('senang','peace',3000,{you:1})},
  usai(){const d=kata($('usai').querySelector('h1'),ucap(sisa()?'belumj':'yayj'),450);kata($('usai').querySelector('p'),ucap(sisa()?'belum':'yay'),d+200);L?.dasar('senang','kucing');L?.aksi('senang','kucing',3000,{you:1,then:['malu','hati',4500,{you:1}]});setTimeout(()=>S.pg==='usai'&&confetti(),calm?0:500)}};
const WC=['#e8577a','#1c7c8c','#fff','#f28c38','#3f9464','#7a5bc7'];
function confetti(){if(calm)return;const W=innerWidth,V=innerHeight;for(let i=0;i<80;i++){const e=document.createElement('i'),x=Math.random()*W,g=(Math.random()-.5)*220,p=(Math.random()<.5?-1:1)*(400+Math.random()*700);e.className='cf';e.style.cssText=`left:${x}px;top:-24px;background:${WC[i%6]};${i%3?'':'width:11px;height:11px;border-radius:50%'}`;$('fx').append(e);
  e.animate([{transform:'none'},{transform:`translate(${g}px,${V*.5}px) rotate3d(1,.6,.4,${p*.5}deg)`,offset:.45},{transform:`translate(${g*.3}px,${V+60}px) rotate3d(1,.6,.4,${p}deg)`}],{duration:2600+Math.random()*2200,delay:Math.random()*2600,easing:'cubic-bezier(.3,.2,.6,1)',fill:'backwards'}).onfinish=()=>e.remove()}}
let cerita,tataL=null;
function tataT(lebar){if(tataL===lebar)return;tataL=lebar;const T=$('task'),l=T.querySelector('.l'),r=T.querySelector('.r'),k=T.querySelector('.kk'),u=T.querySelector('.ur');if(lebar){l.prepend($('stu'));$('sm2').before(k,u)}else{r.querySelector('.st').prepend($('stu'));l.prepend(k,u)}if(S.pg==='task')urgent()}
/* Tempat duduk Luxia dan letak papan untuk tiap halaman */
function ukur(p,lompat){
  const gu=p==='tgt'||p==='kpx',pr=gu||p==='proyek',W=document.documentElement.clientWidth,V=Math.max(innerHeight,560),lebar=W>=900,set=o=>{for(const k in o)R.setProperty('--'+k,typeof o[k]==='number'?o[k]+'px':o[k])};let x,y,atas,balik=false,kepala=false,H=V,pot=0;
  set({V});document.documentElement.dataset.pg=p;tataT(lebar);
  if(p==='sambut'||p==='usai'){const t=$(p).firstElementChild.getBoundingClientRect().bottom+scrollY+V*.05;atas=Math.min((V-t)/.74,W*1.65);y=V-atas*.74+atas;x=W/2;kepala=true;set({hs:atas*.74});if(p==='usai')H=0;else set({pl:lebar?'36%':'0px',pw:lebar?'64%':'100%',pt:V+60})}
  else if(p==='ingat'){const hv=lebar?V*.62:Math.min(240,V*.31);atas=hv/.68;y=V-hv+atas;const cx=Math.max(28,W*.05),aw=Math.min(680,W-Math.max(atas*.6,410)-cx-16);x=lebar?(cx+aw+W)/2:W-atas*.27;kepala=true;set({hv,lw:atas*.55,aw,cx,rg:Math.max(20,W-x-185),pl:lebar?'36%':'0px',pw:lebar?'64%':'100%',pt:V+60});}
  else{
    const lb=p==='rencana'?W*.36:p==='task'?W*.38:280;
    if(p==='rencana'){const st=$('rencana').querySelector('.st');st.style.paddingTop='';const ti=st.querySelector('p').getBoundingClientRect().bottom-st.getBoundingClientRect().top;atas=lebar?Math.min(V*.5,lb*.8,(V-ti-30)/1.66):158;H=lebar?V-15-atas*.66:196;if(lebar)st.style.paddingTop=parseFloat(getComputedStyle(st).paddingTop)+Math.max(0,H+3-atas-14-ti)+'px';x=lebar?lb/2:12+atas*.42;balik=true}
    else if(p==='task'){H=lebar?V*.46:184;atas=lebar?Math.min(V*.32,lb*.44):144;x=W-(lebar?22:34)-atas*.45;pot=lebar?.7:.28}
    else if(gu){H=lebar?V*.79:Math.min(230,V*.25);atas=lebar?Math.min(V*.25,190):Math.min(128,H-50);x=W-(lebar?18:12)-atas*.45}
    else if(p==='semua'||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'){H=lebar?Math.min(210,V*.27):124;atas=lebar?H-34:98;x=lebar?W-atas*.9:W-68-atas*.45}
    else{H=lebar?V*.62:116;atas=lebar?200:98;x=lebar?W-140:W-68-atas*.45}
    y=H+3;const s=$(p),kaki=atas*.61;set({kaki,ky:p==='task'?H-187*pot-(lebar?10:6):lebar&&pr?Math.max(120,y-atas-60):y-atas*.52,lx:p==='semua'||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'||gu?W-x+atas*.5:p==='task'?W-x+atas*.46:p!=='task'&&p!=='rencana'&&!lebar?W-x+atas*.55:atas*.95+(p==='rencana'?6:20)});
    if(p==='rencana'&&!lebar)R.setProperty('--lx',atas*.92+'px');R.setProperty('--H',H+'px');
    const top=p==='task'&&!lebar?V+60:p==='semua'||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'||pr&&!lebar?H+13:lebar?0:s.querySelector('.l').getBoundingClientRect().top+scrollY-2;
    set({pt:top,pl:p==='rencana'&&lebar?W-W*.64:0,pw:lebar?p==='rencana'?W*.64+40:p==='task'||gu?W*.62:W-280:W});if(p!=='rencana'&&lebar)set({pl:-40,pw:p==='semua'||p==='jurnal'||p==='dash'||p==='waktu'||p==='target'?W+80:(p==='task'||gu?W*.62:W-280)+40});
    $('pot').style.transform=`scale(${pot||.5})`;set({px:lebar?W*.62+8:6});
  }
  if(H){$('pot').style.opacity=pot?1:0;set({H})}   // Yayy menutupi pemandangan halaman task, jadi tidak digeser
  if(p==='ingat')set({hb:Math.max(lebar?0:V-y+atas,$('ingat').querySelector('.say').offsetHeight+24)});$('papan').classList.toggle('kaca',p==='rencana'&&lebar);
  L?.taruh(x,y,atas,balik,lompat,kepala);if(L)$('hit').hidden=AWAL.includes(p);
}
let jalan=null;
/* Tiap halaman punya penutup layar sendiri. Task: warna menyebar dari tombol lalu terangkat. Project: empat kolom papan turun. Satu project: kartunya membesar. */
const LY='cubic-bezier(.6,0,.2,1)',ganti=p=>{$('latar').classList.add('diam');ke(p,true);void $('latar').offsetHeight;$('latar').classList.remove('diam')},tidur=ms=>new Promise(f=>setTimeout(f,ms));
let nutup=false;async function tutup(p,t,f){if(nutup)return;if(calm)return ke(p);nutup=true;clearTimeout(td);const M=C.querySelector('main');M.inert=true;menu(false);t.style.visibility='visible';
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
  const a=S.pg,A=$(a),B=$(p),maju=PG.indexOf(p)>=PG.indexOf(a)?1:-1;jalan?.();S.pg=p;buka='';menu(false);
  for(const x of PG)$(x).hidden=x!==p;scrollTo(0,0);MASUK[p]();if(p==='task'&&innerWidth<900)$('task').querySelector('.l').scrollTop=0;ukur(p,!awal||awal==='geser');$('polos').classList.toggle('on',p==='usai');$('av').classList.toggle('sem',AWAL.includes(p));if(a==='usai')for(const e of $('fx').querySelectorAll('.cf'))e.animate([{opacity:1},{opacity:0}],250).onfinish=()=>e.remove();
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
let tr;addEventListener('resize',()=>{cancelAnimationFrame(tr);tr=requestAnimationFrame(()=>{if(aktif())ukur(S.pg)})});document.fonts?.ready.then(()=>aktif()&&ukur(S.pg));

/* ---------- penggulung ---------- */
function gulir(el,wadah=C,k='y'){const hal=el===document,e=hal?document.scrollingElement:el,g=document.createElement('div'),y=k==='y',P=y?'scrollTop':'scrollLeft';g.className='gl '+k;g.setAttribute('aria-hidden','true');wadah.append(g);let tm,t=null,ruang=1,sisaG=0;
  const tampil=()=>{const c=y?e.clientHeight:e.clientWidth,n=y?e.scrollHeight:e.scrollWidth;if(nutup||!c||n-c<3)return g.classList.remove('on');const b=hal?{top:0,left:0,right:innerWidth,bottom:innerHeight}:e.getBoundingClientRect(),a=y?b.top:b.left,l=(y?b.bottom:b.right)-a-20,p=Math.max(44,l*c/n);ruang=l-p;sisaG=n-c;const m=a+10+ruang*e[P]/sisaG;
    g.style.cssText=y?`left:${b.right-18}px;width:18px;top:${m}px;height:${p}px`:`top:${b.bottom-18}px;height:18px;left:${m}px;width:${p}px`;g.classList.add('on');clearTimeout(tm);if(!t)tm=setTimeout(()=>g.matches(':hover')?tampil():g.classList.remove('on'),1100)};
  el.addEventListener('scroll',tampil,{passive:true});if(!hal)el.addEventListener('pointerenter',tampil);(hal?window:el).addEventListener('pointermove',x=>{const b=hal?{right:innerWidth,bottom:innerHeight}:e.getBoundingClientRect();if((y?b.right-x.clientX:b.bottom-x.clientY)<44)tampil()},{passive:true});
  g.onpointerdown=x=>{x.preventDefault();g.setPointerCapture(x.pointerId);t={p:y?x.clientY:x.clientX,s:e[P]};g.classList.add('tarik')};g.onpointermove=x=>{if(t)e[P]=t.s+((y?x.clientY:x.clientX)-t.p)*sisaG/ruang};g.onpointerup=g.onpointercancel=()=>{t=null;g.classList.remove('tarik');tampil()}}
gulir(document);gulir($('task').querySelector('.l'));gulir($('lp'),$('lp'));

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
let diamT=false;
function mulaiKerja(b){const baru=baruP(),tunda=kemarin().filter(t=>!S.pilih.includes('k'+t.id)),besok=addDaysISO(getTodayISO(),1);
  for(const t of tunda)t.date=besok;
  for(const p of S.pilih)if(p[0]==='p'){const x=appState.weeklyTasks.find(x=>x.id===p.slice(1));if(x){x.scheduledDate=getTodayISO();x.promoted=false}}
  diamT=true;try{promoteScheduledTasks()}finally{diamT=false}
  for(const t of S.buat)taskBaru(t,aku());S.pilih=[];S.buat=[];ubah();
  if(tunda.length)toast(`${tunda.length} task ditunda ke besok`,()=>{for(const t of tunda)t.date=getTodayISO();ubah();if(S.pg==='task')daftar()});return tirai(b,!baru)}
C.querySelector('main').onclick=e=>{if(nutup)return;
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('lap' in d)return laporan();
  if(d.ke==='semua')return lama('workflow');
  if(d.ke)return pergi(d.ke,b);
  if(d.o&&S.pg==='task')return innerWidth<900?cerita(d.o):bukaKartu(d.o);
  if(d.o)return intip(b);
  if(d.p){const i=S.pilih.indexOf(d.p);i<0?S.pilih.push(d.p):S.pilih.splice(i,1);b.setAttribute('aria-checked',i<0);hitung();if(i<0){L?.aksi('senang','duduk',1500);L?.lihat(b,1200)}return}
  if(d.b){S.buat.splice(+d.b,1);return rencana()}
  if(b.id==='mulai')return mulaiKerja(b);
  if(d.fl)return saring(d.fl);
  const r=b.closest('.t'),t=r&&cariT(r.dataset.id)?.t;if(!t)return;
  if(b.classList.contains('q'))return selesai(t,!t.done,b);
  if(b.classList.contains('ed')){buka=buka===t.id?'':t.id;for(const x of $('task').querySelectorAll('.t')){const o=x.dataset.id===buka;x.classList.toggle('open',o);x.querySelector('.ed').setAttribute('aria-expanded',o)}return}
  if(b.classList.contains('del'))return hapus(t)};
const pergi=(p,b)=>p==='task'&&S.pg==='rencana'?tirai(b,true):ke(p);
$('task').addEventListener('input',e=>{if(e.target.dataset.f==='prog')atur(e.target)});
$('task').addEventListener('change',e=>{const r=e.target.closest('.t'),f=e.target.dataset.f,t=r&&cariT(r.dataset.id)?.t;if(!t||!canEditItem(t))return;const v=e.target.value;
  if(f==='o')return v&&pindahT(t,v);
  if(f==='prog'){const n=Math.round(+v);if(n>=100!==!!t.done)selesai(t,n>=100,r);t.progress=n<100?n:0}
  if(f==='title'){t.title=v.trim()||'Task tanpa judul';e.target.value=t.title}
  if(f==='desc')t.desc=v.trim();
  if(f==='note')setTaskNote(t,v);
  if(f==='kt')t.kpiId=v;
  ubah();isiBaris(t)});
C.querySelector('main').onsubmit=e=>{e.preventDefault();const f=e.target.querySelector('input'),t=f.value.trim();if(!t)return;f.value='';
  if(f.dataset.beri){taskBaru(t,f.dataset.beri);ubah();daftar();omong('kata',ucap('timberi',{o:nama(f.dataset.beri)}));L?.aksi('senang','duduk',1500);return f.focus({preventScroll:true})}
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
function intip(b){const o=URG().find(o=>o.id===b.dataset.o),D=$('ck');if(!o)return;D.innerHTML=`<div class="ckc"><div class="ckh"><span class="th">${gbr(o)}</span><div><h2 id="ckj">${esc(o.n)}</h2><b class="${o.due<0?'x':''}">${kapan(o)}</b></div></div><div><div class="bar" role="img" aria-label="Progres ${o.prog}%"><i style="width:${o.prog}%"></i></div></div><p><small>Update terakhir, ${o.diam?o.diam+' hari lalu':'hari ini'}</small>${esc(o.up)}</p><dl><div><dt>Deadline</dt><dd>${o.c.due?tgl(o.c.due):'Belum diisi'}</dd></div><div><dt>Progres</dt><dd>${o.prog}%</dd></div><div><dt>Service</dt><dd>${esc(o.s)}</dd></div><div><dt>Dikerjakan oleh</dt><dd>${esc(o.o)}</dd></div>${o.baru&&o.kurang.length?`<div><dt>Belum lengkap</dt><dd>${esc(o.kurang.join(', '))}</dd></div>`:''}${o.rv?`<div><dt>Revisi</dt><dd>${o.rv} belum selesai</dd></div>`:''}</dl><button class="tx" data-tutup>Tutup</button></div>`;D.showModal();
  if(!calm){const a=b.getBoundingClientRect(),c=D.getBoundingClientRect();D.animate([{transform:`translate(${a.x+a.width/2-c.x-c.width/2}px,${a.y+a.height/2-c.y-c.height/2}px) scale(${a.width/c.width},${a.height/c.height})`,opacity:.3},{transform:'none',opacity:1}],{duration:460,easing:EZ})}}
function tutupD(d,f){if(calm){d.close();return f?.()}d.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(24px) scale(.97)'}],{duration:190,easing:'ease-in',fill:'forwards'}).finished.then(a=>{d.close();a.cancel();f?.()})}
for(const d of C.querySelectorAll('dialog')){d.onclick=e=>{if(e.target===d||e.target.closest('[data-tutup]'))tutupD(d)};d.oncancel=e=>{e.preventDefault();tutupD(d)}}
/* ---------- story project urgent di HP: ketuk kanan/kiri, geser, atau tunggu untuk pindah; tahan untuk berhenti; geser ke bawah untuk menutup ---------- */
const bingkaiC=e=>{const r=e.getBoundingClientRect();return `inset(${Math.max(0,r.top)}px ${Math.max(0,innerWidth-r.right)}px ${Math.max(0,innerHeight-r.bottom)}px ${Math.max(0,r.left)}px round 18px)`};
{const D=$('cer'),ubin=n=>[...$('urg').children].find(e=>e.dataset.o===n);let l=[],i=0,jam=null,tutupan=false,g=null;
cerita=n=>{l=URG();i=Math.max(0,l.findIndex(o=>o.id===n));tutupan=false;D.showModal();gambarC(0);if(!calm)D.animate([{clipPath:bingkaiC(ubin(n).querySelector('.th')),opacity:.6},{clipPath:'inset(0 round 0px)',opacity:1}],{duration:420,easing:LY})};
function gambarC(arah){const o=l[i];jam?.cancel();S.cer[o.id]=tandaC(o);simpanS();ubin(o.id)?.classList.add('lihat');const warna=esc(o.w);
  D.innerHTML=`<div class="cw" style="background:linear-gradient(${warna} 68%,#2b3147 68%)"><div class="ci">${o.img?gbr(o):`<span class="hr">${esc(o.n[0])}</span>`}</div><div class="cb" aria-hidden="true">${l.map((_,j)=>`<i><b${j<i?' style="width:100%"':''}></b></i>`).join('')}</div><div class="ch"><span>${esc(o.n)}<small>${o.diam?o.diam+' hari lalu':'Hari ini'}</small></span><button data-c="x" aria-label="Tutup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div><div class="ct" aria-live="polite"><p>${esc(o.up)}</p><small>${esc(o.s)}. Deadline ${dl(o).toLowerCase()}${o.diam>=3?`, ${o.diam} hari tanpa update`:''}</small><div class="bar" role="img" aria-label="Progres ${o.prog}%"><i style="width:${o.prog}%"></i></div><button class="go" data-c="buka">Buka project</button></div></div>`;
  if(calm)return;const c=D.querySelector('.ci'),t=D.querySelector('.ct');if(arah){c.animate([{transform:`translateX(${arah*22}%)`,opacity:.3},{transform:'none',opacity:1}],{duration:360,easing:EZ});t.animate([{transform:`translateX(${arah*50}px)`,opacity:0},{transform:'none',opacity:1}],{duration:420,easing:EZ})}else t.animate([{transform:'translateY(30px)',opacity:0},{transform:'none',opacity:1}],{duration:520,delay:200,easing:EZ,fill:'backwards'});
  c.firstElementChild.animate([{transform:'none'},{transform:'scale(1.07)'}],{duration:6400,fill:'forwards'});jam=D.querySelectorAll('.cb b')[i].animate([{width:'0%'},{width:'100%'}],{duration:6000,fill:'forwards'});jam.onfinish=()=>D.open&&pindahC(1)}
function pindahC(n){if(tutupan)return;if(i+n<0)return gambarC(0);if(i+n>=l.length)return tutupC();i+=n;gambarC(n)}
function tutupC(){if(tutupan||!D.open)return;tutupan=true;jam?.cancel();const e=ubin(l[i].id);if(calm||!e)return D.close();e.scrollIntoView({block:'nearest',inline:'nearest'});D.animate([{clipPath:'inset(0 round 0px)',opacity:1},{clipPath:bingkaiC(e.querySelector('.th')),opacity:1,offset:.85},{clipPath:bingkaiC(e.querySelector('.th')),opacity:0}],{duration:400,easing:LY,fill:'forwards'}).finished.then(a=>{D.close();a.cancel()})}
function bukaC(){const n=l[i].id;tutupan=true;jam?.cancel();D.close();bukaKartu(n)}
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
const menu=on=>{if(on)lencana();$('menu').classList.toggle('off',!on);$('menu').inert=!on;$('av').setAttribute('aria-expanded',on)};
$('av').onclick=()=>menu($('menu').classList.contains('off'));addEventListener('pointerdown',e=>{if(aktif()&&!e.target.closest?.('#menu,#av'))menu(false)});addEventListener('keydown',e=>{if(aktif()&&e.key==='Escape'&&!$('menu').inert){menu(false);$('av').focus()}});
/* Jumlah notifikasi yang belum dibaca dihitung oleh kode asli, di sini hanya ditampilkan */
function lencana(){const b=document.getElementById('bell-count'),n=b&&!b.classList.contains('hidden')?b.textContent:'';$('kn').innerHTML=`Notifikasi${n?`<b>${esc(n)}</b>`:''}`;$('av').classList.toggle('ada',!!n);$('av').setAttribute('aria-label',n?'Menu, ada yang baru':'Menu')}
for(const b of $('menu').querySelectorAll('[data-lama]'))b.onclick=()=>lama(b.dataset.lama);
$('kn').onclick=()=>lama('daily',()=>setTimeout(()=>document.getElementById('bell-btn').click()));
$('stt').onclick=()=>refreshNow();$('ulang').onclick=()=>ke('sambut');$('keluar').onclick=()=>{menu(false);logout()};
document.addEventListener('click',e=>{if(aktif()&&S.pg==='sambut'&&masuk&&!nutup&&!e.target.closest('button,dialog,#login'))ke('ingat')});

/* ---------- waktu dan pergantian hari ---------- */
const waktu=()=>{document.documentElement.dataset.w=WAKTU[w]};
let sentuh=Date.now();for(const n of['pointerdown','pointermove','keydown'])addEventListener(n,()=>{cekHari();sentuh=Date.now()},{passive:true,capture:true});
/* Hari baru: task rutin dibuat saat itu juga, sambutan menunggu sampai ditinggal 30 menit supaya yang lembur tidak terpotong */
function cekHari(){const n=kini();if(n!==w){w=n;waktu()}if(!masuk||!currentUser)return;const h=getTodayISO();
  if(selectedDate<h&&S.pg!=='lama'){selectedDate=h;generateRoutinesForDate(h,true);segarkan()}
  if(h!==HARI&&!nutup&&aktif()&&Date.now()-sentuh>18e5){HARI=h;for(const d of C.querySelectorAll('dialog[open]'))d.close();simpanS();ke('sambut',true);dariBawah();grow()}}
setInterval(()=>{cekHari();if(masuk&&aktif())lencana()},30000);document.addEventListener('visibilitychange',()=>document.hidden||cekHari());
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
const pusat=e=>{const r=e.getBoundingClientRect();return `${r.x+r.width/2}px ${r.y+r.height/2}px`},app=on=>{for(const x of[C.querySelector('main'),$('av'),$('hit')])x.inert=!on;menu(false);document.body.style.overflowY=on?'':'hidden'};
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
function siap(){masuk=true;NAMA=currentUser.name;HARI=selectedDate=getTodayISO();let d=null;try{d=JSON.parse(localStorage.getItem('taskhub-cozy'))}catch{}const sama=d?.h===HARI&&d.u===aku();S.cer=d?.u===aku()&&d.cer||{};Object.assign(S,{fl:'semua',pilih:[],buat:[]});buka='';$('list').innerHTML='';$('av').textContent=(NAMA[0]||'?').toUpperCase();simpanS();lencana();return sama}
/* tab '' = layar masuk lama (mode tamu, akun pertama) */
function lama(tab,f){menu(false);for(const d of C.querySelectorAll('dialog[open]'))d.close();document.body.style.overflowY='';S.pg=currentUser?'lama':S.pg;gaya(false);document.getElementById('ke-cozy').textContent=currentUser?'Task hari ini':'Kembali';if(currentUser){renderAll();switchTab(tab||'daily')}f?.();riwayat()}
function kembali(){document.querySelectorAll('body>.modal-backdrop').forEach(m=>m.classList.add('hidden'));gaya(true);tandai();if(!currentUser||!masuk)return app(false);if(activeTab!=='daily')switchTab('daily');selectedDate=getTodayISO();S.pg='task';app(true);ke('task',true);riwayat()}
document.getElementById('ke-cozy').onclick=kembali;
function bukaKartu(id){const c=appState.wfCards.find(c=>c.id===id);if(c)lama('workflow',()=>openCardModal(c))}
/* Data dari anggota lain masuk lewat sini tanpa mengganggu yang sedang diketik */
function segarkan(){if(!masuk||!aktif()||!currentUser)return;lencana();NAMA=currentUser.name;
  if(S.pg==='task'){urgent();if(timL!==kunciTim()&&!$('tim').contains(document.activeElement))isiTim();daftar();for(const o of TAMPIL())TL(o).forEach(isiBaris)}
  if(S.pg==='rencana')rencana();if(S.pg==='ingat'&&$('awan').dataset.k!==URG().map(o=>o.id).join())awan()}
{const a={enterApp,logout,renderAll,showToast,showReminder,setSyncStatus};
window.enterApp=function(){a.enterApp();if(loginCozy)return;const sama=siap();gaya(true);$('login').classList.add('off');app(true);ke(sama?'task':'sambut',true);if(!sama)dariBawah(200);grow()};
window.logout=function(){a.logout();if(currentUser)return;masuk=false;gaya(true);app(false);for(const d of C.querySelectorAll('dialog[open]'))d.close();$('login').classList.remove('off');if(!calm)$('login').animate([{opacity:0},{opacity:1}],{duration:350});S.pg='sambut';$('polos').classList.remove('on');for(const x of PG)$(x).hidden=x!=='sambut';tandai()};
window.renderAll=function(){a.renderAll();segarkan()};
window.showToast=function(m,ms){if(!aktif())return a.showToast(m,ms);if(!diamT)toast(String(m).replace(/\s*(?:[\p{Extended_Pictographic}\u2190-\u21ff]\ufe0f?)+\s*$/u,''))};
window.showReminder=function(r){a.showReminder(r);if(!aktif()||!masuk)return;hideReminder();const t=ucap(r.greeting==='siang'?'istirahat':'pulang');toast(t,()=>{if(aktif()&&S.pg!=='lama')laporan()},'Buka laporan');if(S.pg==='task')omong('kata',t);L?.aksi('senang','hai',3200,{you:1})};
window.setSyncStatus=function(t,k){a.setSyncStatus(t,k);$('stt').firstChild.textContent=String(t).replace(/^[^\p{L}]+/u,'');$('stt').classList.toggle('x',k==='error')}}

/* ---------- tombol kembali (HP dan browser): mundur satu lapis. Semua berujung di halaman task ---------- */
let riwayat=()=>{};
{let dalam=history.state?.d|0,tunggu=false,mau=0,tm;
const bukaan=()=>[...document.querySelectorAll('.modal-backdrop:not(.hidden),.w2-ov,.fv-ov')].filter(e=>e.getClientRects().length);
const lapis=()=>!masuk?0:S.pg==='lama'?1:({sambut:1,ingat:2,rencana:URG().length?3:2,usai:1}[S.pg]||0)+!!C.querySelector('dialog[open]')+!$('menu').inert+!!PLH;
const mundur=()=>{if(S.pg==='lama'){const n=bukaan().length;if(n){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));if(bukaan().length<n)return}return kembali()}
  if(PLH)return tutupPil(true);const d=C.querySelector('dialog[open]');if(d)return d.dispatchEvent(new Event('cancel',{cancelable:true}));if(!$('menu').inert)return menu(false);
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
