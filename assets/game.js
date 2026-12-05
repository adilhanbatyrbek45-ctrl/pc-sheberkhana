/* ПК Шеберхана — ойын логикасы */
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money = n => Math.round(n).toLocaleString('ru-RU').replace(/,/g,' ')+' ₸';
const shuffle = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random()*a.length)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Сақтау ---------- */
const KEY = 'pc-sheberkhana-v1';
let P = {stars:{}, rep:{}, cash:0, q:{}, cls:{}, codex:{}, mis:[], best:0};
try{ const r = localStorage.getItem(KEY); if(r) P = Object.assign(P, JSON.parse(r)); }catch(e){}
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(P)); }catch(e){} };
const totalStars = () => Object.values(P.stars).reduce((a,b) => a+b, 0) + Object.keys(P.rep).length;
const RANKS = [[0,'Шәкірт'],[4,'Шебердің көмекшісі'],[12,'Шебер'],[24,'Бас шебер'],[40,'Ұста']];
const rankName = () => RANKS.filter(r => totalStars() >= r[0]).pop()[1];

/* ---------- Анықтамалар ---------- */
const PART = id => PARTS.find(p => p.id === id) || PERIPH.find(p => p.id === id);
const ICON = {board:'🟩',cpu:'🧠',cooler:'🌀',ram:'📏',gpu:'🎞️',psu:'⚡',hdd:'💽',ssd:'🟦',optical:'📀',sound:'🔊',eth:'🔗',wifi:'📶',fan:'🌬️',
  monitor:'🖥️',keyboard:'⌨️',mouse:'🖱️',speakers:'🔈',headphones:'🎧',mic:'🎙️',webcam:'📷',scanner:'📠',printer:'🖨️',plotter:'📐',joystick:'🕹️',wheel:'🏎️',modem:'📞',router:'📡',flash:'🔑',cmos:'🔋'};
const TAGS = {board:['board','chipset','bus','slots'], cpu:['cpu','coproc'], cooler:['cooler'], ram:['ram','memory','cache'], gpu:['gpu','vram'], psu:['psu'],
  hdd:['hdd','memory'], ssd:['ssd','memory'], optical:['optical','floppy'], sound:['sound','slots'], eth:['net','ports'], wifi:['net','ports'], fan:['cooler','psu'],
  monitor:['monitor','types'], per:['periph','basic'], flash:['flash','floppy'], post:['bios','rom','cmos'], case:['case','basic','types']};
const VRAM_OF_TIER = {1:2, 2:6, 3:8, 4:16};
const CORES_OF_TIER = {3:6, 4:8};

/* ---------- Экрандар ---------- */
function show(id){
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  window.scrollTo(0,0);
  heroSpin(id === 'home');
  if(id === 'home') renderHome();
  if(id === 'orders') renderOrders();
  if(id === 'repairs') renderRepairs();
  if(id === 'codex') renderCodex();
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if(g) show(g.dataset.go); });

/* ---------- Тост, модаль, дыбыс ---------- */
function toast(msg, kind){
  const t = $('#toast'); t.innerHTML = msg; t.className = 'toast on '+(kind || '');
  clearTimeout(t._t); t._t = setTimeout(() => t.className = 'toast', kind === 'bad' ? 4200 : 2800);
}
function modal(html, opts){
  $('#sheet').innerHTML = html; $('#modal').classList.add('on');
  modal.onclose = opts && opts.onclose;
  const f = $('#sheet').querySelector('.opt, .btn.primary, .btn.mint, .btn'); if(f) setTimeout(() => f.focus({preventScroll:true}), 30);
}
function closeModal(){ $('#modal').classList.remove('on'); const c = modal.onclose; modal.onclose = null; if(c) c(); }
$('#modal').addEventListener('click', e => { if(e.target.id === 'modal' && !modal.locked) closeModal(); });
let AC = null;
function beep(f, d, type){
  try{
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.value = f; g.gain.value = .045;
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + (d || .12));
  }catch(e){}
}

