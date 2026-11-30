// AulaFind · croquis múltiples, rutas (Dijkstra), escáner QR y panel de administración
const $=id=>document.getElementById(id);
const R=(c,n,r,k)=>({c,n,r,k});
const DEFMAP=()=>({id:"a1",b:"Bloque A",p:1,w:2576,h:800,bg:null,
 lanes:[{o:"h",y:245,a:140,b:1909},{o:"h",y:369,a:1909,b:2547},{o:"v",x:1909,a:245,b:560}],
 stairs:[{x:1843,y:560,w:132,h:105,t:"Escaleras",s:"Derecha: sube al piso 2"}],
 rooms:[R("A107","Aula A107",[253,47,499,153]),R("A108","Aula A108",[698,54,945,160]),R("A109","Aula A109",[1097,60,1344,167]),R("A110","Aula A110",[1530,67,1776,173]),
  R("A106","Aula A106",[140,326,386,433]),R("A105","Aula A105",[399,326,645,433]),R("A104","Aula A104",[698,333,945,439]),R("A103","Aula A103",[991,333,1238,439]),
  R("A102","Aula A102",[1270,336,1517,442]),R("A101","Aula A101",[1550,353,1796,459]),R("AUD","Auditorio",[2002,180,2249,286],"Auditorio"),R("LAB A1","Laboratorio A1",[2301,186,2547,292],"Laboratorio")],
 points:[{id:"esc",n:"Inicio de las escaleras",x:1909,y:545,face:[0,-1],photo:null,qr:false}]});
let maps=[DEFMAP()],drag=null,stream=null,raf=0;
const S={loc:null,dest:null,q:"",err:"",del:null,qp:"esc",fq:"",fb:"Todos",tab:"aulas",m:0,sel:null,pe:null,z:100,g:10};
const A=$("app"),LS="aulafind.v2",LW=60;
const H=t=>String(t).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const snap=v=>Math.round(v/S.g)*S.g;
const unit=(x,y)=>Math.abs(x)>Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)];
const cm=()=>maps[S.m]||maps[0],MP=id=>maps.find(m=>m.id===id);
const lbl=m=>m.b+" · Piso "+m.p;
const allRooms=()=>maps.flatMap(m=>m.rooms);
const rk=r=>r.mid+"_"+r.c.replace(/\W/g,"").toLowerCase();
const qrUrl=k=>location.href.split("#")[0]+"#punto-"+k;

// ====== GEOMETRÍA: cada aula y cada punto se conectan al pasillo más cercano ======
function near(m,x,y){let b=null;m.lanes.forEach((l,i)=>{const h=l.o==="h",px=h?Math.min(Math.max(x,l.a),l.b):l.x,py=h?l.y:Math.min(Math.max(y,l.a),l.b),d=Math.hypot(x-px,y-py);if(!b||d<b.d)b={i,px,py,d,h}});return b}
function fix(r,m){r.mid=m.id;r.node="r:"+r.c;const[a,b,c,d]=r.r,cx=(a+c)/2,cy=(b+d)/2,q=near(m,cx,cy);
 if(!q){r.lane=-1;r.nx=r.dx=cx;r.ny=r.dy=cy;r.gap=9999;return}
 r.lane=q.i;r.nx=Math.round(q.px);r.ny=Math.round(q.py);if(q.h){r.dx=cx;r.dy=q.py>cy?d:b}else{r.dx=q.px>cx?c:a;r.dy=cy}r.gap=Math.round(Math.hypot(r.dx-r.nx,r.dy-r.ny))}
function fixP(p,m){p.node="p:"+p.id;const q=near(m,p.x,p.y);if(q){p.lane=q.i;p.x=Math.round(q.px);p.y=Math.round(q.py)}else p.lane=-1}
function relayout(m){m.rooms.forEach(r=>fix(r,m));m.points.forEach(p=>fixP(p,m))}
maps.forEach(relayout);
let cur=JSON.stringify(maps),U=[],Rd=[];

// ====== GUARDADO / CARGA ======
function persist(t){try{localStorage.setItem(LS,t)}catch(e){alert("No se pudo guardar: el navegador no tiene espacio (¿imágenes muy pesadas?).")}}
function save(){const n=JSON.stringify(maps);if(n!==cur){U.push(cur);if(U.length>25)U.shift();Rd=[];cur=n}persist(n)}
function hist(a,b){const t=a.pop();if(!t)return;b.push(cur);cur=t;maps=JSON.parse(t);maps.forEach(relayout);S.sel=null;S.pe=null;S.dest=null;persist(t);go("admin")}
const undo=()=>hist(U,Rd),redo=()=>hist(Rd,U);
function adopt(d){if(!Array.isArray(d)||!d.length||!d.every(m=>m&&m.id&&m.b&&Array.isArray(m.rooms)&&Array.isArray(m.lanes)&&Array.isArray(m.points)))return false;
 maps=d;maps.forEach(m=>{m.stairs=m.stairs||[];relayout(m)});cur=JSON.stringify(maps);return true}
function loadLocal(){try{if(adopt(JSON.parse(localStorage.getItem(LS)||"null")))return true;
 const o=JSON.parse(localStorage.getItem("aulafind.v1")||"null");if(o&&o.rooms&&o.points){const m=DEFMAP();m.rooms=o.rooms.filter(x=>x.r).map(x=>R(x.c,x.n,x.r));m.points=o.points.map(p=>({id:p.id,n:p.n,x:p.x,y:p.y,face:p.face,photo:p.photo,qr:p.qr}));maps=[m];relayout(m);save();return true}}catch(e){}return false}
function resetAll(){if(confirm("Se borrarán los cambios guardados en este navegador y se cargará el plano publicado. ¿Continuar?")){try{localStorage.removeItem(LS)}catch(e){}location.reload()}}
function exp(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(maps)],{type:"application/json"}));a.download="aulafind.json";a.click()}
function imp(inp){const f=inp.files[0];if(!f)return;f.text().then(t=>{if(adopt(JSON.parse(t))){S.m=0;S.sel=null;S.pe=null;S.dest=null;save();go("admin")}else alert("El archivo no es un plano válido de AulaFind.")}).catch(()=>alert("No se pudo leer el archivo."))}

// ====== UBICACIONES ======
const POINTS=()=>maps.flatMap(m=>[...m.points.map(p=>[p.id,lbl(m)+" · "+p.n]),...m.rooms.map(r=>[rk(r),lbl(m)+" · Frente al aula "+r.c])]);
const ORI=k=>{for(const m of maps){const p=m.points.find(q=>q.id===k);if(p)return{n:p.n,node:p.node,face:p.face,x:p.x,y:p.y,photo:p.photo,m};
 const r=m.rooms.find(q=>rk(q)===k);if(r)return{n:"Frente al aula "+r.c,node:r.node,face:unit(r.nx-r.dx,r.ny-r.dy),x:r.nx,y:r.ny,m}}return null};
