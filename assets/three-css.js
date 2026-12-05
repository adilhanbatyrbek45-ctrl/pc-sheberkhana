/* ПК Шеберхана — CSS 3D сахна: қораптар, корпус, бөлшектер, үстел. Сыртқы кітапханасыз. */
'use strict';
const X3 = (() => {
  const el = (cls, html) => { const d = document.createElement('div'); if(cls) d.className = cls; if(html) d.innerHTML = html; return d; };
  const tf = (x,y,z,extra) => 'translate3d('+x+'px,'+y+'px,'+z+'px)'+(extra ? ' '+extra : '');

  /* 6 жақты қорап. faces: {front, back, left, right, top, bottom} → {cls, html} */
  function box(o){
    const w = o.w, h = o.h, d = o.d;
    const g = el('b3 '+(o.cls || ''));
    g.style.setProperty('--c', o.c || '#2a3a40');
    const to = tf(o.x||0, o.y||0, o.z||0, o.rot || '');
    g.style.transform = to; g.style.setProperty('--to', to);
    const F = [
      ['front','f-fr',w,h,'translateZ('+d/2+'px)'],
      ['back','f-bk',w,h,'rotateY(180deg) translateZ('+d/2+'px)'],
      ['right','f-r',d,h,'rotateY(90deg) translateZ('+w/2+'px)'],
      ['left','f-l',d,h,'rotateY(-90deg) translateZ('+w/2+'px)'],
      ['top','f-t',w,d,'rotateX(90deg) translateZ('+h/2+'px)'],
      ['bottom','f-bt',w,d,'rotateX(-90deg) translateZ('+h/2+'px)']
    ];
    const faces = o.faces || {};
    F.forEach(([n,c,fw,fh,t]) => {
      if(o.skip && o.skip.includes(n)) return;
      const spec = faces[n] || {};
      const f = el('f '+c+' '+(spec.cls || ''), spec.html || '');
      f.style.width = fw+'px'; f.style.height = fh+'px';
      f.style.transform = 'translate(-50%,-50%) '+t;
      if(spec.c) f.style.background = spec.c;
      g.appendChild(f);
    });
    return g;
  }
  /* Жазық бет. axis: z — бізге қарайды, x — бүйірге, y — жерге */
  function plane(o){
    const p = el('pl '+(o.cls || ''), o.html || '');
    p.style.width = o.w+'px'; p.style.height = o.h+'px';
    const sg = o.flip ? -90 : 90;
    const r = o.axis === 'x' ? ' rotateY('+sg+'deg)' : o.axis === 'y' ? ' rotateX('+sg+'deg)' : '';
    p.style.transform = tf(o.x||0, o.y||0, o.z||0) + ' translate(-50%,-50%)' + r + (o.rot ? ' '+o.rot : '');
    if(o.c) p.style.background = o.c;
    return p;
  }
  const fan = () => '<div class="fanface"><div class="ring"></div><div class="blades"></div><div class="hub"></div></div>';

  /* ---------- Корпус ---------- */
  /* Корпус: x −200…200 (алды → арты), y −230…230, z −110…110. Ашық жағы +z. */
  function buildCase(world, opt){
    opt = opt || {};
    const W = 400, H = 460, D = 220;
    world.appendChild(plane({cls:'shadow', w:620, h:360, x:0, y:H/2+4, z:0, axis:'y'}));
    world.appendChild(plane({cls:'wall back', w:W, h:H, x:0, y:0, z:-D/2}));
    world.appendChild(plane({cls:'wall floor', w:W, h:D, x:0, y:H/2, z:0, axis:'y'}));
    world.appendChild(plane({cls:'wall', w:W, h:D, x:0, y:-H/2, z:0, axis:'y', flip:true, html:'<div class="vent" style="position:absolute;left:30%;right:8%;top:20%;bottom:20%;opacity:.6;border-radius:6px"></div>'}));
    /* алдыңғы қабырға (−x) — ішкі жағы */
    world.appendChild(plane({cls:'wall', w:D, h:H, x:-W/2, y:0, z:0, axis:'x', html:
      '<div style="position:absolute;left:22%;right:22%;top:44%;height:28%;border-radius:50%;border:2px dashed rgba(150,226,214,.15)"></div>'}));
    /* артқы қабырға (+x) — порттар, PCI тақтайшалары */
    world.appendChild(plane({cls:'wall', w:D, h:H, x:W/2, y:0, z:0, axis:'x', flip:true, html:
      '<div style="position:absolute;right:10%;width:26%;top:4%;height:22%;border-radius:4px;background:#0a1418;border:1px solid rgba(150,226,214,.25)">'
      + '<i style="position:absolute;left:12%;top:10%;width:30%;height:9%;background:#2c4a55"></i><i style="position:absolute;left:12%;top:24%;width:30%;height:9%;background:#2c4a55"></i>'
      + '<i style="position:absolute;left:55%;top:10%;width:32%;height:14%;background:#c9d4d6"></i><i style="position:absolute;left:12%;top:44%;width:76%;height:12%;background:#e9a84a"></i>'
      + '<i style="position:absolute;left:14%;top:66%;width:12%;height:12%;border-radius:50%;background:#5fe3bf"></i><i style="position:absolute;left:34%;top:66%;width:12%;height:12%;border-radius:50%;background:#ff6b57"></i><i style="position:absolute;left:54%;top:66%;width:12%;height:12%;border-radius:50%;background:#9c8cff"></i></div>'
      + '<div style="position:absolute;right:8%;width:30%;top:42%;height:30%;background:repeating-linear-gradient(0deg,#0a1418 0 12px,#1d3540 12px 22px);border-radius:3px"></div>'}));
    /* алдыңғы диск себеті */
    world.appendChild(plane({cls:'cage', w:96, h:H-40, x:-152, y:-10, z:-D/2+2}));
    [-200,-105,-65].forEach(y => { world.appendChild(plane({cls:'rail', w:96, h:4, x:-152, y:y+(y===-200?19:12), z:0, axis:'y'})); });
    /* қуат блогының бөлімі */
    world.appendChild(plane({cls:'rail', w:400, h:4, x:0, y:158, z:0, axis:'y', c:'rgba(150,226,214,.06)'}));
    /* бүйір шыны */
    const glass = plane({cls:'glass'+(opt.open ? ' open' : ''), w:W, h:H, x:0, y:0, z:D/2});
    glass.id = opt.glassId || '';
    world.appendChild(glass);
    return glass;
  }

  /* ---------- Ұялар ---------- */
  /* Әр ұяның орны (hotspot) және бөлшектің центрі */
  const BZ = -104; /* аналық тақшаның беті */
  const SLOTPOS = {
    board: {type:'board', x:80, y:-60, z:BZ+1, w:220, h:280},
    cpu:   {type:'cpu', x:100, y:-140, z:BZ+3, w:50, h:50},
    cooler:{type:'cooler', x:100, y:-140, z:-40, w:76, h:76},
    ram1:  {type:'ram', x:146, y:-140, z:BZ+4, w:9, h:104, need:1},
    ram2:  {type:'ram', x:158, y:-140, z:BZ+4, w:9, h:104, need:2},
    ram3:  {type:'ram', x:170, y:-140, z:BZ+4, w:9, h:104, need:3},
    ram4:  {type:'ram', x:182, y:-140, z:BZ+4, w:9, h:104, need:4},
    x16:   {type:'x16', x:70, y:-50, z:BZ+4, w:150, h:12},
    x1:    {type:'x1', x:40, y:2, z:BZ+4, w:56, h:11},
    pci1:  {type:'pci', x:70, y:30, z:BZ+4, w:130, h:11},
    pci2:  {type:'pci', x:70, y:58, z:BZ+4, w:130, h:11},
    psu:   {type:'psu', x:128, y:196, z:100, w:140, h:64},
    bay525:{type:'bay525', x:-152, y:-198, z:78, w:92, h:34},
    bay35a:{type:'bay35', x:-152, y:-102, z:62, w:90, h:22},
    bay35b:{type:'bay35', x:-152, y:-62, z:62, w:90, h:22},
    bay25: {type:'bay25', x:-150, y:176, z:40, w:74, h:16},
    fanF:  {type:'fan', x:-194, y:48, z:0, w:110, h:110, axis:'x'},
    fanR:  {type:'fan', x:194, y:-146, z:20, w:92, h:92, axis:'x', flip:true},
    cmos:  {type:'cmos', x:6, y:-96, z:BZ+4, w:26, h:26}
  };
  const BOARD_SLOTS = ['cpu','cooler','ram1','ram2','ram3','ram4','x16','x1','pci1','pci2','cmos'];

  function hotspot(id){
    const s = SLOTPOS[id];
    const p = plane({cls:'hs'+(s.axis ? ' side' : ''), w:s.w, h:s.h, x:s.x, y:s.y, z:s.z, axis:s.axis, flip:s.flip});
    p.dataset.slot = id;
    return p;
  }

  /* ---------- Бөлшектердің 3D пішіні ---------- */
  function boardFace(p){
    /* тақша сол жақ үстіңгі бұрышы (−30, −200) */
    const L = v => (v+30)+'px', T = v => (v+200)+'px';
    const i = (cls, x, y, w, h, extra) => '<i class="'+cls+'" style="left:'+L(x-w/2)+';top:'+T(y-h/2)+';width:'+w+'px;height:'+h+'px;'+(extra||'')+'"></i>';
    let h = '<div class="board-face pcb">';
    h += i('sock', 100, -140, 54, 54);
    for(let k=0;k<p.ramSlots;k++) h += i('slotdraw dimm', 146+k*12, -140, 6, 104);
    h += i('slotdraw pcie', 70, -50, 150, 8);
    h += i('slotdraw pcie', 40, 2, 52, 7);
    h += i('slotdraw pciw', 70, 30, 126, 7) + i('slotdraw pciw', 70, 58, 126, 7);
    h += i('chipset', 160, 30, 30, 30);
    h += i('biosch', 0, -160, 18, 18);
    h += i('coin', 6, -96, 22, 22);
    h += '<i class="silk" style="left:'+L(-24)+';top:'+T(70)+'">ШЕБЕР-'+p.socket+' · '+p.ram+'</i>';
    h += '<i class="silk" style="left:'+L(-24)+';top:'+T(-186)+'">BIOS</i>';
    h += '<i class="silk" style="left:'+L(118)+';top:'+T(48)+'">ЧИПСЕТ</i>';
    h += '<i class="silk" style="left:'+L(-8)+';top:'+T(-118)+'">CMOS</i>';
    return h+'</div>';
  }
  function mesh(part, slotId){
    const s = SLOTPOS[slotId], k = part.kind;
    const g = el('b3 part');
    g.dataset.slot = slotId;
    let b;
    switch(k){
      case 'board':
        b = box({w:220, h:280, d:4, x:s.x, y:s.y, z:BZ-2, c:'#0C3D38', faces:{front:{html:boardFace(part)}}}); break;
      case 'cpu':
        b = box({w:44, h:44, d:4, x:s.x, y:s.y, z:BZ+4, cls:'', faces:{front:{cls:'metal', html:'<span class="label dark" style="left:5px;top:16px;font-size:7px">'+part.cores+' ЯДРО</span>'}}, c:'#9aa9ad'}); break;
      case 'cooler': {
        const big = part.cap > 100, D = big ? 86 : 52, Wd = big ? 78 : 70;
        b = box({w:Wd, h:Wd, d:D, x:s.x, y:s.y, z:BZ+6+D/2, c:'#7d8e92',
          faces:{front:{html:fan()}, left:{cls:'fins'}, right:{cls:'fins'}, top:{cls:'finsH'}, bottom:{cls:'finsH'}}}); break; }
      case 'ram': {
        const col = part.ram === 'DDR5' ? '#1d2b30' : '#2a2430';
        b = box({w:5, h:100, d:30, x:s.x, y:s.y, z:BZ+4+15, c:col,
          faces:{right:{html:'<div class="ramface"></div><span class="label" style="left:3px;top:40px;transform:rotate(90deg);transform-origin:left top;font-size:7px;left:18px">'+part.gb+'GB</span>'}, left:{html:'<div class="ramface"></div>'}, top:{c:'linear-gradient(90deg,#5FE3BF,#9C8CFF)'}}}); break; }
      case 'gpu':
        b = box({w:232, h:44, d:56, x:58, y:s.y+24, z:BZ+4+28, c:'#1a272c',
          faces:{front:{html:'<div class="shroud"></div><span class="label" style="right:14px;top:6px">'+part.vram+' ГБ VRAM</span><span class="label dark" style="left:14px;bottom:5px">КАДР</span>'},
                 bottom:{html:'<div style="position:absolute;inset:0;display:flex;gap:10px;justify-content:center;align-items:center"><div style="position:relative;width:50px;height:50px">'+fan()+'</div><div style="position:relative;width:50px;height:50px">'+fan()+'</div><div style="position:relative;width:50px;height:50px">'+fan()+'</div></div>'},
                 top:{cls:'finsH'}}}); break;
      case 'sound': case 'eth': case 'wifi': {
        const lab = k === 'sound' ? 'АУДИО' : k === 'eth' ? 'LAN' : 'WI‑FI';
        const wd = slotId === 'x1' ? 64 : 112;
        b = box({w:wd, h:24, d:38, x:s.x, y:s.y+13, z:BZ+4+19, c:'#0E4A40',
          faces:{front:{cls:'pcb chips', html:'<i style="left:12px;top:6px;width:16px;height:12px"></i><i style="left:36px;top:8px;width:10px;height:8px"></i><span class="label mint" style="right:6px;top:6px;font-size:7px">'+lab+'</span>'+(k==='wifi'?'<i style="right:-2px;top:-30px;width:3px;height:30px;background:#222"></i>':'')}}}); break; }
      case 'psu':
        b = box({w:140, h:64, d:206, x:s.x, y:s.y, z:0, c:'#121d21',
          faces:{front:{html:'<span class="label" style="left:12px;top:22px;font-size:11px">'+part.watt+' W</span><span class="label dark" style="right:10px;top:24px">+12V</span>'}, top:{cls:'grill'}, right:{cls:'vent'}}}); break;
      case 'optical':
        b = box({w:92, h:32, d:150, x:s.x, y:s.y, z:-4, c:'#1a2428',
          faces:{left:{html:'<div style="position:absolute;left:10%;right:10%;top:40%;height:12%;background:#050b0d;border-radius:2px"></div><i style="position:absolute;right:12%;top:62%;width:10px;height:5px;background:#5FE3BF;border-radius:2px"></i>'}, top:{cls:'metal'}, front:{html:'<span class="label dark" style="left:8px;top:9px">'+(part.rw?'DVD-RW':'DVD-ROM')+'</span>'}}}); break;
      case 'hdd':
        b = box({w:90, h:20, d:118, x:s.x, y:s.y, z:0, c:'#8d9ca0',
          faces:{top:{cls:'metal', html:'<span class="label" style="left:10px;top:30px">HDD '+(part.gb >= 1000 ? part.gb/1000+' ТБ' : part.gb+' ГБ')+'</span>'}, front:{cls:'metal'}}}); break;
      case 'ssd':
        b = box({w:72, h:8, d:96, x:s.x, y:s.y, z:-30, c:'#20313a',
          faces:{top:{html:'<span class="label mint" style="left:10px;top:36px">SSD '+(part.gb >= 1000 ? '1 ТБ' : part.gb+' ГБ')+'</span>'}}}); break;
      case 'fan': {
        const front = slotId === 'fanF';
        b = box({w:14, h:front?110:92, d:front?110:92, x:front?-190:192, y:s.y, z:front?0:20, c:'#0b171b',
          faces:{[front ? 'right' : 'left']:{html:fan()}}}); break; }
      default: b = box({w:20,h:20,d:20,x:s.x,y:s.y,z:s.z});
    }
    g.appendChild(b);
    return g;
  }
  function cmosMesh(){
    const s = SLOTPOS.cmos;
    const g = el('b3 part'); g.dataset.slot = 'cmos';
    g.appendChild(box({w:22, h:22, d:4, x:s.x, y:s.y, z:BZ+3, c:'#c6d0d2', faces:{front:{cls:'coin'}}}));
    return g;
  }

  /* ---------- Үстел ---------- */
  function buildDesk(world){
    world.appendChild(plane({cls:'floorGrid', w:1800, h:900, x:0, y:330, z:0, axis:'y'}));
    world.appendChild(plane({cls:'shadow', w:900, h:420, x:0, y:329, z:0, axis:'y'}));
    world.appendChild(box({w:780, h:16, d:320, x:0, y:132, z:0, c:'#6B4A33', faces:{top:{cls:'deskWood'}, front:{cls:'deskTop'}}}));
    [[-370,-140],[370,-140],[-370,140],[370,140]].forEach(([x,z]) => world.appendChild(box({w:14, h:190, d:14, x, y:235, z, c:'#2a2f31'})));
  }
  /* Сыртқы құрылғы пішіні */
  const DESK_Y = 124; /* үстелдің беті */
  function periphMesh(p, extra){
    const g = el('b3 part per'); g.dataset.per = p.type;
    const add = o => g.appendChild(box(o));
    switch(p.type){
      case 'monitor': {
        const w = Math.round(p.inch*13.5), h = Math.round(w*.58), cy = DESK_Y - 46 - h/2;
        add({w:60, h:6, d:44, x:0, y:DESK_Y-3, z:-70, c:'#1a2428'});
        add({w:12, h:46, d:10, x:0, y:DESK_Y-26, z:-78, c:'#1a2428'});
        add({w, h, d:10, x:0, y:cy, z:-70, c:'#0d1619', faces:{front:{html:'<div class="screen-face'+(extra && extra.on ? ' on' : '')+'"></div>'}}});
        g.dataset.top = cy - h/2;
        break; }
      case 'keyboard': add({w:240, h:8, d:72, x:-10, y:DESK_Y-4, z:52, c:'#1a2a2f', faces:{top:{html:'<div class="keys"></div>'}}}); break;
      case 'mouse': add({w:26, h:12, d:42, x:150, y:DESK_Y-6, z:62, c:'#1d2c31', faces:{top:{c:'linear-gradient(#2c4047,#1a272b)'}}}); break;
      case 'speakers': [-1,1].forEach(sx => add({w:52, h:96, d:52, x:sx*(extra && extra.mw ? extra.mw/2+48 : 200), y:DESK_Y-48, z:-62, c:'#141e22', faces:{front:{html:'<div style="position:absolute;left:10px;right:10px;top:14px;height:32px;border-radius:50%;background:radial-gradient(circle,#2f454c,#0a1215 70%)"></div><div style="position:absolute;left:16px;right:16px;bottom:10px;height:20px;border-radius:50%;background:radial-gradient(circle,#2f454c,#0a1215 70%)"></div>'}}})); break;
      case 'headphones': g.appendChild(plane({w:70, h:70, x:300, y:DESK_Y-36, z:40, html:'<div style="position:absolute;inset:0;border-radius:50% 50% 0 0;border:7px solid #1a272b;border-bottom:0"></div><i style="position:absolute;left:-6px;bottom:0;width:22px;height:34px;border-radius:9px;background:#5FE3BF"></i><i style="position:absolute;right:-6px;bottom:0;width:22px;height:34px;border-radius:9px;background:#5FE3BF"></i>'})); break;
      case 'mic': add({w:14, h:70, d:14, x:-300, y:DESK_Y-35, z:60, c:'#222e32'}); add({w:28, h:40, d:28, x:-300, y:DESK_Y-86, z:60, c:'#3c4f55', faces:{front:{cls:'grill'}}}); add({w:46, h:6, d:46, x:-300, y:DESK_Y-3, z:60, c:'#1a2428'}); break;
      case 'webcam': add({w:44, h:16, d:18, x:0, y:(extra && extra.top ? extra.top : -90) - 10, z:-70, c:'#11191c', faces:{front:{html:'<div style="position:absolute;left:16px;top:2px;width:12px;height:12px;border-radius:50%;background:radial-gradient(circle,#5FE3BF,#0b1b1f 60%)"></div>'}}}); break;
      case 'scanner': add({w:170, h:22, d:110, x:-270, y:DESK_Y-11, z:-60, c:'#cfd6d8', faces:{top:{c:'linear-gradient(135deg,#2b3d43,#0f1c20)'}}}); break;
      case 'printer': add({w:150, h:70, d:120, x:275, y:DESK_Y-35, z:-60, c:'#dfe5e6', faces:{front:{html:'<div style="position:absolute;left:20px;right:20px;top:18px;height:8px;background:#222;border-radius:2px"></div><i style="position:absolute;right:12px;bottom:10px;width:10px;height:10px;border-radius:50%;background:#5FE3BF"></i>'}, top:{c:'linear-gradient(#f3f5f5,#c9d1d3)'}}}); break;
      case 'plotter': add({w:340, h:70, d:90, x:560, y:220, z:-40, c:'#dfe5e6', faces:{front:{html:'<div style="position:absolute;left:14px;right:14px;top:12px;height:10px;background:#1b262a;border-radius:3px"></div><span class="label" style="left:14px;bottom:10px">A0</span>'}}}); add({w:10, h:80, d:10, x:420, y:295, z:-40, c:'#333'}); add({w:10, h:80, d:10, x:700, y:295, z:-40, c:'#333'}); break;
      case 'joystick': add({w:50, h:10, d:50, x:230, y:DESK_Y-5, z:110, c:'#1a2428'}); add({w:10, h:46, d:10, x:230, y:DESK_Y-30, z:110, c:'#2b3a3f'}); add({w:20, h:20, d:20, x:230, y:DESK_Y-58, z:110, c:'#FF6B57'}); break;
      case 'wheel': g.appendChild(plane({w:90, h:90, x:-210, y:DESK_Y-56, z:105, rot:'rotateX(-25deg)', html:'<div style="position:absolute;inset:0;border-radius:50%;border:9px solid #1a272b;box-shadow:inset 0 0 0 3px #FFB547"></div><i style="position:absolute;left:41px;top:40px;width:8px;height:44px;background:#1a272b"></i>'})); add({w:40, h:20, d:30, x:-210, y:DESK_Y-10, z:100, c:'#1a2428'}); add({w:80, h:10, d:50, x:-120, y:322, z:90, c:'#1a2428'}); break;
      case 'modem': add({w:80, h:18, d:56, x:-330, y:DESK_Y-9, z:-110, c:'#f0f3f4', faces:{front:{html:'<i style="position:absolute;left:10px;top:6px;width:5px;height:5px;border-radius:50%;background:#5FE3BF"></i><i style="position:absolute;left:22px;top:6px;width:5px;height:5px;border-radius:50%;background:#FFB547"></i>'}}}); break;
      case 'router': add({w:90, h:20, d:60, x:330, y:DESK_Y-10, z:-130, c:'#121c20', faces:{front:{html:'<i style="position:absolute;left:10px;top:7px;width:5px;height:5px;border-radius:50%;background:#5FE3BF"></i><i style="position:absolute;left:22px;top:7px;width:5px;height:5px;border-radius:50%;background:#5FE3BF"></i><i style="position:absolute;left:34px;top:7px;width:5px;height:5px;border-radius:50%;background:#5FE3BF"></i>'}}}); add({w:4, h:50, d:4, x:300, y:DESK_Y-45, z:-150, c:'#121c20'}); add({w:4, h:50, d:4, x:360, y:DESK_Y-45, z:-150, c:'#121c20'}); break;
      case 'flash': add({w:30, h:6, d:12, x:-170, y:DESK_Y-3, z:95, c:'#FFB547'}); break;
    }
    return g;
  }
  function towerMesh(on){
    const g = el('b3 per'); g.dataset.per = 'tower';
    g.appendChild(box({w:150, h:300, d:250, x:-490, y:180, z:-20, c:'#0e1e24', faces:{
      right:{html:'<div style="position:absolute;inset:8px;border-radius:6px;background:linear-gradient(120deg,rgba(95,227,191,'+(on?'.35':'.08')+'),rgba(156,140,255,'+(on?'.25':'.05')+'));border:1px solid rgba(160,240,230,.3)"></div>'},
      front:{html:'<i style="position:absolute;left:50%;top:22px;width:16px;height:16px;margin-left:-8px;border-radius:50%;border:2px solid '+(on?'#5FE3BF':'#46616a')+'"></i>'}}}));
    return g;
  }

  /* ---------- Камера ---------- */
  function camera(stage, opt){
    const cam = stage.querySelector('.cam');
    const st = Object.assign({rx:-14, ry:-28, z:1}, opt || {});
    const apply = () => { cam.style.transform = 'scale('+st.z+') rotateX('+st.rx+'deg) rotateY('+st.ry+'deg)'; };
    let drag = null, moved = 0;
    stage.addEventListener('pointerdown', e => {
      if(e.button !== 0) return;
      drag = {x:e.clientX, y:e.clientY, rx:st.rx, ry:st.ry}; moved = 0;
    });
    window.addEventListener('pointermove', e => {
      if(!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
      if(moved > 6){ stage.classList.add('dragging'); try{ stage.setPointerCapture(e.pointerId); }catch(_){} }
      st.ry = drag.ry + dx*.35; st.rx = Math.max(-60, Math.min(30, drag.rx - dy*.25)); apply();
    });
    window.addEventListener('pointerup', () => { if(drag){ drag = null; setTimeout(() => stage.classList.remove('dragging'), 0); } });
    stage.addEventListener('click', e => { if(moved > 6){ e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
    stage.addEventListener('wheel', e => { e.preventDefault(); st.z = Math.max(.35, Math.min(2.2, st.z * (e.deltaY > 0 ? .92 : 1.08))); apply(); }, {passive:false});
    apply();
    return {
      st, apply,
      set(o){ Object.assign(st, o); apply(); },
      rot(d){ st.ry += d; apply(); },
      zoom(f){ st.z = Math.max(.35, Math.min(2.2, st.z*f)); apply(); }
    };
  }

  return {el, box, plane, buildCase, hotspot, mesh, cmosMesh, buildDesk, periphMesh, towerMesh, camera, SLOTPOS, BOARD_SLOTS};
})();