/* ---------- Сұрақтар ---------- */
let QA = null; /* ағымдағы сұрақ */
function chooseQ(tags, avoid){
  const pool = QUESTIONS.filter(q => tags.includes(q.t) && !(avoid && avoid.has(q.id)));
  if(!pool.length) return null;
  const fresh = pool.filter(q => P.q[q.id] !== 'r');
  return pick(fresh.length ? fresh : pool);
}
function askQ(q, title, cb){
  if(!q){ cb && cb(null); return; }
  const opts = shuffle(q.a);
  QA = {q, cb, done:false};
  modal('<span class="eyebrow">'+esc(title || 'Шебердің сұрағы')+'</span><h3>'+esc(q.q)+'</h3>'
    + '<div class="opts">'+opts.map((o,i) => '<button class="opt" data-t="'+esc(o)+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>').join('')+'</div>'
    + '<div class="fb" id="qFb"></div><div class="row2"><button class="btn primary hidden" id="qNext">Жалғастыру</button></div>');
  modal.locked = true;
  $$('#sheet .opt').forEach(b => b.onclick = () => answerQ(b.dataset.t));
}
function answerQ(t){
  if(!QA || QA.done) return; QA.done = true;
  const q = QA.q, ok = t === q.a[0];
  P.q[q.id] = ok ? 'r' : 'w';
  if(ok) P.mis = P.mis.filter(x => x !== q.id); else if(!P.mis.includes(q.id)) P.mis.push(q.id);
  save();
  $$('#sheet .opt').forEach(b => { b.disabled = true; if(b.dataset.t === q.a[0]) b.classList.add('right'); else if(b.dataset.t === t) b.classList.add('wrong'); });
  const fb = $('#qFb'); fb.className = 'fb on'+(ok ? '' : ' bad');
  fb.innerHTML = '<b>'+(ok ? pick(['Дұрыс!','Тамаша!','Нақты!','Шебер жауап!']) : 'Дұрыс жауап: '+esc(q.a[0]))+'</b>'+esc(q.e || '');
  beep(ok ? 880 : 220, .1, 'sine');
  const n = $('#qNext'); n.classList.remove('hidden'); n.focus({preventScroll:true});
  n.onclick = () => { modal.locked = false; const cb = QA.cb; QA = null; closeModal(); cb && cb(ok); };
}
document.addEventListener('keydown', e => {
  if($('#modal').classList.contains('on')){
    if(QA && !QA.done && /^[1-4]$/.test(e.key)){ const b = $$('#sheet .opt')[+e.key-1]; if(b) b.click(); }
    else if(e.key === 'Escape' && !modal.locked) closeModal();
    return;
  }
  if(e.key === 'Escape' && S && S.pick) cancelPick();
});

/* ---------- Басты бет ---------- */
let heroCam = null, heroRAF = 0;
function buildHero(){
  const st = $('#heroStage'), w = st.querySelector('.world');
  w.innerHTML = '';
  X3.buildCase(w, {open:false});
  const demo = {board:'mb-a5', cpu:'cpu-a8', cooler:'cool-tower', ram1:'ram-5-16', ram2:'ram-5-16', ram3:'ram-5-16', ram4:'ram-5-16', x16:'gpu-3', x1:'net-wifi', pci1:'snd', psu:'psu-850', bay525:'odd-rw', bay35a:'hdd-4', bay25:'ssd-1t', fanF:'fan', fanR:'fan'};
  Object.keys(demo).forEach(s => w.appendChild(X3.mesh(PART(demo[s]), s)));
  heroCam = X3.camera(st, {rx:-12, ry:24, z:fitZ(st, 640, 600)});
}
function fitZ(stage, w, h){ const r = stage.getBoundingClientRect(); return Math.max(.4, Math.min(1.3, Math.min(r.width/w, r.height/h))); }
function heroSpin(on){
  cancelAnimationFrame(heroRAF);
  if(!on || reduce) return;
  let t0 = performance.now();
  const loop = t => { if(!heroCam) return; if(!$('#heroStage').classList.contains('dragging')) heroCam.set({ry:24 + Math.sin((t - t0)/4200)*40}); heroRAF = requestAnimationFrame(loop); };
  heroRAF = requestAnimationFrame(loop);
}
function renderHome(){
  if(!heroCam) buildHero(); else heroCam.set({z:fitZ($('#heroStage'), 640, 600)});
  const done = ORDERS.filter(o => P.stars[o.id]).length;
  $('#mOrdersS').textContent = done+' / '+ORDERS.length;
  $('#mRepairS').textContent = Object.keys(P.rep).length+' / '+REPAIRS.length;
  $('#mCodexS').textContent = Object.keys(P.codex).length+' / '+CODEX.length;
  $('#mQuizS').textContent = P.best ? 'үздік '+P.best+'/15' : QUESTIONS.length+' сұрақ';
  $('#homeStats').innerHTML = '<span class="chip">🏅 <b>'+rankName()+'</b></span><span class="chip">★ <b>'+totalStars()+'</b></span><span class="chip">Касса <b>'+money(P.cash)+'</b></span>';
}
$('#mOrders').onclick = () => show('orders');
$('#mRepair').onclick = () => show('repairs');
$('#mCodex').onclick = () => show('codex');
$('#mQuiz').onclick = () => startQuiz();
$('#mFree').onclick = () => startWork({mode:'free'});

/* ---------- Тапсырыстар тақтасы ---------- */
const starsHTML = n => '<span class="stars">'+[0,1,2].map(i => i < n ? '★' : '<span class="off">★</span>').join('')+'</span>';
function orderOpen(i){ return i === 0 || P.stars[ORDERS[i-1].id] > 0; }
function renderOrders(){
  $('#rankChip').innerHTML = '🏅 '+rankName()+' · ★ '+totalStars();
  const rOpen = P.stars.o1 > 0;
  $('#orderList').innerHTML = '<button class="ticket rnd'+(rOpen ? '' : ' locked')+'" id="rndTicket"><span class="av">🎲</span><span><h3>Кездейсоқ тапсырыс</h3><span class="who">шексіз · әр жолы жаңа клиент</span><span class="tags"><span class="tag">'+(P.rnd || 0)+' орындалды</span></span></span><span class="stub"><span>КЕЗЕК</span><b>∞</b></span></button>' + ORDERS.map((o,i) => {
    const open = orderOpen(i), st = P.stars[o.id] || 0;
    return '<button class="ticket'+(open ? '' : ' locked')+'" data-o="'+i+'"'+(open ? '' : ' aria-disabled="true"')+'>'
      + '<span class="av">'+(open ? o.av : '🔒')+'</span>'
      + '<span><h3>'+esc(o.title)+'</h3><span class="who">'+esc(o.client)+' · '+esc(o.role)+'</span>'
      + '<span class="tags">'+o.tags.map(t => '<span class="tag'+(/Шектеулі|Тұзақ/.test(t) ? ' amber' : /шексіз/i.test(t) ? ' coral' : '')+'">'+esc(t)+'</span>').join('')+'</span></span>'
      + '<span class="stub"><span>БЮДЖЕТ</span><b>'+(o.budget/1000)+'K</b>'+starsHTML(st)+'</span>'
      + '<span class="num">№'+String(i+1).padStart(2,'0')+'</span></button>';
  }).join('');
  $('#rndTicket').onclick = () => { if(!rOpen){ toast('Алдымен №01 тапсырысты орында'); return; } startWork({mode:'order', order:randomOrder()}); };
  $$('#orderList .ticket[data-o]').forEach(b => b.onclick = () => {
    const i = +b.dataset.o; if(!orderOpen(i)){ toast('Алдымен алдыңғы тапсырысты орында'); return; }
    startWork({mode:'order', order:ORDERS[i]});
  });
}

/* ---------- Жұмыс сессиясы ---------- */
let S = null, cam = null, deskCam = null;
const stage = $('#stage');
function startWork(cfg){
  $('#toast').className = 'toast';
  S = Object.assign({parts:{}, periph:{}, asked:new Set(), seenQ:new Set(), qr:0, qw:0, slotErr:0, pick:null, tries:{}, tab:'core', view:null, fresh:null}, cfg);
  if(S.mode === 'repair') setupRepair();
  show('work');
  if(!cam){ cam = X3.camera(stage, {rx:-14, ry:-30, z:1}); }
  S.camCase = {rx:-12, ry:24, z:fitZ(stage, 700, 700)};
  S.camDesk = {rx:-14, ry:8, z:fitZ(stage, 1200, 760)};
  setView('case', true);
  renderCase(); renderDesk(); renderPanel();
  const glass = $('#caseGlass');
  if(glass){ setTimeout(() => glass.classList.add('open'), 350); }
  if(S.mode === 'order' && !P.codex.case){ unlock('case'); }
  if(S.mode === 'order' && S.order.tutorial && !P.stars[S.order.id]) setTimeout(() => toast('Бастау: «Негізгі» бөлімінен <b>аналық тақшаны</b> таңда да, 3D-де жыпылықтаған орынды бас.', 'good'), 900);
}
function setView(v, instant){
  if(S.view === 'case') S.camCase = Object.assign({}, cam.st); else if(S.view === 'desk') S.camDesk = Object.assign({}, cam.st);
  S.view = v;
  $('#caseWorld').classList.toggle('hidden', v !== 'case');
  $('#deskWorld').classList.toggle('hidden', v !== 'desk');
  $('#vCase').setAttribute('aria-pressed', v === 'case'); $('#vDesk').setAttribute('aria-pressed', v === 'desk');
  cam.set(v === 'case' ? S.camCase : S.camDesk);
  $('#hintChip').textContent = v === 'case' ? 'Сүйреп бұр · ұяны бас' : 'Үстел: сыртқы құрылғылар';
}
$('#vCase').onclick = () => setView('case');
$('#vDesk').onclick = () => { cancelPick(); setView('desk'); };
$('#rotL').onclick = () => cam.rot(-30);
$('#rotR').onclick = () => cam.rot(30);
$('#zIn').onclick = () => cam.zoom(1.15);
$('#zOut').onclick = () => cam.zoom(.87);
$('#wBack').onclick = () => {
  const go = () => show(S.mode === 'repair' ? 'repairs' : S.mode === 'free' ? 'home' : 'orders');
  if(Object.keys(S.parts).length && S.mode !== 'repair' && !S.finished){
    modal('<h3>Шеберханадан шығасың ба?</h3><p class="muted">Жинаған бөлшектер сақталмайды.</p><div class="row2"><button class="btn" id="mNo">Қалу</button><button class="btn primary" id="mYes">Шығу</button></div>');
    $('#mNo').onclick = closeModal; $('#mYes').onclick = () => { closeModal(); go(); };
  } else go();
};
window.addEventListener('resize', () => { if(S && $('#work').classList.contains('on')){ cam.set({z:S.view === 'case' ? fitZ(stage, 700, 700) : fitZ(stage, 1200, 760)}); } if($('#home').classList.contains('on') && heroCam) heroCam.set({z:fitZ($('#heroStage'), 640, 600)}); });

/* ---------- Жиынтық ---------- */
function build(parts, periph){
  parts = parts || S.parts; periph = periph || S.periph;
  const b = {ram:[], hdd:[], ssd:[], cards:{}, fans:0, cost:0, w:0, per:new Set(), monitor:null};
  Object.entries(parts).forEach(([slot,id]) => {
    const p = PART(id); b.cost += p.price; b.w += p.w || 0;
    switch(p.kind){
      case 'ram': b.ram.push(p); break;
      case 'hdd': b.hdd.push(p); break;
      case 'ssd': b.ssd.push(p); break;
      case 'sound': case 'eth': case 'wifi': b.cards[p.kind] = p; break;
      case 'fan': b.fans++; break;
      default: b[p.kind] = p;
    }
  });
  Object.values(periph).forEach(id => { const p = PART(id); b.cost += p.price; b.per.add(p.type); if(p.type === 'monitor') b.monitor = p; });
  b.ramGB = b.ram.reduce((a,p) => a+p.gb, 0);
  b.diskGB = b.hdd.concat(b.ssd).reduce((a,p) => a+p.gb, 0);
  b.hddGB = b.hdd.reduce((a,p) => a+p.gb, 0);
  b.need = Math.round(b.w*1.25);
  return b;
}
function balance(b){
  if(!b.cpu) return {ok:false, why:'Процессор жоқ'};
  const ct = Math.min(b.cpu.tier, 4);
  if(b.gpu && Math.abs(ct - b.gpu.tier) >= 2) return {ok:false, why: ct < b.gpu.tier ? 'Процессор бейнекартаға тым әлсіз: бейнекарта деректерді күтіп тұрады' : 'Бейнекарта процессорға тым әлсіз: процессор мүмкіндігі босқа кетеді'};
  if(b.gpu && b.gpu.tier >= 3 && b.ramGB < 16) return {ok:false, why:'Қуатты бейнекартаға жедел жад аз (16 ГБ-тан кем)'};
  if(ct >= 4 && b.ramGB < 16) return {ok:false, why:'Қуатты процессорға жедел жад аз (16 ГБ-тан кем)'};
  return {ok:true};
}
/* POST: BIOS тексерісі. full=true — сыртқы құрылғыларды да тексереді */
function postCheck(b, full){
  const L = [], F = (title, text, codex, sound) => ({title, text, codex, sound});
  let fatal = null;
  const line = (t, s) => L.push({t, s});
  if(!b.psu){ fatal = F('Компьютер қосылмады','Қуат блогы жоқ: ешбір құрылғы электр энергиясын алмайды. Қуат блогы компьютерді белгілі кернеудегі энергиямен жабдықтайды.','psu'); return {L, fatal}; }
  line('Қуат блогы: '+b.psu.watt+' Вт','ok');
  if(!b.board){ fatal = F('Компьютер қосылмады','Аналық тақша жоқ: құрылғыларды байланыстыратын басты микросызба орнатылмаған.','board'); return {L, fatal}; }
  line('Аналық тақша: сокет '+b.board.socket+', '+b.board.ram,'ok');
  if(!b.cpu){ fatal = F('CPU табылмады','Процессор орнатылмаған. Процессор — компьютердің «миы», онсыз бірде-бір команда орындалмайды.','cpu','beep'); return {L, fatal}; }
  line('Процессор: '+b.cpu.cores+' ядро, '+String(b.cpu.ghz).replace('.',',')+' ГГц','ok');
  if(!b.cooler){ fatal = F('Процессор қызып кетті!','Кулер жоқ: процессор бірнеше секундта 100 °C-қа дейін қызды, қорғаныс компьютерді өшірді. Кулер — процессорды салқындататын арнайы желдеткіш.','cooler'); return {L, fatal}; }
  if(b.cooler.cap < b.cpu.w){ line('Кулер: '+b.cooler.cap+' Вт < процессор '+b.cpu.w+' Вт','er'); fatal = F('Процессор қызып кетті!','Кулер әлсіз: ол '+b.cooler.cap+' Вт-қа дейін салқындатады, ал процессор '+b.cpu.w+' Вт жылу шығарады. Қуатты процессорға мұнара кулер керек.','cooler'); return {L, fatal}; }
  line('Кулер: '+b.cooler.name.toLowerCase()+', CPU '+(38 + Math.round(b.cpu.w/b.cooler.cap*30))+' °C','ok');
  if(!b.ramGB){ fatal = F('Жедел жад табылмады','POST өтпеді: жедел жад жоқ. Аналық тақша ұзын дыбыстық сигнал береді. Процессор деректерді тек жедел жадтан алады.','ram','beep'); return {L, fatal}; }
  line('Жедел жад: '+b.ramGB+' ГБ '+b.board.ram,'ok');
  if(b.gpu) line('Бейнекарта: '+b.gpu.vram+' ГБ VRAM','ok');
  else if(b.cpu.igpu) line('Бейне: процессордың кіріктірілген графикасы','ok');
  else { fatal = F('Сурет жоқ','Процессорда кіріктірілген графика жоқ, ал бейнекарта орнатылмаған. Графикалық ақпаратты мониторға шығаратын құрылғы жоқ.','gpu','beep'); return {L, fatal}; }
  if(b.psu.watt < b.need){ line('Қуат: керек '+b.need+' Вт > блок '+b.psu.watt+' Вт','er'); fatal = F('Жүктеме кезінде өшіп қалды','Қуат жетпейді: құрылғылар шамамен '+b.w+' Вт тұтынады, қорымен '+b.need+' Вт керек, ал блок '+b.psu.watt+' Вт қана береді.','psu'); return {L, fatal}; }
  line('Қуат қоры: '+b.need+' / '+b.psu.watt+' Вт','ok');
  if(!b.hdd.length && !b.ssd.length){ fatal = F('Boot device not found','Жүктелетін диск табылмады: операциялық жүйені сақтайтын қатқыл диск немесе SSD жоқ. BIOS құрылғыларды тексерген соң ОЖ-ны дискіден жүктейді.','hdd'); return {L, fatal}; }
  line('Диск: '+b.hdd.concat(b.ssd).map(d => d.kind.toUpperCase()+' '+(d.gb >= 1000 ? d.gb/1000+' ТБ' : d.gb+' ГБ')).join(', '),'ok');
  if(b.optical) line('Дискжетек: '+(b.optical.rw ? 'DVD-RW' : 'DVD-ROM'),'ok');
  Object.values(b.cards).forEach(c => line(c.name,'ok'));
  if(b.w > 330 && b.fans === 0) line('Ескерту: корпус ішінде ыстық — желдеткіш қос','wr');
  if(full){
    if(!b.monitor){ fatal = F('Экран жоқ','Компьютер жұмыс істеп тұр, бірақ монитор қосылмаған — ақпаратты көретін шығару құрылғысы жоқ.','monitor'); return {L, fatal}; }
    line('Монитор: '+b.monitor.inch+'″','ok');
    if(!b.per.has('keyboard')) line('Keyboard not detected — пернетақта қосылмаған','wr');
  }
  return {L, fatal};
}
const sysReady = b => !postCheck(b, false).fatal;

/* ---------- Талаптар ---------- */
function reqLines(o, b){
  const L = [], has = t => b.per.has(t);
  const perName = t => (PERIPH.find(p => p.type === t) || {name:t}).name.replace(/ \d+ ГБ$/,'');
  (o.reqs || []).forEach(([k, v]) => {
    switch(k){
      case 'basic':
        L.push({t:'Жүйелік блок жұмысқа дайын', ok:sysReady(b)});
        L.push({t:'Монитор', ok:!!b.monitor}); L.push({t:'Пернетақта', ok:has('keyboard')}); L.push({t:'Тінтуір', ok:has('mouse')}); break;
      case 'onlyBasic': L.push({t:'Артық ештеңе жоқ (тек базалық конфигурация)', ok:!b.gpu && !b.optical && !Object.keys(b.cards).length && [...b.per].every(t => ['monitor','keyboard','mouse'].includes(t))}); break;
      case 'ram': L.push({t:'Жедел жад ≥ '+v+' ГБ', ok:b.ramGB >= v}); break;
      case 'card': L.push({t:v === 'eth' ? 'Ethernet желілік тақша (кабель)' : v === 'wifi' ? 'Wi‑Fi желілік тақша' : 'Дыбыс картасы', ok:!!b.cards[v]}); break;
      case 'per': L.push({t:perName(v), ok:has(v)}); break;
      case 'monitorMin': L.push({t:'Монитор ≥ '+v+'″', ok:!!b.monitor && b.monitor.inch >= v}); break;
      case 'gpu': L.push({t:v === 1 ? 'Бөлек бейнекарта' : 'Бейнекарта (бейнежады ≥ '+VRAM_OF_TIER[v]+' ГБ)', ok:!!b.gpu && b.gpu.tier >= v}); break;
      case 'cpuTier': L.push({t:'Қуатты процессор (≥ '+CORES_OF_TIER[v]+' ядро)', ok:!!b.cpu && b.cpu.tier >= v}); break;
      case 'cores': L.push({t:'Процессор ≥ '+v+' ядро', ok:!!b.cpu && b.cpu.cores >= v}); break;
      case 'ssd': L.push({t:'SSD диск', ok:b.ssd.length > 0}); break;
      case 'hdd': L.push({t:'HDD қатқыл диск', ok:b.hdd.length > 0}); break;
      case 'storage': L.push({t:'Дискілердің жалпы көлемі ≥ '+(v/1000)+' ТБ', ok:b.diskGB >= v}); break;
      case 'hddGB': L.push({t:'HDD ≥ '+(v/1000)+' ТБ', ok:b.hddGB >= v}); break;
      case 'optical': L.push({t:'CD/DVD дискжетек', ok:!!b.optical}); break;
      case 'opticalRW': L.push({t:'Дискіге жаза алатын дискжетек', ok:!!b.optical && b.optical.rw}); break;
      case 'net': L.push({t:'Желілік тақша (Ethernet не Wi‑Fi)', ok:!!(b.cards.eth || b.cards.wifi)}); break;
      case 'fans': L.push({t:'Корпус желдеткіштері ≥ '+v, ok:b.fans >= v}); break;
      case 'balanced': L.push({t:'Теңгерілген конфигурация', ok:balance(b).ok}); break;
    }
  });
  return L;
}

/* ---------- 3D: корпус ---------- */
function slotsAvail(){
  const b = build(), ids = ['board','psu','bay525','bay35a','bay35b','bay25','fanF','fanR'];
  if(b.board){
    ids.push('cpu','x16','x1','pci1','pci2','ram1','ram2');
    if(b.board.ramSlots === 4) ids.push('ram3','ram4');
    if(b.cpu) ids.push('cooler');
  }
  return ids;
}
function renderCase(){
  const w = $('#caseWorld'); w.innerHTML = '';
  const g = X3.buildCase(w, {open:true}); g.id = 'caseGlass'; g.classList.remove('open');
  if(S.glassOpen) g.classList.add('open');
  S.glassOpen = true;
  /* Ұялар */
  slotsAvail().forEach(id => { if(!S.parts[id]) w.appendChild(X3.hotspot(id)); });
  /* Бөлшектер: алдымен тақша */
  const order = Object.keys(S.parts).sort((a,b) => (a === 'board' ? -1 : b === 'board' ? 1 : 0));
  order.forEach(slot => {
    const m = X3.mesh(PART(S.parts[slot]), slot);
    if(S.fresh === slot && !reduce) m.classList.add('enter');
    if(S.mode === 'repair'){
      if(S.rep.fault === 'gpu' && slot === 'x16' && !S.fixed) m.classList.add('loose');
      if(S.rep.fault === 'cooler' && slot === 'cooler' && !S.fixed) m.classList.add('dead');
    }
    w.appendChild(m);
  });
  if(S.parts.board) w.appendChild(X3.cmosMesh());
  S.fresh = null;
  stage.classList.toggle('repairing', S.mode === 'repair' && S.rstep === 1);
  if(S.mode === 'repair' && S.rep.fault === 'ram' && !build().ram.length) $$('#caseWorld .hs').forEach(h => { if(/^ram/.test(h.dataset.slot)) h.classList.add('rep'); });
}
stage.addEventListener('click', e => {
  if(!S) return;
  const hs = e.target.closest('.hs'), part = e.target.closest('.part');
  if(S.mode === 'repair' && S.rstep === 1){
    if(hs && /^ram/.test(hs.dataset.slot)) return repairPick('ram', hs);
    if(part && part.dataset.slot) return repairPick(part.dataset.slot === 'cmos' ? 'cmos' : PART(S.parts[part.dataset.slot]) ? PART(S.parts[part.dataset.slot]).kind : null, part);
    return;
  }
  if(S.mode === 'repair') return;
  if(hs && S.pick) return tryInstall(S.pick, hs.dataset.slot, hs);
  if(hs && !S.pick){ toast('Алдымен оң жақтағы дүкеннен бөлшек таңда'); return; }
  if(part && part.dataset.slot && part.dataset.slot !== 'cmos' && S.parts[part.dataset.slot]) return partMenu(part.dataset.slot);
  if(part && part.dataset.slot === 'cmos') showCodex('cmos');
  if(part && part.dataset.per) return perMenu(part.dataset.per);
});

/* ---------- 3D: үстел ---------- */
function renderDesk(){
  const w = $('#deskWorld'); w.innerHTML = '';
  X3.buildDesk(w);
  const b = build();
  w.appendChild(X3.towerMesh(sysReady(b)));
  let mw = 0, top = -90;
  if(S.periph.monitor){ const p = PART(S.periph.monitor); const m = X3.periphMesh(p, {on:S.powered}); mw = Math.round(p.inch*13.5); top = +m.dataset.top; w.appendChild(m); }
  Object.entries(S.periph).forEach(([t,id]) => { if(t !== 'monitor') w.appendChild(X3.periphMesh(PART(id), {mw: mw || 260, top})); });
  if(S.freshPer && !reduce){ const m = w.querySelector('[data-per="'+S.freshPer+'"]'); if(m) m.classList.add('enter'); }
  S.freshPer = null;
}

/* ---------- Оң жақ панель ---------- */
function renderPanel(){
  if(S.mode === 'repair') return renderRepairPanel();
  const b = build(), o = S.order;
  /* Тақырып */
  let head = '';
  if(o){
    const over = b.cost > o.budget;
    head = '<div class="cl"><span class="av">'+o.av+'</span><div><h3>'+esc(o.title)+'</h3><span class="who">'+esc(o.client)+' · '+esc(o.role)+'</span></div></div>'
      + '<div class="budget"><div class="row'+(over ? ' over' : '')+'"><span>Жұмсалды</span><span><b>'+money(b.cost)+'</b> / '+money(o.budget)+'</span></div><div class="bar'+(over ? ' over' : '')+'"><i style="width:'+Math.min(100, b.cost/o.budget*100)+'%"></i></div></div>';
  } else {
    head = '<div class="cl"><span class="av">🛠️</span><div><h3>Еркін құрастыру</h3><span class="who">бюджетсіз · өз конфигурацияң</span></div></div>'
      + '<div class="budget"><div class="row"><span>Құны</span><span><b>'+money(b.cost)+'</b></span></div></div>';
  }
  $('#wHead').innerHTML = head;
  /* Дене */
  let body = '';
  if(o){
    body += '<p class="brief">'+esc(o.text)+'</p>';
    if(o.tip) body += '<p class="muted" style="font-size:13px;margin:-4px 0 12px">💡 '+esc(o.tip)+'</p>';
    const L = reqLines(o, b);
    body += '<div class="sec">Талаптар · '+L.filter(x => x.ok).length+'/'+L.length+'</div><ul class="reqs">'+L.map(x => '<li class="'+(x.ok ? 'ok' : '')+'">'+esc(x.t)+'</li>').join('')
      + '<li class="'+(b.cost <= o.budget ? 'ok' : 'bad')+'">Бюджеттен аспау</li></ul>';
  }
  body += '<div class="sec">Дүкен</div><div class="tabs" role="tablist">'+SHOP_TABS.map(t => '<button class="tab" role="tab" data-tab="'+t.id+'" aria-selected="'+(S.tab === t.id)+'">'+t.name+'</button>').join('')+'</div>';
  body += '<div class="items" id="shopItems">'+shopItems(b)+'</div>';
  body += '<div class="sec">Құрамы</div>'+invHTML(b);
  $('#wBody').innerHTML = body;
  $$('#wBody .tab').forEach(t => t.onclick = () => { S.tab = t.dataset.tab; renderPanel(); });
  $$('#shopItems .item').forEach(it => it.onclick = () => it.dataset.per ? addPeriph(it.dataset.per) : pickPart(it.dataset.id));
  $$('#wBody .inv [data-rm]').forEach(x => x.onclick = () => removeAt(x.dataset.rm));
  $$('#wBody .inv [data-rp]').forEach(x => x.onclick = () => removePer(x.dataset.rp));
  $('#wFoot').innerHTML = '<button class="btn primary power" id="powerBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.3 7.3a8 8 0 1 0 11.4 0"/></svg> Қосу</button>';
  $('#powerBtn').onclick = runPost;
}
function shopItems(b){
  const tab = SHOP_TABS.find(t => t.id === S.tab);
  if(tab.id === 'per'){
    return PERIPH.map(p => { const has = S.periph[p.type] === p.id;
      return '<button class="item'+(has ? ' have' : '')+'" data-per="'+p.id+'"><span class="ic">'+ICON[p.type]+'</span><span><b>'+esc(p.name)+'</b><small>'+esc(p.spec)+'</small></span><span class="pr">'+money(p.price)+(has ? '<small>қосылды ✓</small>' : '')+'</span></button>'; }).join('');
  }
  return PARTS.filter(p => tab.kinds.includes(p.kind)).map(p => {
    const n = Object.values(S.parts).filter(id => id === p.id).length;
    return '<button class="item'+(S.pick === p.id ? ' picked' : n ? ' have' : '')+'" data-id="'+p.id+'"><span class="ic">'+ICON[p.kind]+'</span><span><b>'+esc(p.name)+'</b><small>'+esc(p.spec)+'</small></span><span class="pr">'+money(p.price)+(n ? '<small>орнатылды'+(n > 1 ? ' ×'+n : '')+'</small>' : '')+'</span></button>';
  }).join('');
}
function invHTML(b){
  const rows = [];
  Object.entries(S.parts).forEach(([slot,id]) => { const p = PART(id); rows.push('<div class="row"><span>'+ICON[p.kind]+' '+esc(p.name)+'</span><small>'+money(p.price)+'</small><button data-rm="'+slot+'" aria-label="Шығару">✕</button></div>'); });
  Object.values(S.periph).forEach(id => { const p = PART(id); rows.push('<div class="row"><span>'+ICON[p.type]+' '+esc(p.name)+'</span><small>'+money(p.price)+'</small><button data-rp="'+p.type+'" aria-label="Алып тастау">✕</button></div>'); });
  return '<div class="inv">'+(rows.join('') || '<p class="muted" style="margin:0;font-size:14px">Әзірге бос. Корпус ашық — бастай бер!</p>')+'</div>'
    + (b.psu || b.w ? '<div class="watt"><span>Тұтыну ≈ '+b.w+' Вт (қорымен '+b.need+')</span><span>'+(b.psu ? 'Блок '+b.psu.watt+' Вт' : 'Қуат блогы жоқ')+'</span></div>' : '');
}

/* ---------- Бөлшек орнату ---------- */
function pickPart(id){
  const p = PART(id);
  if(S.pick === id){ cancelPick(); return; }
  setView('case');
  $('#toast').className = 'toast';
  S.pick = id;
  stage.classList.add('placing'); stage.classList.toggle('pickfan', p.kind === 'fan');
  $('#placingTxt').innerHTML = ICON[p.kind]+' <b>'+esc(p.name)+'</b> — 3D-де қай ұяға орнатасың?';
  $('#placingBar').classList.add('on');
  /* Оқыту: бірінші тапсырыста немесе 2 қатеден кейін дұрыс ұяны көрсету */
  if((S.order && S.order.tutorial) || (S.tries[id] || 0) >= 2) hintSlots(p);
  renderPanel();
}
function hintSlots(p){ $$('#caseWorld .hs').forEach(h => { if(KIND_SLOTS[p.kind].includes(X3.SLOTPOS[h.dataset.slot].type)) h.classList.add('hint'); }); }
function cancelPick(){
  if(!S) return;
  S.pick = null; stage.classList.remove('placing'); $('#placingBar').classList.remove('on');
  $$('#caseWorld .hs.hint').forEach(h => h.classList.remove('hint'));
  if($('#work').classList.contains('on')) renderPanel();
}
$('#placingCancel').onclick = cancelPick;
function slotError(hs, msg, p){
  S.slotErr++; S.tries[p.id] = (S.tries[p.id] || 0) + 1;
  if(hs){ hs.classList.add('bad'); setTimeout(() => hs.classList.remove('bad'), 500); }
  beep(160, .18); toast('✕ '+msg, 'bad');
  if(S.tries[p.id] >= 2) hintSlots(p);
}
function tryInstall(id, slot, hs){
  const p = PART(id), sp = X3.SLOTPOS[slot], b = build();
  if(S.parts[slot]){ toast('Бұл орын бос емес'); return; }
  if(!KIND_SLOTS[p.kind].includes(sp.type)){
    const right = KIND_SLOTS[p.kind].map(t => SLOTS[t].name).join(' немесе ');
    return slotError(hs, 'Бұл — <b>'+SLOTS[sp.type].name+'</b>. '+KIND_NAMES[p.kind]+' мұнда кірмейді.'+((S.tries[id] || 0) >= 1 ? ' Керегі: '+right+'.' : ''), p);
  }
  if(p.kind === 'cpu' && b.board.socket !== p.socket) return slotError(hs, 'Сокет сәйкес емес: процессор <b>'+p.socket+'</b>, ал тақшада <b>'+b.board.socket+'</b> сокеті. Процессор тек өз сокетіне кіреді.', p);
  if(p.kind === 'ram' && b.board.ram !== p.ram) return slotError(hs, 'Жад түрі сәйкес емес: планка <b>'+p.ram+'</b>, ал тақша <b>'+b.board.ram+'</b> жадын қабылдайды.', p);
  if(p.kind === 'board' && false) return;
  S.parts[slot] = id; S.fresh = slot;
  beep(660, .06, 'triangle');
  const kind = p.kind;
  (CODEX_OF[kind] || []).forEach(unlock);
  cancelPick();
  renderCase(); renderDesk(); renderPanel();
  if(!S.asked.has(kind) && S.mode !== 'free'){
    S.asked.add(kind);
    const q = chooseQ(TAGS[kind] || [], S.seenQ);
    if(q){ S.seenQ.add(q.id); setTimeout(() => askQ(q, KIND_NAMES[kind]+' орнатылды · сұрақ', ok => { ok ? S.qr++ : S.qw++; renderPanel(); }), 650); }
  }
}
function removeAt(slot){
  const p = PART(S.parts[slot]);
  if(p.kind === 'board' && X3.BOARD_SLOTS.some(s => S.parts[s])){ toast('Алдымен тақшадағы бөлшектерді шығар (процессор, жад, тақшалар)', 'bad'); return; }
  if(p.kind === 'cpu' && S.parts.cooler){ toast('Алдымен кулерді шығар — ол процессордың үстінде', 'bad'); return; }
  if(p.kind === 'board'){ /* жад ұялары 4-тен 2-ге азаюы мүмкін */ }
  delete S.parts[slot];
  renderCase(); renderDesk(); renderPanel();
}
function partMenu(slot){
  const p = PART(S.parts[slot]);
  const cx = (CODEX_OF[p.kind] || [])[0];
  modal('<span class="eyebrow">'+esc(X3.SLOTPOS[slot] ? SLOTS[X3.SLOTPOS[slot].type].name : '')+'</span><h3>'+ICON[p.kind]+' '+esc(p.name)+'</h3><p class="muted">'+esc(p.spec)+'</p>'
    + '<div class="row2">'+(cx ? '<button class="btn" id="pmC">Анықтамалық</button>' : '')+'<button class="btn" id="pmX">Шығару</button><button class="btn primary" id="pmOk">Жабу</button></div>');
  if(cx) $('#pmC').onclick = () => { closeModal(); showCodex(cx); };
  $('#pmX').onclick = () => { closeModal(); removeAt(slot); };
  $('#pmOk').onclick = closeModal;
}

/* ---------- Сыртқы құрылғылар ---------- */
function addPeriph(id){
  const p = PART(id);
  cancelPick();
  if(S.periph[p.type] === id){ setView('desk'); toast(p.name+' қосылған'); return; }
  const put = () => {
    S.periph[p.type] = id; S.freshPer = p.type;
    (CODEX_OF[p.type] || []).forEach(unlock);
    beep(600, .06, 'triangle');
    setView('desk'); renderDesk(); renderPanel();
    const tag = p.type === 'monitor' ? 'monitor' : 'per';
    if(!S.asked.has(tag) && S.mode !== 'free'){
      S.asked.add(tag);
      const q = chooseQ(TAGS[tag], S.seenQ);
      if(q){ S.seenQ.add(q.id); setTimeout(() => askQ(q, 'Сыртқы құрылғылар · сұрақ', ok => { ok ? S.qr++ : S.qw++; renderPanel(); }), 600); }
    }
  };
  if(P.cls[p.type] || p.type === 'monitor' && P.cls.monitor) return put();
  /* Топқа жіктеу */
  modal('<span class="eyebrow">Сыртқы құрылғылар · жіктеу</span><h3>'+esc(p.name)+' қай топқа жатады?</h3>'
    + '<div class="devPrev"><span class="ic">'+ICON[p.type]+'</span><span><b>'+esc(p.name)+'</b><br><small class="muted">'+esc(p.spec)+'</small></span></div>'
    + '<div class="opts">'+Object.entries(GROUPS).map(([k,v],i) => '<button class="opt" data-g="'+k+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(v)+'</span></button>').join('')+'</div><div class="fb" id="gFb"></div><div class="row2"><button class="btn primary hidden" id="gNext">Үстелге қою</button></div>');
  modal.locked = true;
  QA = {done:false, cls:true};
  $$('#sheet .opt').forEach(b => b.onclick = () => {
    if(QA.done) return; QA.done = true;
    const ok = b.dataset.g === p.grp;
    if(ok){ P.cls[p.type] = true; S.qr++; } else S.qw++;
    save();
    $$('#sheet .opt').forEach(x => { x.disabled = true; if(x.dataset.g === p.grp) x.classList.add('right'); else if(x === b) x.classList.add('wrong'); });
    const fb = $('#gFb'); fb.className = 'fb on'+(ok ? '' : ' bad');
    fb.innerHTML = '<b>'+(ok ? 'Дұрыс!' : 'Дұрысы: '+GROUPS[p.grp])+'</b>Сыртқы құрылғылар төрт топқа бөлінеді: енгізу, шығару, сақтау және ақпарат алмасу.';
    beep(ok ? 880 : 220, .1, 'sine');
    const n = $('#gNext'); n.classList.remove('hidden'); n.focus({preventScroll:true});
    n.onclick = () => { modal.locked = false; QA = null; closeModal(); put(); };
  });
}
function removePer(type){ delete S.periph[type]; renderDesk(); renderPanel(); }
function perMenu(type){
  if(type === 'tower'){ setView('case'); return; }
  const p = PART(S.periph[type]); if(!p) return;
  modal('<span class="eyebrow">'+esc(GROUPS[p.grp])+'</span><h3>'+ICON[p.type]+' '+esc(p.name)+'</h3><p class="muted">'+esc(p.spec)+'</p><div class="row2"><button class="btn" id="pmX">Алып тастау</button><button class="btn primary" id="pmOk">Жабу</button></div>');
  $('#pmX').onclick = () => { closeModal(); removePer(type); };
  $('#pmOk').onclick = closeModal;
}

/* ---------- POST және бағалау ---------- */
function runPost(){
  cancelPick();
  const b = build(), chk = postCheck(b, true), box = $('#post');
  box.innerHTML = '<div class="postHead"><span>UEFI BIOS v2.7 · ПК ШЕБЕРХАНА</span><span>'+new Date().toLocaleDateString('kk-KZ')+'</span></div><div id="postLines"></div>';
  box.classList.add('on');
  const out = $('#postLines');
  const lines = [{t:'POST: аппараттық құралдарды автоматты тексеру…', s:''}].concat(chk.L);
  let i = 0, delay = reduce ? 30 : 230;
  beep(1000, .08);
  const tick = () => {
    if(i < lines.length){
      const l = lines[i++], d = document.createElement('div'); d.className = 'pl1';
      d.innerHTML = esc(l.t) + (l.s ? ' <span class="'+(l.s === 'ok' ? 'ok">[ OK ]' : l.s === 'er' ? 'er">[ ҚАТЕ ]' : 'wr">[ !! ]')+'</span>' : '');
      out.appendChild(d); setTimeout(tick, delay); return;
    }
    if(chk.fatal){
      const f = chk.fatal;
      if(f.sound === 'beep'){ [0,350,700].forEach(t => setTimeout(() => beep(420, .25), t)); } else beep(140, .4, 'sawtooth');
      const e = document.createElement('div'); e.className = 'postErr';
      e.innerHTML = '<h4>✕ '+esc(f.title)+'</h4><p style="margin:0 0 12px">'+esc(f.text)+'</p><div class="row2" style="justify-content:flex-start"><button class="btn primary" id="postBack">Құрастыруға оралу</button>'+(f.codex ? '<button class="btn" id="postCx">Анықтамалық: '+esc((CODEX.find(c => c.id === f.codex) || {}).name || '')+'</button>' : '')+'</div>';
      out.appendChild(e);
      S.postFails = (S.postFails || 0) + 1;
      $('#postBack').onclick = () => box.classList.remove('on');
      if(f.codex) $('#postCx').onclick = () => { box.classList.remove('on'); showCodex(f.codex); };
      $('#postBack').focus();
      return;
    }
    const d = document.createElement('div'); d.className = 'pl1';
    d.innerHTML = '<span class="ok">POST аяқталды.</span> Операциялық жүйе дискіден жүктелуде <span class="cursor"></span>';
    out.appendChild(d);
    beep(1320, .07);
    setTimeout(() => {
      box.innerHTML = '<div class="boot"><div><div class="os">ШЕБЕРХАНА OS</div><div class="pbar"><i></i></div><p class="muted" style="font-family:var(--body)">Жүйе жүктелуде…</p></div></div>';
      setTimeout(() => {
        box.classList.remove('on');
        S.powered = true; renderDesk();
        const fin = () => finish(b);
        if(S.mode !== 'free' && !S.asked.has('post')){
          S.asked.add('post');
          const q = chooseQ(TAGS.post, S.seenQ);
          if(q){ S.seenQ.add(q.id); return askQ(q, 'BIOS жұмыс істеді · сұрақ', ok => { ok ? S.qr++ : S.qw++; fin(); }); }
        }
        fin();
      }, reduce ? 200 : 1900);
    }, reduce ? 200 : 900);
  };
  setTimeout(tick, 300);
}
function verdictOf(b, o){
  const bal = balance(b);
  if(!bal.ok) return {ic:'⚠️', name:'Теңгерілмеген конфигурация', text:bal.why+'. Теңгерілмеген конфигурацияда бір құрылғы басқаларын тежейді.'};
  if(o && o.reqs.some(r => r[0] === 'onlyBasic')) return {ic:'🧩', name:'Базалық конфигурация', text:'Жұмыс істеуге жеткілікті аппараттық құралдардың ең аз жиынтығы — дәл клиент сұрағандай.'};
  if(o && b.cost <= o.budget*.9) return {ic:'🎯', name:'Оңтайлы конфигурация', text:'Мүмкіндіктер мен шығын үйлесімді: міндетке жетеді және бюджет үнемделді.'};
  return {ic:'⚖️', name:'Теңгерілген конфигурация', text:'Процессор, жад пен бейнекарта бір-бірін тежемейді — деректер үзіліссіз өңделеді.'};
}
function finish(b){
  const o = S.order, v = verdictOf(b, o);
  let stars = 0, L = [], pass = true, earned = 0;
  if(o){
    L = reqLines(o, b);
    const budgetOk = b.cost <= o.budget;
    pass = L.every(x => x.ok) && budgetOk;
    if(pass){
      const acc = S.qr + S.qw ? S.qr/(S.qr+S.qw) : 1;
      stars = 1 + (balance(b).ok ? 1 : 0) + (acc >= .75 && S.slotErr <= 2 ? 1 : 0);
      const old = P.stars[o.id] || 0;
      earned = Math.round(o.fee*stars/3) + S.qr*500;
      P.cash += earned;
      if(o.random) P.rnd = (P.rnd || 0) + 1;
      else if(stars > old) P.stars[o.id] = stars;
      S.finished = true;
      save();
    }
    L.push({t:'Бюджеттен аспау ('+money(b.cost)+' / '+money(o.budget)+')', ok:budgetOk});
  }
  const acc = S.qr + S.qw ? Math.round(S.qr/(S.qr+S.qw)*100) : 100;
  const next = o ? (o.random ? 'rnd' : ORDERS[ORDERS.indexOf(o)+1]) : null;
  let h = '<div class="result"><div class="card">';
  if(o){
    h += '<span class="eyebrow">'+(pass ? 'Тапсырыс орындалды' : 'Клиент риза емес')+'</span>'
      + '<div class="bigStars" style="margin:14px 0 6px">'+[0,1,2].map(i => i < stars ? '★' : '<span class="off">★</span>').join('')+'</div>'
      + '<h2 style="margin:6px 0 4px;font:800 28px/1.15 var(--display)">'+(pass ? esc(o.client)+': «Рахмет, шебер!»' : esc(o.client)+': «Бұл менің сұрағаным емес…»')+'</h2>'
      + '<p class="muted" style="margin:0">'+(pass ? (stars === 3 ? 'Мінсіз жұмыс: талаптар, теңгерім және білім — бәрі орнында.' : stars === 2 ? 'Жақсы! Үшінші жұлдыз үшін сұрақтарға дұрыс жауап беріп, ұяларды шатастырма.' : 'Компьютер жұмыс істейді. Екінші жұлдыз — теңгерілген конфигурация үшін.') : 'Төмендегі орындалмаған талаптарды қара да, қайта жина.')+'</p>';
    h += '<ul class="reqs" style="margin-top:16px">'+L.map(x => '<li class="'+(x.ok ? 'ok' : 'bad')+'">'+esc(x.t)+'</li>').join('')+'</ul>';
  } else {
    h += '<span class="eyebrow">Еркін құрастыру</span><h2 style="margin:10px 0 4px;font:800 28px/1.15 var(--display)">Компьютер жұмыс істейді!</h2><p class="muted" style="margin:0">BIOS барлық құрылғыны тексеріп, операциялық жүйені жүктеді.</p>';
  }
  h += '<div class="verdict"><span class="ic">'+v.ic+'</span><span><b>'+esc(v.name)+'</b><span class="muted" style="font-size:14px">'+esc(v.text)+'</span></span></div>';
  h += '<div class="kpis"><div><b>'+S.qr+'/'+(S.qr+S.qw)+'</b><span>СҰРАҚТАР · '+acc+'%</span></div><div><b>'+S.slotErr+'</b><span>ҰЯ ҚАТЕЛЕРІ</span></div><div><b>'+(earned ? '+'+money(earned) : '—')+'</b><span>ТАБЫС</span></div></div>';
  h += '<div class="row2" style="justify-content:flex-start;margin-top:20px">'
    + (o && pass && next ? '<button class="btn primary" id="rNext">'+(o.random ? 'Тағы кездейсоқ тапсырыс 🎲' : 'Келесі тапсырыс →')+'</button>' : '')
    + '<button class="btn'+(o && !pass ? ' primary' : '')+'" id="rBack">'+(o && !pass ? 'Қайта жинауға оралу' : 'Құрастыруға оралу')+'</button>'
    + (o ? '<button class="btn" id="rAgain">Басынан бастау</button>' : '')
    + '<button class="btn ghost" id="rList">'+(o ? 'Тапсырыстар' : 'Басты бет')+'</button></div>';
  h += '</div><div><div class="receipt"><h4>ПК ШЕБЕРХАНА · ЧЕК</h4>';
  Object.values(S.parts).concat(Object.values(S.periph)).forEach(id => { const p = PART(id); h += '<div class="ln"><span>'+esc(p.name)+'</span><span>'+money(p.price)+'</span></div>'; });
  h += '<div class="tot'+(o && b.cost > o.budget ? ' over' : '')+'"><span>БАРЛЫҒЫ</span><span>'+money(b.cost)+'</span></div>';
  if(o) h += '<div class="ln" style="border:0;margin-top:4px"><span>Бюджет</span><span>'+money(o.budget)+'</span></div>';
  h += '<p style="text-align:center;margin:14px 0 0;letter-spacing:.2em">РАХМЕТ!</p></div></div></div>';
  $('#resTitle').textContent = o ? o.title : 'Еркін құрастыру';
  $('#resBox').innerHTML = h;
  show('result');
  if(pass && o) beep(1046, .12, 'sine');
  if(next && $('#rNext')) $('#rNext').onclick = () => startWork({mode:'order', order:next === 'rnd' ? randomOrder() : next});
  $('#rBack').onclick = () => { S.finished = false; show('work'); cam.set(S.view === 'case' ? S.camCase : S.camDesk); };
  if($('#rAgain')) $('#rAgain').onclick = () => startWork({mode:'order', order:o});
  $('#rList').onclick = () => show(o ? 'orders' : 'home');
}

/* ---------- Жөндеу ---------- */
function renderRepairs(){
  $('#repChip').textContent = '🔧 '+Object.keys(P.rep).length+' / '+REPAIRS.length;
  $('#repairList').innerHTML = REPAIRS.map((r,i) => '<button class="ticket" data-r="'+i+'"><span class="av">'+r.av+'</span><span><h3>'+esc(r.title)+'</h3><span class="who">'+esc(r.client)+' · жөндеу</span><span class="tags"><span class="tag coral">Ақау</span></span></span>'
    + '<span class="stub"><span>ІС</span><b>№'+(i+1)+'</b><span class="stars">'+(P.rep[r.id] ? '✓' : '<span class="off">✓</span>')+'</span></span></button>').join('');
  $$('#repairList .ticket').forEach(b => b.onclick = () => startWork({mode:'repair', rep:REPAIRS[+b.dataset.r]}));
}
function setupRepair(){
  const r = S.rep;
  S.rstep = 1; S.rErr = 0; S.fixed = false;
  const base = {board:'mb-a5', cpu:'cpu-a8', cooler:'cool-tower', ram1:'ram-5-16', ram2:'ram-5-16', x16:'gpu-2', x1:'snd', pci1:'net-eth', psu:'psu-650', bay525:'odd-rw', bay35a:'hdd-1', bay25:'ssd-1t', fanF:'fan'};
  if(r.fault === 'ram' && r.id === 'r5'){ delete base.ram1; delete base.ram2; }
  if(r.id === 'r9'){ Object.assign(base, {board:'mb-a4', cpu:'cpu-a6', cooler:'cool-box', ram1:'ram-4-4', x16:'gpu-1'}); delete base.ram2; }
  if(r.id === 'r6') delete base.bay25;
  S.parts = base;
  S.periph = {monitor:'mon-24', keyboard:'kbd', mouse:'mouse', speakers:'spk'};
}
function renderRepairPanel(){
  const r = S.rep;
  $('#wHead').innerHTML = '<div class="cl"><span class="av">'+r.av+'</span><div><h3>'+esc(r.title)+'</h3><span class="who">'+esc(r.client)+' · жөндеу</span></div></div>';
  $('#wBody').innerHTML = '<div class="repairCard"><h4>Клиенттің шағымы</h4><p style="margin:0;font-size:14.5px">'+esc(r.symptom)+'</p></div>'
    + '<div class="steps"><div class="'+(S.rstep === 1 ? 'now' : 'done')+'"><i>1</i>3D-де ақаулы бөлшекті тауып, оны бас</div><div class="'+(S.rstep === 2 ? 'now' : S.rstep > 2 ? 'done' : '')+'"><i>2</i>Дұрыс шешімді таңда</div><div class="'+(S.rstep === 3 ? 'done' : '')+'"><i>3</i>Компьютерді тексер</div></div>'
    + '<p class="muted" style="font-size:13.5px">Корпусты сүйреп айналдыр. CMOS батареясы — аналық тақшадағы күміс дөңгелек.</p>'
    + (S.rErr ? '<p class="muted" style="font-size:13.5px">Қателер: '+S.rErr+'</p>' : '');
  $('#wFoot').innerHTML = S.rstep === 3 ? '<button class="btn mint" id="rDone">Келесі жөндеу →</button><button class="btn" id="rList2">Тізім</button>' : '<button class="btn" id="rList2">Тізімге оралу</button>';
  $('#rList2').onclick = () => show('repairs');
  if($('#rDone')) $('#rDone').onclick = () => { const i = REPAIRS.indexOf(r); const nx = REPAIRS[(i+1) % REPAIRS.length]; startWork({mode:'repair', rep:nx}); };
}
function repairPick(kind, el){
  const r = S.rep;
  if(!kind) return;
  const ok = kind === r.fault;
  if(!ok){
    S.rErr++;
    const nm = kind === 'cmos' ? 'CMOS батареясы' : KIND_NAMES[kind] || kind;
    toast('Бұл — '+esc(nm)+'. Шағымды қайта оқы: қай құрылғының міндеті бұзылған?', 'bad'); beep(160, .18);
    renderRepairPanel(); return;
  }
  beep(880, .08, 'sine');
  S.rstep = 2; renderCase(); renderRepairPanel();
  const opts = shuffle(r.fixes);
  modal('<span class="eyebrow">Ақау табылды · '+esc(kind === 'cmos' ? 'CMOS батареясы' : KIND_NAMES[kind])+'</span><h3>Не істейміз?</h3><div class="opts">'+opts.map((o,i) => '<button class="opt" data-t="'+esc(o)+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>').join('')+'</div><div class="fb" id="rFb"></div><div class="row2"><button class="btn primary hidden" id="rGo">Жалғастыру</button></div>');
  modal.locked = true;
  let done = false;
  $$('#sheet .opt').forEach(b => b.onclick = () => {
    if(done) return;
    const right = b.dataset.t === r.fixes[0];
    if(!right){ S.rErr++; b.classList.add('wrong'); b.disabled = true; beep(200, .15); const fb = $('#rFb'); fb.className = 'fb on bad'; fb.innerHTML = '<b>Бұл көмектеспейді.</b>Шағымдағы белгіге қайта қара.'; return; }
    done = true;
    $$('#sheet .opt').forEach(x => { x.disabled = true; if(x === b) x.classList.add('right'); });
    const fb = $('#rFb'); fb.className = 'fb on'; fb.innerHTML = '<b>Дұрыс шешім!</b>'+esc(r.expl);
    const n = $('#rGo'); n.classList.remove('hidden'); n.focus({preventScroll:true});
    n.onclick = () => {
      modal.locked = false; closeModal();
      S.fixed = true; S.rstep = 3; P.rep[r.id] = true; P.cash += S.rErr ? 6000 : 12000;
      (CODEX_OF[r.fault] || [r.fault]).forEach(unlock); if(r.fault === 'cmos') unlock('cmos');
      if(r.fault === 'ram' && !build().ram.length){ S.parts.ram1 = 'ram-5-16'; S.parts.ram2 = 'ram-5-16'; S.fresh = 'ram1'; }
      if(r.id === 'r9'){ S.parts.ram1 = 'ram-4-8'; S.parts.ram2 = 'ram-4-8'; S.fresh = 'ram2'; }
      save(); renderCase(); renderRepairPanel();
      const tag = {cmos:'cmos', cooler:'cooler', gpu:'gpu', psu:'psu', ram:'ram', hdd:'hdd', sound:'sound', eth:'net'}[r.fault];
      const q = chooseQ([tag], null);
      toast('✓ Жөнделді! '+(S.rErr ? '' : 'Бірінші әрекеттен — бонус!'), 'good');
      if(q) setTimeout(() => askQ(q, 'Жөндеуден кейін · сұрақ', () => {}), 700);
    };
  });
}

/* ---------- Анықтамалық ---------- */
function unlock(id){ if(!P.codex[id]){ P.codex[id] = Date.now(); save(); } }
function renderCodex(){
  $('#codexChip').textContent = '📖 '+Object.keys(P.codex).length+' / '+CODEX.length+' ашылды';
  let h = '<p class="muted" style="margin:0;max-width:720px">«Компьютер құрылғылары» және «Компьютердің жад түрлері» базасының бүкіл мазмұны. Ойында бөлшекті орнатқанда жазба «ашылады», бірақ кез келгенін қазір де оқуға болады.</p>';
  CODEX_GROUPS.forEach((g,gi) => {
    const items = CODEX.filter(c => c.g === gi); if(!items.length) return;
    h += '<div class="cgroup">'+esc(g)+'</div><div class="cgrid">'+items.map(c => '<button class="centry'+(P.codex[c.id] ? ' seen' : '')+'" data-c="'+c.id+'"><span class="ic">'+c.icon+'</span><b>'+esc(c.name)+'</b><small>'+(P.codex[c.id] ? '✓ ойында кездестің' : 'әлі кездеспеді')+'</small></button>').join('')+'</div>';
  });
  $('#codexBox').innerHTML = h;
  $$('#codexBox .centry').forEach(b => b.onclick = () => showCodex(b.dataset.c));
}
const CODEX_TAG = {keyboard:'periph', mouse:'periph', scanner:'periph', mic:'periph', webcam:'periph', manip:'periph', printer:'periph', plotter:'periph', speakers:'periph', modem:'periph', router:'periph', net:'net', cpuz:'soft', everest:'soft', basic:'basic'};
function showCodex(id){
  const c = CODEX.find(x => x.id === id); if(!c) return;
  const tag = CODEX_TAG[id] || id, qs = QUESTIONS.filter(q => q.t === tag);
  modal('<span class="eyebrow">'+esc(CODEX_GROUPS[c.g])+'</span><h3>'+c.icon+' '+esc(c.name)+'</h3><p style="margin:0">'+esc(c.text)+'</p>'
    + (c.facts.length ? '<ul class="facts">'+c.facts.map(f => '<li>'+esc(f)+'</li>').join('')+'</ul>' : '')
    + '<div class="row2">'+(qs.length ? '<button class="btn" id="cxQ">Тексеріп көр · '+qs.length+' сұрақ</button>' : '')+'<button class="btn primary" id="cxOk">Түсінікті</button></div>');
  $('#cxOk').onclick = closeModal;
  if(qs.length) $('#cxQ').onclick = () => { closeModal(); startQuiz(qs, c.name); };
}

/* ---------- Сынақ ---------- */
let QZ = null;
function startQuiz(list, title){
  let qs;
  if(list) qs = shuffle(list).slice(0, 10);
  else {
    const fresh = shuffle(QUESTIONS.filter(q => P.q[q.id] !== 'r')), rest = shuffle(QUESTIONS.filter(q => P.q[q.id] === 'r'));
    qs = fresh.concat(rest).slice(0, 15);
  }
  QZ = {qs, i:0, ok:0, wrong:[], title:title || 'Сынақ: 15 сұрақ', full:!list};
  $('#quizTitle').textContent = QZ.title;
  show('quiz'); renderQZ();
}
function renderQZ(){
  const q = QZ.qs[QZ.i];
  $('#quizProg').textContent = (QZ.i+1)+' / '+QZ.qs.length+' · ✓ '+QZ.ok;
  const opts = shuffle(q.a);
  $('#quizBox').innerHTML = '<div class="card"><div class="bar" style="margin:0 0 18px"><i style="width:'+(QZ.i/QZ.qs.length*100)+'%"></i></div><span class="eyebrow">Сұрақ '+(QZ.i+1)+'</span><h3 style="font:700 22px/1.3 var(--display);margin:8px 0 0">'+esc(q.q)+'</h3>'
    + '<div class="opts">'+opts.map((o,i) => '<button class="opt" data-t="'+esc(o)+'"><span class="k">'+(i+1)+'</span><span>'+esc(o)+'</span></button>').join('')+'</div><div class="fb" id="zFb"></div><div class="row2"><button class="btn primary hidden" id="zNext">'+(QZ.i < QZ.qs.length-1 ? 'Келесі' : 'Нәтиже')+'</button></div></div>';
  let done = false;
  $$('#quizBox .opt').forEach(b => b.onclick = () => {
    if(done) return; done = true;
    const ok = b.dataset.t === q.a[0];
    if(ok) QZ.ok++; else QZ.wrong.push(q);
    P.q[q.id] = ok ? 'r' : 'w';
    if(ok) P.mis = P.mis.filter(x => x !== q.id); else if(!P.mis.includes(q.id)) P.mis.push(q.id);
    save();
    $$('#quizBox .opt').forEach(x => { x.disabled = true; if(x.dataset.t === q.a[0]) x.classList.add('right'); else if(x === b) x.classList.add('wrong'); });
    const fb = $('#zFb'); fb.className = 'fb on'+(ok ? '' : ' bad'); fb.innerHTML = '<b>'+(ok ? 'Дұрыс!' : 'Дұрыс жауап: '+esc(q.a[0]))+'</b>'+esc(q.e || '');
    const n = $('#zNext'); n.classList.remove('hidden'); n.focus({preventScroll:true});
    n.onclick = () => { if(QZ.i < QZ.qs.length-1){ QZ.i++; renderQZ(); } else endQZ(); };
  });
}
document.addEventListener('keydown', e => {
  if(!$('#quiz').classList.contains('on') || $('#modal').classList.contains('on')) return;
  if(/^[1-4]$/.test(e.key)){ const b = $$('#quizBox .opt')[+e.key-1]; if(b && !b.disabled) b.click(); }
});
function endQZ(){
  const n = QZ.qs.length, pct = Math.round(QZ.ok/n*100);
  if(QZ.full && QZ.ok > P.best){ P.best = QZ.ok; save(); }
  $('#quizProg').textContent = QZ.ok+' / '+n;
  $('#quizBox').innerHTML = '<div class="card"><span class="eyebrow">Нәтиже</span><div class="bigStars" style="font-size:64px;margin:10px 0">'+pct+'%</div><p class="muted" style="margin:0">'+QZ.ok+' / '+n+' дұрыс. '+(pct >= 80 ? 'Керемет — ҰБТ-ға дайынсың!' : pct >= 60 ? 'Жақсы, бірақ қателерді қайтала.' : 'Анықтамалықты оқып, тағы тапсырыстар орында.')+'</p>'
    + (QZ.wrong.length ? '<div class="sec">Қателер</div>'+QZ.wrong.map(q => '<div class="fb on bad" style="margin-bottom:8px"><b>'+esc(q.q)+'</b>Дұрыс жауап: '+esc(q.a[0])+'</div>').join('') : '')
    + '<div class="row2" style="justify-content:flex-start"><button class="btn primary" id="zAgain">Тағы 15 сұрақ</button>'+(P.mis.length ? '<button class="btn" id="zMis">Қателерді қайталау · '+P.mis.length+'</button>' : '')+'<button class="btn ghost" data-go="home">Басты бет</button></div></div>';
  $('#zAgain').onclick = () => startQuiz();
  if($('#zMis')) $('#zMis').onclick = () => startQuiz(QUESTIONS.filter(q => P.mis.includes(q.id)), 'Қателерді қайталау');
}


/* ---------- Шешуші: талаптарды орындайтын ең арзан жиынтық ---------- */
function solve(reqs){
  const need = {per:[], card:[]};
  reqs.forEach(([k,v]) => { if(k === 'per') need.per.push(v); else if(k === 'card') need.card.push(v); else need[k] = v === undefined ? true : Math.max(need[k] || 0, v); });
  const by = k => PARTS.filter(p => p.kind === k).sort((a,b) => a.price - b.price);
  /* сыртқы құрылғылар */
  const per = {};
  const mon = PERIPH.filter(p => p.type === 'monitor' && p.inch >= (need.monitorMin || 0)).sort((a,b) => a.price - b.price)[0];
  per.monitor = mon.id; per.keyboard = 'kbd'; per.mouse = 'mouse';
  need.per.forEach(t => { per[t] = PERIPH.find(p => p.type === t).id; });
  /* тақшалар */
  const cards = {};
  need.card.forEach(c => cards[c] = PARTS.find(p => p.kind === c).id);
  if(need.net && !cards.eth && !cards.wifi) cards.eth = 'net-eth';
  /* дискілер */
  const disks = [['ssd-256'],['ssd-1t'],['hdd-1'],['hdd-4'],['ssd-256','hdd-1'],['ssd-256','hdd-4'],['ssd-1t','hdd-1'],['ssd-1t','hdd-4']]
    .filter(d => { const ps = d.map(PART), gb = ps.reduce((a,p) => a+p.gb, 0), hgb = ps.filter(p => p.kind === 'hdd').reduce((a,p) => a+p.gb, 0);
      return (!need.ssd || ps.some(p => p.kind === 'ssd')) && (!need.hdd || ps.some(p => p.kind === 'hdd')) && gb >= (need.storage || 0) && hgb >= (need.hddGB || 0); })
    .sort((a,b) => a.reduce((s,i) => s+PART(i).price, 0) - b.reduce((s,i) => s+PART(i).price, 0));
  const disk = disks[0];
  const odd = need.opticalRW ? 'odd-rw' : need.optical ? 'odd-rom' : null;
  let best = null;
  by('board').forEach(bd => by('cpu').filter(c => c.socket === bd.socket).forEach(cpu => {
    if(need.cpuTier && cpu.tier < need.cpuTier) return;
    if(need.cores && cpu.cores < need.cores) return;
    const cooler = by('cooler').find(c => c.cap >= cpu.w);
    const sticks = by('ram').filter(r => r.ram === bd.ram);
    const combos = [];
    const rec = (start, arr) => { if(arr.length) combos.push(arr.slice()); if(arr.length === bd.ramSlots) return; for(let i=start;i<sticks.length;i++){ arr.push(sticks[i]); rec(i, arr); arr.pop(); } };
    rec(0, []);
    const gpus = [null].concat(by('gpu')).filter(g => g ? g.tier >= (need.gpu || 1) : (cpu.igpu && !need.gpu));
    combos.forEach(rc => gpus.forEach(g => {
      const parts = {board:bd.id, cpu:cpu.id, cooler:cooler.id};
      rc.forEach((r,i) => parts['ram'+(i+1)] = r.id);
      if(g) parts.x16 = g.id;
      disk.forEach(id => { parts[PART(id).kind === 'ssd' ? 'bay25' : 'bay35a'] = id; });
      if(odd) parts.bay525 = odd;
      if(cards.wifi) parts.x1 = cards.wifi;
      const pci = ['pci1','pci2'];
      if(cards.eth) parts[pci.shift()] = cards.eth;
      if(cards.sound){ if(!parts.x1) parts.x1 = cards.sound; else parts[pci.shift()] = cards.sound; }
      if(need.fans >= 1) parts.fanF = 'fan';
      if(need.fans >= 2) parts.fanR = 'fan';
      for(const ps of by('psu')){
        parts.psu = ps.id;
        const b = build(parts, per);
        if(postCheck(b, true).fatal) continue;
        if(!reqLines({reqs}, b).every(x => x.ok)) break;
        if(!best || b.cost < best.cost) best = {cost:b.cost, parts:Object.assign({}, parts), per:Object.assign({}, per)};
        break;
      }
    }));
  }));
  return best;
}

/* ---------- Кездейсоқ тапсырыстар ---------- */
const RND_NAMES = ['Айгерім','Дәурен','Мөлдір','Бауыржан','Әйгерім','Нұрсұлтан','Жансая','Ерлан','Аружан','Санжар','Томирис','Мирас','Ақбота','Ділназ','Ғалымжан','Інкәр'];
const RND_T = [
  {tag:'Кеңсе', av:['👩‍💼','👨‍💼','🧾'], role:'кеңсе қызметкері', titles:['Нотариус кеңсесі','Салық кеңесшісі','Мектеп хатшысы','Емхана тіркеушісі'], intro:'Жұмысқа тұрақты, үздіксіз істейтін компьютер керек.', base:[['ram',8]], pool:[['card','eth'],['per','printer'],['per','scanner'],['monitorMin',19],['per','router'],['ssd']]},
  {tag:'Онлайн оқу', av:['🧑‍🎓','👩‍🎓','📚'], role:'оқушы', titles:['Онлайн курс','ҰБТ-ға дайындық','Қашықтан оқу'], intro:'Үйден оқимын, сабақтар онлайн өтеді.', base:[['per','webcam']], pool:[['card','wifi'],['per','mic'],['per','headphones'],['ram',8],['ssd'],['per','printer']]},
  {tag:'Ойын', av:['🎮','🕹️','🏆'], role:'геймер', titles:['Стример компьютері','Киберспорт клубы','Жарыс ойындары'], intro:'Ойындар баяуламасын, бәрі тегіс жүрсін!', base:[['balanced']], pool:[['cpuTier',3],['gpu',3],['gpu',4],['ram',16],['ssd'],['per','joystick'],['per','wheel'],['monitorMin',24],['per','headphones']]},
  {tag:'Дизайн', av:['🎨','✏️','🖌️'], role:'дизайнер', titles:['Сәулет бюросы','Иллюстратор','Жарнама агенттігі'], intro:'Графикамен және 3D-мен жұмыс істеймін.', base:[['balanced'],['gpu',2]], pool:[['gpu',3],['cores',8],['ram',32],['ssd'],['monitorMin',21],['per','scanner'],['per','printer']]},
  {tag:'Дыбыс', av:['🎙️','🎸','🎧'], role:'музыкант', titles:['Подкаст студиясы','Әнші','Композитор'], intro:'Дыбыс жазамын және өңдеймін.', base:[['card','sound']], pool:[['per','mic'],['per','speakers'],['per','headphones'],['storage',1000],['ram',16]]},
  {tag:'Сақтау', av:['🗄️','📦','🏛️'], role:'мұрағатшы', titles:['Ауыл мұрағаты','Музей қоры','Фотостудия мұрағаты'], intro:'Көп құжат пен суретті ұзақ сақтау керек.', base:[], pool:[['hddGB',4000],['opticalRW'],['per','scanner'],['per','flash'],['hdd']]},
  {tag:'Ақпарат алмасу', av:['📡','🐎','🌾'], role:'фермер', titles:['Жайлаудағы үй','Шалғай ферма','Жылыжай'], intro:'Байланыс нашар жерде тұрамын, интернетке қосылу керек.', base:[], pool:[['per','modem'],['per','router'],['net'],['per','webcam'],['per','flash']]},
  {tag:'Толық жабдықталған', av:['🏠','👨‍👩‍👦','🛋️'], role:'отбасы', titles:['Жаңа пәтер','Үлкен отбасы','Үйдегі кабинет'], intro:'Үйге бәрі бар компьютер керек.', base:[['gpu',1]], pool:[['optical'],['per','speakers'],['per','printer'],['per','scanner'],['per','webcam'],['monitorMin',21],['net'],['per','headphones']]},
  {tag:'Бейне', av:['🎬','📹','🎞️'], role:'бейнеоператор', titles:['Той түсірушісі','Жаңалықтар студиясы','YouTube арнасы'], intro:'Бейне түсіріп, монтаждаймын.', base:[['balanced']], pool:[['cores',8],['ram',32],['ssd'],['hdd'],['gpu',2],['per','webcam'],['per','mic']]}
];
function randomOrder(){
  for(let tries=0; tries<30; tries++){
    const T = pick(RND_T), n = 3 + Math.floor(Math.random()*3);
    const reqs = [['basic']].concat(T.base, shuffle(T.pool).slice(0, n));
    /* қайталанатын кілттерді біріктіру */
    const seen = {}, R = [];
    reqs.forEach(r => { const id = r[0] === 'per' || r[0] === 'card' ? r.join(':') : r[0]; if(id in seen){ if(typeof r[1] === 'number') R[seen[id]][1] = Math.max(R[seen[id]][1], r[1]); } else { seen[id] = R.length; R.push(r.slice()); } });
    if(seen.optical !== undefined && seen.opticalRW !== undefined) R.splice(seen.optical, 1);
    const sol = solve(R); if(!sol) continue;
    const mult = 1.06 + Math.random()*.3, tight = mult < 1.16;
    const budget = Math.ceil(sol.cost*mult/5000)*5000;
    const labels = reqLines({reqs:R}, build(sol.parts, sol.per)).map(x => x.t).filter(t => !/^(Жүйелік блок|Монитор$|Пернетақта|Тінтуір)/.test(t));
    return {id:'rnd', random:true, client:pick(RND_NAMES), role:T.role, av:pick(T.av), title:pick(T.titles), tags:[T.tag, tight ? 'Шектеулі бюджет' : 'Бюджет жеткілікті'],
      budget, fee:Math.round(budget*.05/1000)*1000, reqs:R,
      text:T.intro+' Маған керегі: '+labels.map(t => /^[А-ЯӘҒҚҢӨҰҮҺІ][а-яәғқңөұүһі]/.test(t) ? t.charAt(0).toLowerCase()+t.slice(1) : t).join(', ')+'.'+(tight ? ' Ақшам шектеулі, артық шығын жасама!' : '')};
  }
  return null;
}

/* ---------- Іске қосу ---------- */
show('home');