const where=()=>{const o=ORI(S.loc);return lbl(o.m)+" · "+o.n};

// ====== GRAFO Y RUTA (Dijkstra) ======
function graph(m){const n={},e={},on=m.lanes.map(()=>[]),add=(id,x,y,i)=>{n[id]=[x,y];e[id]=[];on[i].push(id)};
 m.rooms.forEach(r=>r.lane>=0&&add(r.node,r.nx,r.ny,r.lane));m.points.forEach(p=>p.lane>=0&&add(p.node,p.x,p.y,p.lane));
 m.lanes.forEach((h,i)=>{if(h.o==="h")m.lanes.forEach((v,j)=>{if(v.o==="v"&&v.x>=h.a-1&&v.x<=h.b+1&&h.y>=v.a-1&&h.y<=v.b+1){const id="x:"+i+":"+j;n[id]=[v.x,h.y];e[id]=[];on[i].push(id);on[j].push(id)}})});
 on.forEach((l,i)=>{const h=m.lanes[i].o==="h",k=id=>n[id][h?0:1];l.sort((a,b)=>k(a)-k(b));for(let t=1;t<l.length;t++){e[l[t-1]].push(l[t]);e[l[t]].push(l[t-1])}});return{n,e}}
function path(m,a,b){const{n,e}=graph(m);if(!n[a]||!n[b])return null;const d={[a]:0},p={},q=new Set(Object.keys(n));
 while(q.size){let u=null;q.forEach(i=>{if(d[i]!==undefined&&(u===null||d[i]<d[u]))u=i});if(u===null||u===b)break;q.delete(u);
  e[u].forEach(v=>{const w=d[u]+Math.hypot(n[u][0]-n[v][0],n[u][1]-n[v][1]);if(d[v]===undefined||w<d[v]){d[v]=w;p[v]=u}})}
 if(d[b]===undefined)return null;const r=[b];while(r[0]!==a)r.unshift(p[r[0]]);return r}
function steps(o,r,m,pt){const{n}=graph(m),seg=[];let f=o.face;
 for(let i=1;i<pt.length;i++){const a=n[pt[i-1]],b=n[pt[i]],dx=b[0]-a[0],dy=b[1]-a[1];if(!dx&&!dy)continue;
  const d=unit(dx,dy),L=seg[seg.length-1];if(L&&L.d[0]===d[0]&&L.d[1]===d[1])L.nodes.push(pt[i]);else seg.push({d,nodes:[pt[i]]})}
 const rel=(f,d)=>{const dot=f[0]*d[0]+f[1]*d[1],cr=f[0]*d[1]-f[1]*d[0];return dot>0?"Avanza de frente":dot<0?"Da media vuelta y avanza":cr>0?"Gira a la derecha y avanza":"Gira a la izquierda y avanza"};
 const out=[];
 seg.forEach((s,i)=>{const ps=s.nodes.map(id=>m.rooms.find(x=>x.node===id&&x.nx!==r.nx)).filter(Boolean),q=ps[ps.length-1];
  out.push(rel(f,s.d)+(q?` hasta pasar ${q.c}.`:i===seg.length-1?` hasta la puerta de ${r.c}.`:" hasta el cruce de pasillos."));f=s.d});
 const v=unit(r.dx-r.nx,r.dy-r.ny);out.push(`La puerta de ${r.c} queda a tu ${f[0]*v[1]-f[1]*v[0]>0?"derecha":"izquierda"}.`);return out}

function issues(m){const{n,e}=graph(m),seen={},cs=[],out=[];Object.keys(n).forEach(id=>{if(seen[id])return;const c=[id];seen[id]=1;for(let i=0;i<c.length;i++)e[c[i]].forEach(v=>{if(!seen[v]){seen[v]=1;c.push(v)}});cs.push(c)});
 const main=new Set(cs.sort((a,b)=>b.length-a.length)[0]||[]);
 m.rooms.forEach(r=>{const s=!n[r.node]?"no tiene ningún pasillo cerca":r.gap>220?"está lejos del pasillo: acércala":!main.has(r.node)?"su pasillo no se conecta con el resto":"";if(s)out.push({t:"r",k:r.c,x:r,s})});
 m.points.forEach(p=>{if(!n[p.node]||!main.has(p.node))out.push({t:"p",k:p.n,x:p,s:"no está sobre un pasillo conectado"})});return out}
const warn=m=>{const is=issues(m);return is.length?`<div class="err" role="alert" style="margin-top:10px"><b>⚠ ${is.length} aviso(s) en el croquis:</b><ul style="margin:6px 0 0;padding-left:18px">${is.map(i=>`<li>${i.t==="r"?"Aula ":"Punto "}${H(i.k)}: ${i.s}.</li>`).join("")}</ul></div>`:`<p class="small" style="text-align:left;margin-top:10px;color:var(--gt)">✓ Todas las aulas y puntos están conectados a un pasillo.</p>`};

// ====== MAPA (SVG) ======
function map(o,r,full,m,pt){const{n}=graph(m),P=r&&pt?[[o.x,o.y],...pt.map(i=>n[i]),[r.dx,r.dy]]:o?[[o.x,o.y]]:[];
 let x0=0,y0=0,x1=m.w,y1=m.h;
 if(!full){const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);x0=Math.min(...xs)-230;x1=Math.max(...xs)+230;y0=Math.min(...ys)-220;y1=Math.max(...ys)+290;
  if(x1-x0<1000){const c=(x0+x1)/2;x0=c-500;x1=c+500}if(y1-y0<560){const c=(y0+y1)/2;y0=c-280;y1=c+280}}
 const ed=full&&S.tab==="mapas",bad=new Set(ed?issues(m).map(i=>i.x):[]),st=(q,hl)=>{let t=!hl&&TIPOS[q.k]?"fill:"+TIPOS[q.k]+";":"";if(bad.has(q))t+="stroke:#DC2626;stroke-width:7;";return t?` style="${t}"`:""};
 const w=x1-x0,h=y1-y0,fs='style="font-size:38px"';
 let s=`<div class="mapw" data-f="${o?(o.x-x0)/w:0}" style="overflow-x:auto"><svg class="map" style="width:${full?S.z+"%":`max(100%,${Math.round(w*.26)}px)`}" viewBox="${x0} ${y0} ${w} ${h}"${full?' id="am"':""} role="img" aria-label="Plano de ${H(lbl(m))}">`;
 if(full&&S.tab==="mapas"&&m.bg)s+=`<image href="${m.bg}" x="0" y="0" width="${m.w}" height="${m.h}" opacity=".4" preserveAspectRatio="none"/>`;
 if(full)s+=`<defs><pattern id="gr" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="var(--bd)" stroke-width="1"/></pattern></defs><rect width="${m.w}" height="${m.h}" fill="url(#gr)" stroke="var(--bd)" stroke-width="4"/>`;
 m.lanes.forEach(l=>{s+=l.o==="h"?`<rect x="${l.a}" y="${l.y-LW}" width="${l.b-l.a}" height="${2*LW}" class="cor"/><text x="${(l.a+l.b)/2}" y="${l.y+17}" text-anchor="middle" class="rt" style="font-size:34px;opacity:.55">${H(l.n||"Pasillo")}</text>`:`<rect x="${l.x-LW}" y="${l.a}" width="${2*LW}" height="${l.b-l.a}" class="cor"/>`});
 m.stairs.forEach(t=>{s+=`<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" class="r"/>`;for(let i=1;i<6;i++){const y=t.y+i*t.h/6;s+=`<line x1="${t.x}" x2="${t.x+t.w}" y1="${y}" y2="${y}" stroke="var(--bd)" stroke-width="3"/>`}
  s+=`<text x="${t.x+t.w/2}" y="${t.y+t.h+50}" text-anchor="middle" class="rt" ${fs}>${H(t.t)}</text>${t.s?`<text x="${t.x+t.w/2}" y="${t.y+t.h+97}" text-anchor="middle" class="rt" style="font-size:30px;opacity:.75">${H(t.s)}</text>`:""}`});
 m.rooms.forEach(q=>{const hl=r&&r.c===q.c&&r.mid===q.mid,[a,b,c,d]=q.r;
  s+=`<rect x="${a}" y="${b}" width="${c-a}" height="${d-b}" rx="8" class="r${hl?" hl":""}"${st(q,hl)}/><text x="${(a+c)/2}" y="${(b+d)/2+13}" text-anchor="middle" class="rt${hl?" hl":""}" ${fs}>${H(q.c)}</text>`});
 if(ed){m.rooms.forEach(q=>{if(q.lane>=0)s+=`<line x1="${q.dx}" y1="${q.dy}" x2="${q.nx}" y2="${q.ny}" style="stroke:var(--gt)" stroke-width="5" stroke-dasharray="10 6"/><circle cx="${q.dx}" cy="${q.dy}" r="13" style="fill:var(--gt)" stroke="#fff" stroke-width="3"/>`});
  m.points.forEach(p=>{s+=`<circle cx="${p.x}" cy="${p.y}" r="18" fill="#2563EB" stroke="#fff" stroke-width="5"/>`})}
 if(r&&pt){s+=`<path d="M${P.map(p=>p.join(" ")).join("L")}" fill="none" style="stroke:var(--gt)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M${r.dx} ${r.dy-30}l26 30-26 30-26-30z" fill="#F5B93A" stroke="#14201A" stroke-width="5"/>`}
 if(o){const left=o.x-x0>420;s+=`<circle cx="${o.x}" cy="${o.y}" r="22" fill="#2563EB" stroke="#fff" stroke-width="6"/><text x="${o.x+(left?-36:36)}" y="${o.y+12}" text-anchor="${left?"end":"start"}" class="me" ${fs}>${full?"QR aquí":"Tú estás aquí"}</text>`}
 return s+"</svg></div>"+(r&&pt?`<p class="small">Desliza el plano para ver todo el recorrido.</p>`:"")}

// ====== PANTALLAS DEL ESTUDIANTE ======
const hd=(t,back)=>`<header>${back?`<button aria-label="Volver" onclick="go('${back}')">‹</button>`:`<span aria-hidden="true">📍</span>`}${t}</header>`;
const stp=n=>`<div class="step"><span>Paso <b>${n}</b> de 3 · ${["Ubicación","Aula","Ruta"][n-1]}</span><span class="bars">${[1,2,3].map(i=>`<i class="${i<=n?"on":""}"></i>`).join("")}</span></div>`;
const ERR="No pudimos leer el código QR o la cámara no está disponible. Elige dónde estás.";
const V={
home:()=>hd("AulaFind")+stp(1)+`<main><h1>¿Dónde estás ahora?</h1><p style="text-align:center">Escanea el código QR más cercano y te mostramos cómo llegar a tu aula.</p>
 <div class="card"><h2>Busca el letrero con el código QR</h2><p>Está en los pasillos y al inicio de las escaleras de cada piso.</p></div><div class="sp"></div>
 <button class="btn" onclick="scan()">📷 Escanear código QR</button><button class="btn sec" onclick="go('manual')">☰ Elegir ubicación manualmente</button>
 <p class="small">No necesitas crear una cuenta.</p><a class="lnk" href="#admin">Acceso administrador</a></main>`,
scan:()=>hd("Escanear código QR","home")+`<main><video id="v" playsinline muted></video><canvas id="cv" hidden></canvas><p class="small" role="status">Apunta la cámara al código QR del letrero</p>
 <button class="btn sec" onclick="go('manual')">☰ Elegir ubicación manualmente</button><a class="lnk" href="#" onclick="event.preventDefault();hit('#punto-esc')">Probar con un QR de ejemplo</a></main>`,
conf:()=>{const o=ORI(S.loc);return hd("Confirmar ubicación","home")+stp(1)+`<main><div class="card ok"><h2>✓ Ubicación detectada</h2>
 <div class="row"><span>Edificio</span><b>${H(o.m.b)}</b></div><div class="row"><span>Piso</span><b>${o.m.p}</b></div><div class="row"><span>Punto</span><b>${H(o.n)}</b></div></div>
 <p>Comprueba que coincida con el letrero que ves a tu alrededor.</p>${S.loc==="esc"?`<div class="card"><b>Cómo reconocerlo:</b> verás una sola escalera dividida en dos tramos, izquierdo y derecho, con un descanso en el medio. Es la misma escalera; el tramo derecho sube al piso 2.</div>`:""}${o.photo?`<img src="${o.photo}" alt="Foto del punto de referencia" style="width:100%;border-radius:12px">`:""}<div class="card">${map(o,null,false,o.m)}</div><div class="sp"></div>
 <button class="btn" onclick="go('search')">Sí, es mi ubicación</button><button class="btn sec" onclick="go('manual')">No es mi ubicación</button></main>`},
manual:()=>hd("Ubicación manual","home")+stp(1)+`<main>${S.err?`<div class="err" role="alert">⚠ ${S.err}</div>`:""}
 <div><label for="e">Edificio</label><select id="e" onchange="man(1)">${[...new Set(maps.map(m=>m.b))].map(b=>`<option>${H(b)}</option>`).join("")}</select></div><div><label for="pi">Piso</label><select id="pi" onchange="man()"></select></div>
 <div><label for="pr">Punto de referencia</label><select id="pr"></select>
 <p class="small" style="text-align:left;margin-top:4px">Elige el letrero o aula más cercana para ubicarte con más precisión.</p></div><div class="sp"></div>
 <button class="btn" onclick="manGo()">Continuar</button></main>`,
search:()=>hd("Buscar aula","home")+stp(2)+`<main><div class="card" style="padding:10px">📍 Estás en: <b>${H(where())}</b></div>
 <div><label for="q">Código o nombre del aula</label><input id="q" value="${H(S.q)}" placeholder="Ej.: A104 o Laboratorio" autocomplete="off" oninput="S.q=this.value;sugg()"></div>
 <div id="sg" class="sg"></div><div class="sp"></div>
 <button class="btn" id="go" onclick="go('route')" ${S.dest?"":"disabled"}>Ver cómo llegar</button></main>`,
route:()=>{const o=ORI(S.loc),d=S.dest,dm=MP(d.mid),same=o.m.id===dm.id,pt=same?path(dm,o.node,d.node):null,st=pt?steps(o,d,dm,pt):[];
 const body=pt?`<div class="card">${map(o,d,false,dm,pt)}<div class="leg"><span><b style="color:var(--blue)">●</b>Tú estás aquí</span><span><b style="color:#C98A00">◆</b>Destino</span><span><b style="color:var(--gt)">━</b>Ruta</span></div></div>
  ${st.map((t,i)=>`<div class="st"><i>${i+1}</i><span>${t}</span></div>`).join("")}`
  :same?`<div class="err" role="alert">No hay un camino en el plano entre tu ubicación y esa aula. Avisa al administrador.</div><div class="card">${map(o,null,false,o.m)}</div>`
  :`<div class="card ok"><b>El aula ${H(d.c)} está en ${H(lbl(dm))}.</b><p style="color:var(--tx);margin-top:6px">Tú estás en ${H(lbl(o.m))}. Sube o baja de piso (o cambia de bloque), busca el código QR más cercano y escanéalo para recibir las indicaciones.</p></div><div class="card">${map(o,null,false,o.m)}</div>`;
 return hd("Cómo llegar","search")+stp(3)+`<main><div class="card" style="display:flex;justify-content:space-between;gap:8px"><div><b>${H(d.c)} · ${H(d.n)}</b><br><small style="color:var(--mut)">${H(lbl(dm))}</small></div><button class="sm" onclick="go('search')">Cambiar</button></div>
 ${body}<div class="sp"></div><button class="btn sec" onclick="S.dest=null;S.q='';go('search')">Buscar otra aula</button><button class="btn sec" onclick="scan()">📷 Me perdí: escanear otro QR</button></main>`},
admin:()=>{const tabs=[["aulas","Aulas"],["mapas","Mapas"],["puntos","Puntos de ubicación"],["qr","Códigos QR"]];
 return `<header><span aria-hidden="true">📍</span>AulaFind · Panel de administración<span style="margin-left:auto;font-weight:400;font-size:14px">Administrador · <a href="#" style="color:#fff">Salir</a></span></header>
 <main><nav class="card noprint" aria-label="Secciones">${tabs.map(([k,t])=>`<button class="tab${S.tab===k?" on":""}" onclick="S.tab='${k}';go('admin',1)">${t}</button>`).join("")}</nav><section class="card">${AD[S.tab]()}</section></main>`}
};

// ====== LÓGICA DEL ESTUDIANTE ======
function go(s,top){stopCam();if(["conf","search","route"].includes(s)&&!ORI(S.loc))s="home";if(s==="route"&&!S.dest)s="search";if(S.m>=maps.length)S.m=0;
 const keep=s==="admin"&&A.className==="adm"&&!top,y=window.scrollY,sl=[...document.querySelectorAll(".mapw")].map(e=>e.scrollLeft);
 A.className=s==="admin"?"adm":"";A.innerHTML=V[s]();window.scrollTo(0,keep?y:0);
 document.querySelectorAll(".mapw").forEach((el,i)=>{el.scrollLeft=keep&&sl[i]!==undefined?sl[i]:+el.dataset.f*el.scrollWidth-el.clientWidth/3});
 if(s==="search")sugg();if(s==="manual")man(1);
 if(s==="admin"){adminList();drawQR();if(S.tab==="mapas")bindEd();if(S.tab==="puntos"){const pw=$("pmw");if(pw)pw.onclick=movePoint}}}
function man(r){const pi=$("pi"),pr=$("pr");if(r)pi.innerHTML=maps.filter(m=>m.b===$("e").value).map(m=>`<option value="${m.id}">Piso ${m.p}</option>`).join("");
 const m=MP(pi.value);pr.innerHTML=[...m.points.map(p=>[p.id,p.n]),...m.rooms.map(x=>[rk(x),"Frente al aula "+x.c])].map(([k,t])=>`<option value="${k}">${H(t)}</option>`).join("")}
function manGo(){const v=$("pr").value;if(!v){S.err="Este piso todavía no tiene puntos de ubicación. Elige otro piso.";return go("manual")}S.err="";S.loc=v;go("search")}
function sugg(){const q=norm(S.q),o=ORI(S.loc),el=$("sg");if(!el)return;
 const l=allRooms().filter(r=>!q||norm(r.c+" "+r.n+" "+MP(r.mid).b).includes(q)).sort((a,b)=>(b.mid===o.m.id)-(a.mid===o.m.id)),on=r=>S.dest===r;
 el.innerHTML=l.length?l.map(r=>`<button class="res${on(r)?" sel":""}" onclick="pick('${rk(r)}')"><span aria-hidden="true">🚪</span><span style="flex:1"><b>${H(r.c)} · ${H(r.n)}</b><small>${H(lbl(MP(r.mid)))}</small></span>${on(r)?"✓":""}</button>`).join(""):`<p role="status">¿No aparece? Revisa el código o escribe parte del nombre.</p>`;
 const g=$("go");if(g)g.disabled=!S.dest}
function pick(k){S.dest=allRooms().find(r=>rk(r)===k)||null;sugg()}
function stopCam(){cancelAnimationFrame(raf);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
async function scan(){go("scan");
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});const v=$("v");v.srcObject=stream;await v.play();
  const c=$("cv"),x=c.getContext("2d",{willReadFrequently:true});
  const tick=()=>{if(!stream)return;if(v.readyState===4){c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);const d=x.getImageData(0,0,c.width,c.height),k=jsQR(d.data,c.width,c.height);if(k&&k.data){hit(k.data);return}}raf=requestAnimationFrame(tick)};tick()
 }catch(e){S.err=ERR;go("manual")}}
function hit(t){const m=String(t).match(/#punto-(\w+)/);
 if(m&&ORI(m[1])){S.err="";S.loc=m[1];go("conf")}else{S.err=ERR;go("manual")}}

// ====== PANEL DE ADMINISTRACIÓN ======
const hd2=(t,btn)=>`<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;margin-bottom:8px"><div><b>${t[0]}</b><p class="small" style="text-align:left">${t[1]}</p></div>${btn}</div>`;
const msel=()=>`<select aria-label="Croquis" style="width:auto;flex:1;min-width:180px" onchange="S.m=+this.value;S.sel=null;S.pe=null;go('admin')">${maps.map((x,i)=>`<option value="${i}" ${i===S.m?"selected":""}>${H(lbl(x))}</option>`).join("")}</select>`;
const fld=(id,l,v,num)=>`<div><label for="${id}">${l}</label><input id="${id}" ${num?'type="number" step="10" ':""}value="${H(v)}"></div>`;
const AD={
aulas:()=>`<div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap"><input placeholder="Buscar por código o nombre" value="${H(S.fq)}" oninput="S.fq=this.value;adminList()" id="fq" style="flex:1;min-width:160px"><select id="fb" aria-label="Edificio" style="width:auto" onchange="S.fb=this.value;adminList()"><option>Todos</option>${[...new Set(maps.map(m=>m.b))].map(b=>`<option ${S.fb===b?"selected":""}>${H(b)}</option>`).join("")}</select><button class="btn" style="width:auto;padding:0 16px;white-space:nowrap" onclick="addItem('r')">+ Nueva aula</button></div>
 <div style="overflow-x:auto"><table><thead><tr><th>Código</th><th>Nombre</th><th>Edificio</th><th>Piso</th><th>Acciones</th></tr></thead><tbody id="tb"></tbody></table></div><p class="small" style="margin-top:10px">Al eliminar se pide confirmación. Para mover un aula o cambiar su tamaño usa la sección Mapas.</p>`,
mapas:()=>{const m=cm();return hd2(["Croquis de pisos y bloques","Diseña el plano: aulas, pasillos y escaleras. Toca un elemento para editarlo, arrástralo para moverlo y usa el cuadro azul para cambiar su tamaño."],"")+
 `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">${msel()}<button class="sm" onclick="newMap(0)">+ Nuevo croquis</button><button class="sm" onclick="newMap(1)">Duplicar</button><button class="sm d" onclick="delMap()">Eliminar croquis</button></div>
 <div class="frm card" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));align-items:end">${fld("kb","Bloque",m.b)}${fld("kp","Piso",m.p,1)}${fld("kw","Ancho del plano",m.w,1)}${fld("kh","Alto del plano",m.h,1)}<button class="sm" onclick="saveMap()">Guardar croquis</button></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><label for="bg" style="margin:0">Imagen de fondo para calcar (solo se ve aquí):</label><input type="file" id="bg" accept="image/*" style="width:auto;min-height:44px;padding:8px" onchange="img(this,1600,d=>cm().bg=d)">${m.bg?`<button class="sm d" onclick="cm().bg=null;save();go('admin')">Quitar imagen</button>`:""}</div>
 ${S.gen?genForm():""}<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="sm" onclick="S.gen=!S.gen;go('admin')">✨ Generar piso</button><button class="sm" onclick="addItem('r')">+ Aula</button><button class="sm" onclick="addItem('h')">+ Pasillo horizontal</button><button class="sm" onclick="addItem('v')">+ Pasillo vertical</button><button class="sm" onclick="addItem('s')">+ Escalera</button><button class="sm" onclick="zoom(-50)">− Zoom</button><button class="sm" onclick="zoom(50)">+ Zoom</button><button class="sm" onclick="undo()">↶ Deshacer</button><button class="sm" onclick="redo()">↷ Rehacer</button><select aria-label="Cuadrícula" style="width:auto;min-height:44px" onchange="S.g=+this.value">${[10,20,50,100].map(v=>`<option value="${v}" ${S.g===v?"selected":""}>Cuadrícula ${v}</option>`).join("")}</select></div>
 <div class="card" style="padding:8px;margin-bottom:10px"><div id="mb">${map(null,null,true,m)}</div></div><div id="ef"></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="sm" onclick="exp()">Exportar plano (.json)</button><label class="sm" style="display:inline-flex;align-items:center;margin:0;cursor:pointer">Importar plano<input type="file" accept=".json,application/json" hidden onchange="imp(this)"></label><button class="sm d" onclick="resetAll()">Restaurar plano publicado</button></div>
 <p class="small" style="text-align:left;margin-top:6px">Los cambios se guardan en este navegador. Para que los estudiantes los vean, exporta el plano y súbelo como <b>data/aulafind.json</b> junto con la aplicación.</p>`},
puntos:()=>{const m=cm(),p=S.pe!==null?m.points[S.pe]:null,fc=[["0,-1","Arriba del plano"],["0,1","Abajo del plano"],["-1,0","Izquierda del plano"],["1,0","Derecha del plano"]];
 return hd2(["Puntos de ubicación","Sitios donde se coloca un código QR. Elige uno para editarlo."],`<button class="sm" onclick="addPoint()">+ Nuevo punto</button>`)+`<div style="display:flex;margin-bottom:8px">${msel()}</div><div class="sg" style="margin-bottom:10px">${m.points.map((q,i)=>`<button class="res${S.pe===i?" sel":""}" onclick="S.pe=${i};go('admin')"><span aria-hidden="true">📍</span><span style="flex:1"><b>${H(q.n)}</b><small>${H(lbl(m))} · ${q.photo?"con foto":"sin foto"}</small></span></button>`).join("")}</div>
 ${p?`<div class="card"><div class="frm" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><div><label for="pn">Nombre del punto</label><input id="pn" value="${H(p.n)}"></div><div><label for="pf">El estudiante mira hacia</label><select id="pf">${fc.map(([v,t])=>`<option value="${v}" ${p.face.join()===v?"selected":""}>${t}</option>`).join("")}</select></div></div>
 <label for="ph">Foto de referencia (la ve el estudiante al confirmar)</label><input type="file" id="ph" accept="image/*" onchange="img(this,720,d=>cm().points[S.pe].photo=d)">${p.photo?`<img src="${p.photo}" alt="Foto del punto" style="width:100%;max-width:320px;border-radius:12px;margin-top:8px">`:""}
 <p class="small" style="text-align:left;margin:8px 0">Para mover el punto, haz clic en un pasillo del plano.</p><div id="pmw" style="margin-bottom:8px">${map({x:p.x,y:p.y},null,true,m)}</div>
 <div style="display:flex;gap:8px"><button class="sm" onclick="savePoint()">Guardar punto</button><button class="sm d" onclick="delPoint()">Eliminar punto</button></div></div>`:""}`},
qr:()=>{const P=POINTS();if(!P.some(x=>x[0]===S.qp))S.qp=P[0]?P[0][0]:"";
 return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;align-items:start"><div><b>Estado de los códigos</b><table><thead><tr><th>Punto</th><th>Impreso y colocado</th></tr></thead><tbody>${maps.flatMap((m,mi)=>m.points.map((q,i)=>`<tr><td>${H(lbl(m))} · ${H(q.n)}</td><td><input type="checkbox" aria-label="Impreso y colocado: ${H(q.n)}" ${q.qr?"checked":""} onchange="maps[${mi}].points[${i}].qr=this.checked;save()" style="width:26px;min-height:26px"></td></tr>`)).join("")}</tbody></table><p class="small" style="text-align:left;margin-top:8px">El selector también permite generar un QR frente a cada aula.</p></div>
 <div><h2>Generar código QR</h2><label for="qs">Punto de ubicación</label><select id="qs" onchange="S.qp=this.value;drawQR()">${P.map(([k,t])=>`<option value="${k}" ${S.qp===k?"selected":""}>${H(t)}</option>`).join("")}</select>
 <div id="qr" style="display:grid;place-items:center;padding:14px;background:#fff;border-radius:12px;margin:12px 0"></div><p id="ql" class="small" style="word-break:break-all"></p><button class="btn" style="margin-top:8px" onclick="drawQR()">Generar QR</button><button class="btn sec" style="margin-top:8px" onclick="printQR()">🖨 Imprimir hoja con QR grande</button></div></div>`}};
function say(t,ok){const m=$("msg");if(m)m.innerHTML="<b style='color:"+(ok?"var(--gt)":"var(--errt)")+"'>"+(ok?"✓ ":"⚠ ")+t+"</b>"}
function pt(ev){const sv=$("am"),p=sv.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform(sv.getScreenCTM().inverse());return[q.x,q.y]}
function adminList(){const f=norm(S.fq),tb=$("tb");if(!tb)return;let h="";
 maps.forEach((m,mi)=>{if(S.fb!=="Todos"&&m.b!==S.fb)return;m.rooms.forEach((r,i)=>{if(f&&!norm(r.c+r.n).includes(f))return;
  h+=`<tr><td><b>${H(r.c)}</b></td><td>${H(r.n)}</td><td>${H(m.b)}</td><td>${m.p}</td><td><button class="sm" onclick="S.m=${mi};S.sel={t:'r',i:${i}};S.tab='mapas';go('admin')">Editar</button> <button class="sm d" onclick="delRoom(${mi},${i})">${S.del==="a"+mi+"."+i?"¿Seguro?":"Eliminar"}</button></td></tr>`})});tb.innerHTML=h}
function delRoom(mi,i){const k="a"+mi+"."+i,m=maps[mi];if(S.del===k){const x=m.rooms.splice(i,1)[0];if(S.dest===x)S.dest=null;S.del=null;S.sel=null;save()}else S.del=k;adminList()}

// --- editor del croquis: aulas ("r"), escaleras ("s") y pasillos ("l") ---
const BX=(t,x)=>t==="r"?x.r:t==="s"?[x.x,x.y,x.x+x.w,x.y+x.h]:x.o==="h"?[x.a,x.y-LW,x.b,x.y+LW]:[x.x-LW,x.a,x.x+LW,x.b];
const LST=(m,t)=>t==="r"?m.rooms:t==="s"?m.stairs:m.lanes;
function setBX(t,x,b,m){if(t==="r")x.r=b;else if(t==="s"){x.x=b[0];x.y=b[1];x.w=b[2]-b[0];x.h=b[3]-b[1]}else if(x.o==="h"){x.a=b[0];x.b=b[2];x.y=b[1]+LW}else{x.x=b[0]+LW;x.a=b[1];x.b=b[3]}relayout(m)}
function ov(){const sv=$("am");if(!sv)return;const m=cm(),sc=sv.getBoundingClientRect().width/m.w||.3,hs=Math.round(Math.min(120,Math.max(30,30/sc)));let g="",hh="";
 ["l","s","r"].forEach(t=>LST(m,t).forEach((x,i)=>{const b=BX(t,x),on=S.sel&&S.sel.t===t&&S.sel.i===i,at=`data-t="${t}" data-i="${i}"`;
  g+=`<rect ${at} x="${b[0]}" y="${b[1]}" width="${b[2]-b[0]}" height="${b[3]-b[1]}" fill="transparent" stroke="${on?"#2563EB":"none"}" stroke-width="${Math.round(3/sc)}" style="cursor:move"/>`;
  if(on)hh+=`<rect ${at} data-h="1" x="${b[2]-hs}" y="${b[3]-hs}" width="${hs}" height="${hs}" rx="${hs/5}" fill="#2563EB" stroke="#fff" stroke-width="${Math.round(2/sc)}" style="cursor:nwse-resize"/>`}));
 sv.insertAdjacentHTML("beforeend",g+hh)}
const ef=()=>ef0()+warn(cm());
const TIPOS={"Aula":"","Laboratorio":"rgba(37,99,235,.22)","Auditorio":"rgba(124,58,237,.22)","Oficina":"rgba(245,185,58,.3)","Baño":"rgba(120,120,120,.3)","Otro":"rgba(220,80,80,.2)"};
function ef0(){const m=cm(),s=S.sel,x=s&&LST(m,s.t)[s.i];if(!x)return`<p class="small" role="status">Selecciona un aula, pasillo o escalera en el plano para editarlo. Atajos: flechas mueven (Shift = más), Supr elimina, Ctrl+Z deshace.</p>`;
 const b=BX(s.t,x),W=b[2]-b[0],Hh=b[3]-b[1],bt=(t,f)=>`<button class="sm" onclick="${f}">${t}</button>`,
 f=(s.t==="r"?fld("fc","Código",x.c)+fld("fn","Nombre",x.n)+`<div><label for="fk">Tipo</label><select id="fk">${Object.keys(TIPOS).map(k=>`<option ${(x.k||"Aula")===k?"selected":""}>${k}</option>`).join("")}</select></div>`+fld("fw","Ancho",W,1)+fld("fh","Alto",Hh,1)
  :s.t==="s"?fld("fc","Texto",x.t)+fld("fn","Subtexto",x.s||"")+fld("fw","Ancho",W,1)+fld("fh","Alto",Hh,1)
  :fld("fc","Nombre",x.n||"Pasillo")+fld("fw","Largo",x.o==="h"?W:Hh,1))+fld("fx","Posición X",b[0],1)+fld("fy","Posición Y",b[1],1);
 return`<div class="frm card" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${f}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">${bt("Guardar cambios","saveSel()")}${bt("⟲ Girar","rot()")}${bt("Duplicar","dup()")}<button class="sm d" onclick="delSel()">${S.del===s.t+s.i?"¿Seguro?":"Eliminar"}</button></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="small">Mover:</span>${bt("←","nudge(-1,0)")}${bt("↑","nudge(0,-1)")}${bt("↓","nudge(0,1)")}${bt("→","nudge(1,0)")}</div><p id="msg" class="small" role="status" style="text-align:left;margin-top:6px"></p>`}
function redraw(){const mb=$("mb");if(!mb)return;const w=mb.querySelector(".mapw"),sl=w?w.scrollLeft:0;mb.innerHTML=map(null,null,true,cm());ov();const w2=mb.querySelector(".mapw");if(w2)w2.scrollLeft=sl}
function bindEd(){$("mb").onpointerdown=down;ov();$("ef").innerHTML=ef()}
function down(ev){const t=ev.target;if(!t.dataset||t.dataset.i===undefined){S.sel=null;redraw();$("ef").innerHTML=ef();return}
 ev.preventDefault();S.sel={t:t.dataset.t,i:+t.dataset.i};S.del=null;drag={h:!!t.dataset.h,p:pt(ev),b:[...BX(S.sel.t,LST(cm(),S.sel.t)[S.sel.i])]};redraw();$("ef").innerHTML=ef()}
function mv(ev){if(!drag||!S.sel)return;const m=cm(),{t,i}=S.sel,x=LST(m,t)[i],q=pt(ev),dx=q[0]-drag.p[0],dy=q[1]-drag.p[1],o=drag.b,
 mn=t==="l"?(x.o==="h"?[150,120]:[120,150]):t==="s"?[60,60]:[100,60];
 setBX(t,x,drag.h?[o[0],o[1],Math.max(o[0]+mn[0],snap(o[2]+dx)),Math.max(o[1]+mn[1],snap(o[3]+dy))]:[snap(o[0]+dx),snap(o[1]+dy),snap(o[2]+dx),snap(o[3]+dy)],m);redraw()}
function up(){if(!drag)return;drag=null;save();const e=$("ef");if(e)e.innerHTML=ef()}
function saveSel(){const m=cm(),{t,i}=S.sel,x=LST(m,t)[i],g=id=>{const e=$(id);return e?e.value:""},n=id=>Math.round(+g(id));
 if(t==="r"){const c=g("fc").trim(),nm=g("fn").trim();if(!c||!nm||m.rooms.some(y=>y!==x&&y.c===c))return say("Escribe un código y un nombre que no estén repetidos.");x.c=c;x.n=nm;x.k=g("fk")}
 if(t==="s"){x.t=g("fc");x.s=g("fn")}if(t==="l")x.n=g("fc").trim()||"Pasillo";
 const o=BX(t,x);let W=n("fw")||o[2]-o[0],Hh=t==="l"?0:n("fh")||o[3]-o[1];
 if(t==="l"){const L=Math.max(150,W);W=x.o==="h"?L:2*LW;Hh=x.o==="h"?2*LW:L}else{W=Math.max(60,W);Hh=Math.max(60,Hh)}
 const X=n("fx"),Y=n("fy");setBX(t,x,[X,Y,X+W,Y+Hh],m);save();redraw();$("ef").innerHTML=ef();say("Cambios guardados.",1)}
function nudge(a,b){if(!S.sel)return;const m=cm(),{t,i}=S.sel,x=LST(m,t)[i],o=BX(t,x),dx=a*S.g,dy=b*S.g;setBX(t,x,[o[0]+dx,o[1]+dy,o[2]+dx,o[3]+dy],m);save();redraw();$("ef").innerHTML=ef()}
function rot(){const m=cm(),{t,i}=S.sel,x=LST(m,t)[i],o=BX(t,x),cx=(o[0]+o[2])/2,cy=(o[1]+o[3])/2,W=o[2]-o[0],Hh=o[3]-o[1];
 if(t==="l"){const L=x.o==="h"?W:Hh;if(x.o==="h"){x.o="v";x.x=Math.round(cx);x.a=Math.round(cy-L/2);x.b=Math.round(cy+L/2);delete x.y}else{x.o="h";x.y=Math.round(cy);x.a=Math.round(cx-L/2);x.b=Math.round(cx+L/2);delete x.x}relayout(m)}
 else setBX(t,x,[Math.round(cx-Hh/2),Math.round(cy-W/2),Math.round(cx+Hh/2),Math.round(cy+W/2)],m);
 save();redraw();$("ef").innerHTML=ef()}
function dup(){const m=cm(),{t,i}=S.sel,L=LST(m,t),x=JSON.parse(JSON.stringify(L[i])),o=BX(t,x),c=x.c;let k=2;
 if(t==="r"){while(m.rooms.some(r=>r.c===x.c))x.c=c+"-"+k++;x.n+=" (copia)"}
 L.push(x);S.sel={t,i:L.length-1};setBX(t,x,[o[0]+40,o[1]+40,o[2]+40,o[3]+40],m);save();go("admin")}
addEventListener("keydown",e=>{if(S.tab!=="mapas"||!$("am")||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;const k=e.key,d=e.shiftKey?5:1,v={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]}[k];
 if(e.ctrlKey||e.metaKey){if(k==="z"||k==="Z"){e.preventDefault();e.shiftKey?redo():undo()}else if(k==="y"){e.preventDefault();redo()}return}
 if(v&&S.sel){e.preventDefault();nudge(...v)}else if((k==="Delete"||k==="Backspace")&&S.sel){e.preventDefault();delSel()}});
function delSel(){const m=cm(),{t,i}=S.sel,k=t+i;if(S.del===k){const x=LST(m,t).splice(i,1)[0];if(S.dest===x)S.dest=null;S.sel=null;S.del=null;relayout(m);save();go("admin")}else{S.del=k;$("ef").innerHTML=ef()}}
function addItem(t){const m=cm(),L=(m.b.trim().slice(-1)||"A").toUpperCase();let x,k=1,c,n=m.rooms.length%8;
 if(t==="r"){do{c=L+m.p+String(k++).padStart(2,"0")}while(m.rooms.some(r=>r.c===c));x={c,n:"Aula "+c,r:[60+n*280,m.h-160,306+n*280,m.h-54]};m.rooms.push(x);S.sel={t:"r",i:m.rooms.length-1}}
 else if(t==="s"){m.stairs.push({x:60,y:m.h-300,w:132,h:105,t:"Escaleras",s:""});S.sel={t:"s",i:m.stairs.length-1}}
 else{m.lanes.push(t==="h"?{o:"h",y:Math.min(m.h-100,120+m.lanes.length*200),a:100,b:Math.min(m.w-100,1200)}:{o:"v",x:Math.min(m.w-100,120+m.lanes.length*200),a:100,b:Math.min(m.h-100,600)});S.sel={t:"l",i:m.lanes.length-1}}
 relayout(m);save();S.tab="mapas";go("admin")}
const genForm=()=>`<div class="card" style="margin-bottom:10px"><b>Generar piso automáticamente</b><p class="small" style="text-align:left;margin-bottom:8px">Crea un pasillo central con aulas a ambos lados, ya alineadas y conectadas. Después ajusta lo que sea distinto.</p><div class="frm" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${fld("gt","Aulas arriba",6,1)}${fld("gb","Aulas abajo",6,1)}${fld("gw","Ancho de cada aula",250,1)}${fld("gh","Alto de cada aula",110,1)}</div>
 <label style="font-weight:400"><input type="checkbox" id="gs" checked style="width:22px;min-height:22px;vertical-align:middle"> Añadir escalera con su punto QR al final</label><label style="font-weight:400"><input type="checkbox" id="gc" checked style="width:22px;min-height:22px;vertical-align:middle"> Reemplazar lo que hay en este croquis</label>
 <div style="display:flex;gap:8px;margin-top:8px"><button class="sm" onclick="genFloor()">Generar</button><button class="sm" onclick="S.gen=0;go('admin')">Cancelar</button></div></div>`;
function genFloor(){const m=cm(),v=id=>Math.round(+$(id).value),nt=v("gt"),nb=v("gb"),w=v("gw"),h=v("gh"),st=$("gs").checked,cl=$("gc").checked;
 if(!(nt>=0&&nb>=0&&nt+nb>0&&nt<=20&&nb<=20&&w>=100&&h>=60))return alert("Revisa los números: al menos 1 aula (máximo 20 por lado), ancho mínimo 100 y alto mínimo 60.");
 if(cl&&(m.rooms.length||m.points.length)&&!confirm("Se borrarán las aulas, pasillos, escaleras y puntos de este croquis. ¿Continuar?"))return;
 if(cl){m.rooms=[];m.lanes=[];m.stairs=[];m.points=[]}
 const bt=[...m.rooms.map(r=>r.r[3]),...m.lanes.map(l=>BX("l",l)[3]),...m.stairs.map(t=>t.y+t.h)],oy=bt.length?Math.max(...bt)+80:0,
 g=40,n=Math.max(nt,nb),x0=140,yc=oy+40+h+30+LW,xe=x0+n*(w+g),L=(m.b.trim().slice(-1)||"A").toUpperCase();let k=1;
 m.lanes.push({o:"h",y:yc,a:x0,b:xe});
 const add=(x,y0)=>{let c;do{c=L+m.p+String(k++).padStart(2,"0")}while(m.rooms.some(r=>r.c===c));m.rooms.push(R(c,"Aula "+c,[x,y0,x+w,y0+h]))};
 for(let i=0;i<nt;i++)add(x0+i*(w+g),yc-LW-30-h);for(let i=0;i<nb;i++)add(x0+i*(w+g),yc+LW+30);
 if(st){m.lanes.push({o:"v",x:xe,a:yc,b:yc+260});m.stairs.push({x:xe-66,y:yc+270,w:132,h:105,t:"Escaleras",s:""});
  m.points.push({id:"p"+Date.now().toString(36),n:"Inicio de las escaleras",x:xe,y:yc+240,face:[0,-1],photo:null,qr:false})}
 m.w=Math.max(m.w,xe+260);m.h=Math.max(m.h,(st?yc+375:yc+LW+30+h)+160);
 relayout(m);S.gen=0;S.sel=null;save();go("admin")}
function zoom(d){S.z=Math.min(400,Math.max(100,S.z+d));go("admin")}
function saveMap(){const m=cm(),b=$("kb").value.trim(),p=Math.round(+$("kp").value),w=Math.round(+$("kw").value),h=Math.round(+$("kh").value);
 if(!b||isNaN(p)||w<800||h<400||maps.some(x=>x!==m&&x.b===b&&x.p===p))return say("Revisa los datos: bloque y piso no repetidos, ancho mínimo 800 y alto mínimo 400.");
 m.b=b;m.p=p;m.w=w;m.h=h;save();go("admin")}
function newMap(d){const m=d?JSON.parse(JSON.stringify(cm())):{b:"Bloque B",p:1,w:2576,h:800,bg:null,lanes:[{o:"h",y:400,a:150,b:2400}],stairs:[],rooms:[],points:[]},u=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
 m.id="m"+u();if(d)m.points.forEach(p=>{p.id="p"+u();p.qr=false});while(maps.some(x=>x.b===m.b&&x.p===m.p))m.p++;
 maps.push(m);relayout(m);S.m=maps.length-1;S.sel=null;S.pe=null;save();go("admin")}
function delMap(){if(maps.length<2)return alert("Debe quedar al menos un croquis.");const m=cm();
 if(confirm("¿Eliminar el croquis "+lbl(m)+" con todas sus aulas y puntos?")){if(S.dest&&S.dest.mid===m.id)S.dest=null;maps.splice(S.m,1);S.m=0;S.sel=null;S.pe=null;save();go("admin")}}
function img(inp,mx,cb){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const k=Math.min(1,mx/i.width),c=document.createElement("canvas");c.width=i.width*k;c.height=i.height*k;c.getContext("2d").drawImage(i,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",.7));save();go("admin")};i.src=r.result};r.readAsDataURL(f)}
function addPoint(){const m=cm(),l=m.lanes[0];if(!l)return alert("Primero dibuja un pasillo en la sección Mapas.");
 m.points.push({id:"p"+Date.now().toString(36),n:"Nuevo punto",x:l.o==="h"?Math.round((l.a+l.b)/2):l.x,y:l.o==="h"?l.y:Math.round((l.a+l.b)/2),face:[-1,0],photo:null,qr:false});fixP(m.points[m.points.length-1],m);S.pe=m.points.length-1;save();go("admin")}
function savePoint(){const p=cm().points[S.pe],n=$("pn").value.trim();if(!n)return;p.n=n;p.face=$("pf").value.split(",").map(Number);save();go("admin")}
function delPoint(){cm().points.splice(S.pe,1);S.pe=null;save();go("admin")}
function movePoint(ev){const m=cm(),p=m.points[S.pe];if(!p)return;const[x,y]=pt(ev),q=near(m,x,y);if(!q||q.d>90)return;p.x=Math.round(q.px);p.y=Math.round(q.py);fixP(p,m);save();$("pmw").innerHTML=map({x:p.x,y:p.y},null,true,m);$("pmw").onclick=movePoint}

// --- códigos QR ---
function drawQR(){const el=$("qr");if(!el)return;el.innerHTML="";if(!S.qp)return;new QRCode(el,{text:qrUrl(S.qp),width:170,height:170});$("ql").textContent=qrUrl(S.qp)}
function printQR(){const o=ORI(S.qp);if(!o)return;const pa=$("pa");
 pa.innerHTML=`<div id="pq"></div><h1>PISO ${o.m.p} - ${H(o.m.b).toUpperCase()}</h1><p>${H(o.n)}</p><small>Escanea con tu celular para ver cómo llegar a tu aula</small>`;
 new QRCode($("pq"),{text:qrUrl(S.qp),width:720,height:720,correctLevel:QRCode.CorrectLevel.H});setTimeout(()=>print(),300)}

function router(){const h=location.hash;if(h==="#admin")return go("admin");const m=h.match(/^#punto-(\w+)$/);if(m&&ORI(m[1])){S.loc=m[1];return go("conf")}go("home")}
addEventListener("pointermove",mv);addEventListener("pointerup",up);addEventListener("hashchange",router);
if(loadLocal())router();else fetch("data/aulafind.json").then(r=>r.ok?r.json():null).then(d=>d&&adopt(d)).catch(()=>{}).finally(router);
