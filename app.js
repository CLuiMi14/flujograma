(function(){
'use strict';
/* ---------- constantes ---------- */
const FONT="'LLRoboto',Roboto,'Segoe UI',system-ui,-apple-system,Helvetica,Arial,sans-serif";
const FUENTES={std:{n:'Predeterminada',f:FONT},serif:{n:'Con serifa',f:"Georgia,'Times New Roman',serif"},mono:{n:'Monoespaciada',f:"Consolas,'Courier New',monospace"},man:{n:'Manuscrita',f:"'Segoe Print','Bradley Hand','Comic Sans MS',cursive"}};
const TAMS=[10,11,12,13,14,16,18,20,24,28,32,40];
const CALLE_MIN=60,CALLE_MAX=2000;
const LH=18, HW=112, HH=56, GRID=10, STEP=230, X0=230, STEPV=150, Y0V=150;
const TIPOS={
  inicio:{w:150,minH:52,color:'salvia',label:'Inicio'},
  proceso:{w:176,minH:62,color:'durazno',label:'Proceso'},
  decision:{w:200,minH:104,color:'mantequilla',label:'Decisión'},
  texto:{w:190,minH:36,color:'nada',label:'Texto'},
  fin:{w:150,minH:52,color:'coral',label:'Fin'},
  documento:{w:170,minH:72,color:'cielo',label:'Documento'},
  subproceso:{w:180,minH:62,color:'arena',label:'Subproceso'},
  datos:{w:160,minH:84,color:'malva',label:'Base de datos'},
  conector:{w:52,minH:52,color:'arena',label:'Conector'},
  plazocal:{w:190,minH:62,color:'cielo',label:'Plazo'}};
const PAL={
  durazno:{n:'Durazno',l:['#FFD9BD','#E0A074'],d:['#5E3D2D','#C98C64']},
  mantequilla:{n:'Mantequilla',l:['#FFF0B3','#DDBF54'],d:['#5C4F24','#C4AA4C']},
  coral:{n:'Coral suave',l:['#FFC4BA','#E48B7C'],d:['#6D342F','#D77A6D']},
  arena:{n:'Arena',l:['#EADBC3','#BFA882'],d:['#4F4536','#A99273']},
  salvia:{n:'Salvia',l:['#D8E6C2','#9DB874'],d:['#3F4B2E','#8FA566']},
  cielo:{n:'Cielo',l:['#CDE4EC','#86B3C3'],d:['#2D4752','#6E9CAD']},
  malva:{n:'Malva',l:['#EBD3E2','#B993AB'],d:['#4C3647','#A6809A']},
  hueso:{n:'Hueso',l:['#FFFCF5','#CDBFA8'],d:['#2E2A26','#7E7266']},
  nada:{n:'Sin relleno',l:['none','none'],d:['none','none']}};
const TH={
  light:{canvas:'#FBF6EE',laneA:'#FFFCF6',laneB:'#F6EEE0',laneH:'#EEE1CC',laneLine:'#D9CBB3',edge:'#6E5E50',text:'#3B2F26',accent:'#2F6FDB',white:'#FFFFFF'},
  dark:{canvas:'#201C1A',laneA:'#252120',laneB:'#2B2623',laneH:'#38302A',laneLine:'#4A4039',edge:'#CDBFAE',text:'#F4E9DB',accent:'#7DB0FF',white:'#2D2825'}};
const mctx=document.createElement('canvas').getContext('2d');
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const R=n=>Math.round(n*10)/10;
function isDark(){const tm=document.documentElement.getAttribute('data-tema');if(tm)return tm==='oscuro'||(tm==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);const t=document.documentElement.getAttribute('data-theme');return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)}
function norm(s){return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim()}
const sid=v=>String(v).replace(/[^A-Za-z0-9_-]/g,'_').slice(0,48)||'x';
function rid(p,used){let i;do{i=p+Math.random().toString(36).slice(2,7)}while(used&&used.has(i));return i}

/* ---------- estado ---------- */
let M={titulo:'',orient:'h',calles:[],cols:[],dib:[],figuras:[],conexiones:[]};
const isV=()=>M.orient==='v';
const head=()=>isV()?HH:HW;
let BND={x0:0,y0:0,x1:600,y1:300};
let flowId=null, hist=[], hi=-1;
let selN=new Set(), selE=null, selL=null, selC=null, selD=null, tool=null;
const DCOL=['#D64545','#F28C28','#F2C94C','#2E9E6B','#2F6FDB','#8B5CF6','#222222','#FFFFFF'];
const DNOM={rect:'Cuadrado',ell:'Círculo',linea:'Línea',flecha:'Flecha',lapiz:'Lápiz',resaltador:'Resaltador'};
const penCfg={c:'#D64545',g:3},hlCfg={c:'#F2C94C',g:16},shapeCfg={c:'#D64545',g:3,p:false,r:null,ro:.3};
const COLH=40;
let view={tx:HW+40,ty:60,k:1};
let G={}, LT={}, RT={}, laneW=1500, clip=null, userTouched=false, firstAdd=0;

/* ---------- métricas de texto ---------- */
function wrapF(text,maxW,font){
  mctx.font=font||('14px '+FONT);const out=[];
  for(const para of String(text||'').split('\n')){
    const words=para.split(/\s+/).filter(Boolean);
    if(!words.length){out.push('');continue}
    let line='';
    for(let w of words){
      while(w&&mctx.measureText(w).width>maxW){let i=w.length;while(i>1&&mctx.measureText(w.slice(0,i)).width>maxW)i--;if(line){out.push(line);line=''}out.push(w.slice(0,i));w=w.slice(i)}
      if(!w)continue;
      const t=line?line+' '+w:w;
      if(mctx.measureText(t).width<=maxW)line=t;else{out.push(line);line=w}
    }
    out.push(line);
  }
  return out.length?out:[''];
}
const isPl=t=>t==='plazocal';
function nfont(n){const fs=Math.max(8,Math.min(60,Number(n.fs)||14)),fam=(FUENTES[n.ff]||FUENTES.std).f;return {fs,fam,lh:Math.round(fs*1.3),css:(n.i?'italic ':'')+(n.b?'700 ':'')+fs+'px '+fam}}
function nodeSize(n){
  const T=TIPOS[n.tipo]||TIPOS.proceso, w=n.ancho||T.w, F=nfont(n), LH=F.lh;
  const inner=n.tipo==='conector'?w-14:n.tipo==='decision'?w*0.58:n.tipo==='subproceso'?w-52:isPl(n.tipo)?w-72:w-24;
  const lines=wrapF(n.texto,inner,F.css);
  const th=lines.length*LH;
  let h;
  if(n.tipo==='decision')h=Math.max(T.minH,th/0.42+8);
  else h=Math.max(T.minH,th+(n.tipo==='texto'?14:26));
  if(n.tipo==='inicio'||n.tipo==='fin')h=Math.max(T.minH,th+22);
  if(n.tipo==='documento')h=Math.max(T.minH,th+42);
  if(n.tipo==='datos')h=Math.max(T.minH,th+42);
  if(isPl(n.tipo))h=Math.max(T.minH,th+26);
  if(n.tipo==='conector'){const d=Math.max(w,Math.ceil((th+16)/2)*2);return {w:d,h:d,lines,lh:LH,fs:F.fs,fam:F.fam,css:F.css,inner,dx:0,al:'c',b:!!n.b,i:!!n.i}}
  return {w,h:Math.ceil(h/2)*2,lines,lh:LH,fs:F.fs,fam:F.fam,css:F.css,inner,dx:isPl(n.tipo)?14:0,al:n.al||'c',b:!!n.b,i:!!n.i};
}

/* ---------- geometría ---------- */
function computeGeom(){
  G={};LT={};let y=0;
  for(const c of M.calles){LT[c.id]=y;y+=c.alto}
  let maxR=0;
  for(const n of M.figuras){
    const s=nodeSize(n);
    const off=n.calle&&LT[n.calle]!=null?LT[n.calle]:0,V=isV();
    G[n.id]=Object.assign({x:V?off+n.x:n.x,y:V?n.y:off+n.y},s);
    maxR=Math.max(maxR,V?n.y+s.h/2:n.x+s.w/2);
  }
  laneW=Math.max(1500,maxR+300);
  computeRoutes();
  return maxR;
}
function colGeom(){
  const V=isV(),cs=M.calles.length?(V?HH:HW):(V?Y0V-STEPV/2:X0-STEP/2);
  let t0=0,t1=totalLaneH();
  if(!M.calles.length){t0=1e9;t1=-1e9;for(const id in G){const g=G[id];t0=Math.min(t0,V?g.x-g.w/2:g.y-g.h/2);t1=Math.max(t1,V?g.x+g.w/2:g.y+g.h/2)}if(t0>t1){t0=0;t1=300}else{t0-=40;t1+=40}}
  let a=cs;const items=(M.cols||[]).map(c=>{const o={c,a0:a,a1:a+c.ancho};a+=c.ancho;return o});
  return {cs,t0,t1,items,end:a};
}
function totalLaneH(){return M.calles.reduce((a,c)=>a+c.alto,0)}
function laneAtY(y){ // y = coordenada transversal (y en calles horizontales, x en verticales)
  let acc=0;
  for(const c of M.calles){if(y<acc+c.alto)return c;acc+=c.alto}
  return M.calles[M.calles.length-1]||null;
}

function sidePt(g,k){return k==='r'?{x:g.x+g.w/2,y:g.y}:k==='l'?{x:g.x-g.w/2,y:g.y}:k==='t'?{x:g.x,y:g.y-g.h/2}:{x:g.x,y:g.y+g.h/2}}
function simp(p){const o=[p[0]];for(let i=1;i<p.length;i++){const q=p[i],l=o[o.length-1];if(Math.abs(q.x-l.x)<.5&&Math.abs(q.y-l.y)<.5)continue;if(o.length>1){const a=o[o.length-2];if((Math.abs(a.x-l.x)<.5&&Math.abs(l.x-q.x)<.5)||(Math.abs(a.y-l.y)<.5&&Math.abs(l.y-q.y)<.5)){o[o.length-1]=q;continue}}o.push(q)}return o}
function shiftP(c,off){ // corre el tramo del medio (solo rutas de 4 puntos)
  const p=c.p.map(q=>({x:q.x,y:q.y}));
  if(off&&p.length===4){if(c.k==='hvh'||c.k==='uleft'||c.k==='uright'){p[1].x+=off;p[2].x+=off}else if(c.k==='vhv'||c.k==='utop'||c.k==='ubot'){p[1].y+=off;p[2].y+=off}}
  return p;
}
function hitsFig(p,skip){ // cuántas figuras (que no son los extremos) cruza la ruta
  let n=0;
  for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],x1=Math.min(a.x,b.x),x2=Math.max(a.x,b.x),y1=Math.min(a.y,b.y),y2=Math.max(a.y,b.y);
    for(const id in G){if(skip.has(id))continue;const g=G[id],L=g.x-g.w/2+2,Rr=g.x+g.w/2-2,T=g.y-g.h/2+2,B=g.y+g.h/2-2;
      if(x2>L&&x1<Rr&&y2>T&&y1<B)n++}
  }
  return n;
}
function routeKinds(a,b,e){
  const dx=b.x-a.x,dy=b.y-a.y,sh=dx>=0?'r':'l',th=dx>=0?'l':'r',sv_=dy>=0?'b':'t',tv=dy>=0?'t':'b';
  const mk={
    hvh:()=>{const s=sidePt(a,sh),t=sidePt(b,th),mx=(s.x+t.x)/2;return {k:'hvh',ss:sh,ts:th,p:[s,{x:mx,y:s.y},{x:mx,y:t.y},t]}},
    vhv:()=>{const s=sidePt(a,sv_),t=sidePt(b,tv),my=(s.y+t.y)/2;return {k:'vhv',ss:sv_,ts:tv,p:[s,{x:s.x,y:my},{x:t.x,y:my},t]}},
    lhv:()=>{const s=sidePt(a,sh),t=sidePt(b,tv);return {k:'lhv',ss:sh,ts:tv,p:[s,{x:t.x,y:s.y},t]}},
    lvh:()=>{const s=sidePt(a,sv_),t=sidePt(b,th);return {k:'lvh',ss:sv_,ts:th,p:[s,{x:s.x,y:t.y},t]}}};
  return mk;
}
const SDIR={r:[1,0],l:[-1,0],t:[0,-1],b:[0,1]};
function autoSide(g,o){const dx=o.x-g.x,dy=o.y-g.y,gx=Math.abs(dx)-(g.w+o.w)/2,gy=Math.abs(dy)-(g.h+o.h)/2;return gx>=gy?(dx>=0?'r':'l'):(dy>=0?'b':'t')}
function routeSides(a,b,sa,sb,skip){
  const s=sidePt(a,sa),t=sidePt(b,sb),m=24,da=SDIR[sa],db=SDIR[sb];
  const p1={x:s.x+da[0]*m,y:s.y+da[1]*m},p4={x:t.x+db[0]*m,y:t.y+db[1]*m};
  const mids=[[{x:p4.x,y:p1.y}],[{x:p1.x,y:p4.y}],[{x:(p1.x+p4.x)/2,y:p1.y},{x:(p1.x+p4.x)/2,y:p4.y}],[{x:p1.x,y:(p1.y+p4.y)/2},{x:p4.x,y:(p1.y+p4.y)/2}]];
  let best=null;
  for(const mid of mids){
    const p=simp([s,p1,...mid,p4,t]);let len=0;for(let i=1;i<p.length;i++)len+=dist(p[i-1],p[i]);
    const d0=[p[1].x-p[0].x,p[1].y-p[0].y],dN=[p[p.length-2].x-p[p.length-1].x,p[p.length-2].y-p[p.length-1].y];
    const back=(d0[0]*da[0]+d0[1]*da[1]<-.5?500:0)+(dN[0]*db[0]+dN[1]*db[1]<-.5?500:0);
    const cost=len/10+p.length*4+back+hitsFig(p,skip)*40;
    if(!best||cost<best.cost)best={cost,p};
  }
  return best;
}
function computeRoutes(){
  RT={};const asg={};
  for(let pass=0;pass<3;pass++){
    for(const e of M.conexiones){
      const a=G[e.de],b=G[e.a];if(!a||!b)continue;
      if(e.sd||e.ed){const sa=e.sd||autoSide(a,b),sb=e.ed||autoSide(b,a),r=routeSides(a,b,sa,sb,new Set([e.de,e.a]));RT[e.id]=r.p;asg[e.id]={ss:sa,ts:sb};r.p._k='sides';continue}
      const usedS=(id,side)=>M.conexiones.some(o=>o!==e&&asg[o.id]&&((o.de===id&&asg[o.id].ss===side)||(o.a===id&&asg[o.id].ts===side)));
      const dx=b.x-a.x,dy=b.y-a.y;
      const gx=Math.abs(dx)-(a.w+b.w)/2,gy=Math.abs(dy)-(a.h+b.h)/2;
      const mk=routeKinds(a,b,e),C=[];
      if(gx>2){const c=mk.hvh();c.pref=gx>=gy?0:2;C.push(c)}
      if(gy>2){const c=mk.vhv();c.pref=gy>gx?0:2;C.push(c)}
      if(Math.abs(dx)>a.w/2+4&&Math.abs(dy)>b.h/2+4){const c=mk.lhv();c.pref=1;C.push(c)}
      if(Math.abs(dy)>a.h/2+4&&Math.abs(dx)>b.w/2+4){const c=mk.lvh();c.pref=1;C.push(c)}
      const forced=e.forma&&e.forma!=='auto'?e.forma:null;
      let pool=C;
      if(forced){let c=C.find(c=>c.k===forced);if(!c){c=mk[forced]();c.pref=0}pool=[c]}
      const skip=new Set([e.de,e.a]);let best=null;
      for(const c of pool){const p=simp(shiftP(c,e.off||0));const u=(usedS(e.de,c.ss)?10:0)+(usedS(e.a,c.ts)?10:0);
        let len=0;for(let i=1;i<p.length;i++)len+=dist(p[i-1],p[i]);
        const cost=u+(p.length-2)*3+c.pref+len/400+(forced?0:hitsFig(p,skip)*40);if(!best||cost<best.cost)best={cost,p,ss:c.ss,ts:c.ts,c}}
      // si la ruta pasa por encima de otra figura, se prueba rodearla por arriba, abajo o los lados
      if(!forced&&best&&hitsFig(best.p,skip)>0){
        const ext=[],bx=Math.min(a.x-a.w/2,b.x-b.w/2),Bx=Math.max(a.x+a.w/2,b.x+b.w/2),by=Math.min(a.y-a.h/2,b.y-b.h/2),By=Math.max(a.y+a.h/2,b.y+b.h/2);
        ext.push({k:'utop',ss:'t',ts:'t',p:[sidePt(a,'t'),{x:a.x,y:by-30},{x:b.x,y:by-30},sidePt(b,'t')]});
        ext.push({k:'ubot',ss:'b',ts:'b',p:[sidePt(a,'b'),{x:a.x,y:By+30},{x:b.x,y:By+30},sidePt(b,'b')]});
        ext.push({k:'uleft',ss:'l',ts:'l',p:[sidePt(a,'l'),{x:bx-30,y:a.y},{x:bx-30,y:b.y},sidePt(b,'l')]});
        ext.push({k:'uright',ss:'r',ts:'r',p:[sidePt(a,'r'),{x:Bx+30,y:a.y},{x:Bx+30,y:b.y},sidePt(b,'r')]});
        for(const c of ext){const p=simp(shiftP(c,e.off||0));let len=0;for(let i=1;i<p.length;i++)len+=dist(p[i-1],p[i]);
          const cost=(usedS(e.de,c.ss)?10:0)+(usedS(e.a,c.ts)?10:0)+(p.length-2)*3+4+len/400+hitsFig(p,skip)*40;
          if(cost<best.cost)best={cost,p,ss:c.ss,ts:c.ts,c}}
      }
      // sin ajuste manual: si la ruta pasa por encima de otra figura, se prueba correr el tramo del medio
      if(best&&!e.off&&(best.c.k==='hvh'||best.c.k==='vhv')&&hitsFig(best.p,skip)>0){
        for(let d=30;d<=360;d+=30){let ok=false;for(const sg of [1,-1]){const p=simp(shiftP(best.c,d*sg));if(hitsFig(p,skip)===0){best.p=p;ok=true;break}}if(ok)break}
      }
      if(best){RT[e.id]=best.p;asg[e.id]={ss:best.ss,ts:best.ts};best.p._k=best.c.k}else RT[e.id]=route(a,b);
    }
  }
}
function route(a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  const gx=Math.abs(dx)-(a.w+b.w)/2,gy=Math.abs(dy)-(a.h+b.h)/2;
  let s,e,pts;
  if(gx>=gy){
    const sx=dx>=0?1:-1;s={x:a.x+sx*a.w/2,y:a.y};e={x:b.x-sx*b.w/2,y:b.y};
    if(Math.abs(s.y-e.y)<1)pts=[s,e];else{const mx=(s.x+e.x)/2;pts=[s,{x:mx,y:s.y},{x:mx,y:e.y},e]}
  }else{
    const sy=dy>=0?1:-1;s={x:a.x,y:a.y+sy*a.h/2};e={x:b.x,y:b.y-sy*b.h/2};
    if(Math.abs(s.x-e.x)<1)pts=[s,e];else{const my=(s.y+e.y)/2;pts=[s,{x:s.x,y:my},{x:e.x,y:my},e]}
  }
  return pts;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function rpath(p,r=10){
  let d='M'+R(p[0].x)+' '+R(p[0].y);
  for(let i=1;i<p.length-1;i++){
    const a=p[i-1],b=p[i],c=p[i+1],l1=dist(a,b),l2=dist(b,c),rr=Math.min(r,l1/2,l2/2);
    const p1={x:b.x+(a.x-b.x)/l1*rr,y:b.y+(a.y-b.y)/l1*rr},p2={x:b.x+(c.x-b.x)/l2*rr,y:b.y+(c.y-b.y)/l2*rr};
    d+=' L'+R(p1.x)+' '+R(p1.y)+' Q'+R(b.x)+' '+R(b.y)+' '+R(p2.x)+' '+R(p2.y);
  }
  const q=p[p.length-1];return d+' L'+R(q.x)+' '+R(q.y);
}
function arrow(tip,from,color){
  const l=dist(tip,from)||1,ux=(tip.x-from.x)/l,uy=(tip.y-from.y)/l,bx=tip.x-ux*11,by=tip.y-uy*11;
  return `<path d="M${R(tip.x)} ${R(tip.y)} L${R(bx-uy*5.5)} ${R(by+ux*5.5)} L${R(bx+uy*5.5)} ${R(by-ux*5.5)} Z" style="fill:${color};stroke:${color};stroke-width:1;stroke-linejoin:round"/>`;
}
function labelPos(pts){const a=pts[0],b=pts[1],L=dist(a,b),t=L>70?34:L/2;return {x:a.x+(b.x-a.x)/L*t,y:a.y+(b.y-a.y)/L*t}}
function pal(key,dark){const p=PAL[key]||PAL.durazno;const v=dark?p.d:p.l;return {f:v[0],s:v[1]}}

/* ---------- dibujo de la escena ---------- */
function laneText(c,cx,cy,maxW,th){
  const fs=c.fs||13,fam=(FUENTES[c.ff]||FUENTES.std).f,css=`600 ${fs}px ${fam}`,lh=fs+3;
  const lines=wrapF(c.nombre,maxW,css),y0=cy-(lines.length-1)*lh/2;
  const rot=c.rot===90?` transform="rotate(-90 ${R(cx)} ${R(cy)})"`:'';
  return `<g${rot}>`+lines.map((t,j)=>`<text x="${R(cx)}" y="${R(y0+j*lh)}" text-anchor="middle" dominant-baseline="central" style="font:${css};fill:${th.text}">${esc(t)}</text>`).join('')+'</g>';
}
function dBox(d){
  if(d.pts){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<d.pts.length;i+=2){x0=Math.min(x0,d.pts[i]);x1=Math.max(x1,d.pts[i]);y0=Math.min(y0,d.pts[i+1]);y1=Math.max(y1,d.pts[i+1])}return {x0,y0,x1,y1}}
  return {x0:Math.min(d.x,d.x+d.w),y0:Math.min(d.y,d.y+d.h),x1:Math.max(d.x,d.x+d.w),y1:Math.max(d.y,d.y+d.h)};
}
function penPath(pts){
  if(pts.length<4)return `M${R(pts[0])} ${R(pts[1])} l0.01 0`;
  let s=`M${R(pts[0])} ${R(pts[1])}`;
  for(let i=2;i<pts.length-2;i+=2){const mx=(pts[i]+pts[i+2])/2,my=(pts[i+1]+pts[i+3])/2;s+=` Q${R(pts[i])} ${R(pts[i+1])} ${R(mx)} ${R(my)}`}
  return s+` L${R(pts[pts.length-2])} ${R(pts[pts.length-1])}`;
}
function dSvg(d,o,th){
  const b=dBox(d),sw=d.g,hitW=Math.max(sw,14),dash=d.p?`stroke-dasharray="${sw*3} ${sw*2}"`:'';
  let s=`<g class="dr" data-d="${d.id}" style="cursor:move">`;
  if(d.tipo==='rect'||d.tipo==='ell'){
    const fill=d.r?(d.r==='='?d.c:d.r):'none',st=`style="fill:${fill};fill-opacity:${d.r?d.ro:0};stroke:${d.c};stroke-width:${sw};pointer-events:${d.r?'visiblePainted':'none'}" ${dash}`,hs=`style="fill:none;stroke:transparent;stroke-width:${hitW};pointer-events:stroke"`;
    const w=b.x1-b.x0,h=b.y1-b.y0;
    if(d.tipo==='rect')s+=`<rect x="${R(b.x0)}" y="${R(b.y0)}" width="${R(w)}" height="${R(h)}" rx="3" ${st}/>`+(o.screen?`<rect x="${R(b.x0)}" y="${R(b.y0)}" width="${R(w)}" height="${R(h)}" rx="3" ${hs}/>`:'');
    else s+=`<ellipse cx="${R(b.x0+w/2)}" cy="${R(b.y0+h/2)}" rx="${R(w/2)}" ry="${R(h/2)}" ${st}/>`+(o.screen?`<ellipse cx="${R(b.x0+w/2)}" cy="${R(b.y0+h/2)}" rx="${R(w/2)}" ry="${R(h/2)}" ${hs}/>`:'');
  }else if(d.tipo==='linea'||d.tipo==='flecha'){
    const x2=d.x+d.w,y2=d.y+d.h,L=Math.hypot(d.w,d.h)||1,ux=d.w/L,uy=d.h/L,hl=Math.min(L*.6,10+sw*3),hw=hl*.5;
    s+=`<path d="M${R(d.x)} ${R(d.y)} L${R(d.tipo==='flecha'?x2-ux*hl*.6:x2)} ${R(d.tipo==='flecha'?y2-uy*hl*.6:y2)}" style="fill:none;stroke:${d.c};stroke-width:${sw};stroke-linecap:round" ${dash}/>`;
    if(d.tipo==='flecha')s+=`<path d="M${R(x2)} ${R(y2)} L${R(x2-ux*hl-uy*hw)} ${R(y2-uy*hl+ux*hw)} L${R(x2-ux*hl+uy*hw)} ${R(y2-uy*hl-ux*hw)}Z" style="fill:${d.c};stroke:${d.c};stroke-width:1;stroke-linejoin:round"/>`;
    if(o.screen)s+=`<path d="M${R(d.x)} ${R(d.y)} L${R(x2)} ${R(y2)}" style="fill:none;stroke:transparent;stroke-width:${hitW};pointer-events:stroke"/>`;
  }else{
    const hl=d.tipo==='resaltador',pth=penPath(d.pts);
    s+=`<path data-pen="${d.id}" d="${pth}" style="fill:none;stroke:${d.c};stroke-width:${sw};stroke-linecap:round;stroke-linejoin:round;stroke-opacity:${hl?.38:1}"/>`;
    if(o.screen)s+=`<path data-peh="${d.id}" d="${pth}" style="fill:none;stroke:transparent;stroke-width:${Math.max(sw,14)};stroke-linecap:round;pointer-events:stroke"/>`;
  }
  s+='</g>';
  if(o.screen&&selD===d.id){
    const hz=10,hs=(x,y,k,cur)=>`<rect class="dh" data-dh="${d.id}:${k}" x="${R(x-hz/2)}" y="${R(y-hz/2)}" width="${hz}" height="${hz}" rx="2" style="fill:${th.white};stroke:${th.accent};stroke-width:2;cursor:${cur}"/>`;
    if(d.tipo==='linea'||d.tipo==='flecha')s+=hs(d.x,d.y,'p1','crosshair')+hs(d.x+d.w,d.y+d.h,'p2','crosshair');
    else{const p=4,x0=b.x0-p,y0=b.y0-p,x1=b.x1+p,y1=b.y1+p,mx=(x0+x1)/2,my=(y0+y1)/2;
      s+=`<rect x="${R(x0)}" y="${R(y0)}" width="${R(x1-x0)}" height="${R(y1-y0)}" style="fill:none;stroke:${th.accent};stroke-width:1.5;stroke-dasharray:5 4;pointer-events:none"/>`;
      s+=hs(x0,y0,'nw','nwse-resize')+hs(mx,y0,'n','ns-resize')+hs(x1,y0,'ne','nesw-resize')+hs(x1,my,'e','ew-resize')+hs(x1,y1,'se','nwse-resize')+hs(mx,y1,'s','ns-resize')+hs(x0,y1,'sw','nesw-resize')+hs(x0,my,'w','ew-resize')}
  }
  return s;
}
function colText(c,cx,cy,maxW,th){
  const fs=c.fs||13,fam=(FUENTES[c.ff]||FUENTES.std).f,css=`600 ${fs}px ${fam}`,lh=fs+3;
  const lines=wrapF(c.nombre,maxW,css),y0=cy-(lines.length-1)*lh/2;
  const rot=c.rot===90?` transform="rotate(-90 ${R(cx)} ${R(cy)})"`:'';
  return `<g${rot}>`+lines.map((t,j)=>`<text x="${R(cx)}" y="${R(y0+j*lh)}" text-anchor="middle" dominant-baseline="central" style="font:${css};fill:${th.text}">${esc(t)}</text>`).join('')+'</g>';
}
function scene(o){
  // o: {screen,dark,tight,only:Set de ids de figuras}
  const maxR=computeGeom();const th=o.dark?TH.dark:TH.light;
  if(o.tight)laneW=maxR+70;
  let s='';
  // calles
  const H=totalLaneH();
  const V=isV();
  (o.only?[]:M.calles).forEach((c,i)=>{
    const y=LT[c.id],sel=o.screen&&selL===c.id;
    const bgc=i%2?th.laneB:th.laneA,hs=`fill:${th.laneH};stroke:${sel?th.accent:th.laneLine};stroke-width:${sel?3:1}`;
    if(!V){
      s+=`<rect x="0" y="${y}" width="${laneW}" height="${c.alto}" style="fill:${bgc};stroke:${th.laneLine};stroke-width:1"/>`;
      s+=`<g class="lh" data-l="${c.id}"><rect x="0" y="${y}" width="${HW}" height="${c.alto}" style="${hs}"/>`;
      s+=laneText(c,HW/2,y+c.alto/2,c.rot===90?c.alto-18:HW-18,th);
      s+='</g>';
      if(o.screen)s+=`<rect class="lr" data-lr="${c.id}" x="0" y="${y+c.alto-4}" width="${laneW}" height="8" style="fill:transparent"/>`;
    }else{
      s+=`<rect x="${y}" y="0" width="${c.alto}" height="${laneW}" style="fill:${bgc};stroke:${th.laneLine};stroke-width:1"/>`;
      s+=`<g class="lh" data-l="${c.id}"><rect x="${y}" y="0" width="${c.alto}" height="${HH}" style="${hs}"/>`;
      s+=laneText(c,y+c.alto/2,HH/2,c.rot===90?HH-18:c.alto-18,th);
      s+='</g>';
      if(o.screen)s+=`<rect class="lrv" data-lr="${c.id}" x="${y+c.alto-4}" y="0" width="8" height="${laneW}" style="fill:transparent"/>`;
    }
  });
  // columnas (etapas)
  if(!o.only&&(M.cols||[]).length){
    const cg=colGeom(),hv=isV(),hs0=`fill:${th.laneH};stroke:${th.laneLine};stroke-width:1`;
    cg.items.forEach((it,i)=>{
      const c=it.c,sel=o.screen&&selC===c.id,hs=`fill:${th.laneH};stroke:${sel?th.accent:th.laneLine};stroke-width:${sel?3:1}`,len=it.a1-it.a0;
      if(!hv){
        if(i%2)s+=`<rect x="${it.a0}" y="${cg.t0}" width="${len}" height="${cg.t1-cg.t0}" style="fill:${th.text};fill-opacity:.05;pointer-events:none"/>`;
        s+=`<path d="M${it.a0} ${cg.t0-COLH} V${cg.t1}" style="fill:none;stroke:${th.laneLine};stroke-width:1.5;stroke-dasharray:7 5;pointer-events:none"/>`;
        s+=`<g class="lh" data-cl="${c.id}"><rect x="${it.a0}" y="${cg.t0-COLH}" width="${len}" height="${COLH}" style="${hs}"/>`+colText(c,it.a0+len/2,cg.t0-COLH/2,c.rot===90?COLH-12:len-18,th)+'</g>';
        if(o.screen)s+=`<rect class="lrv" data-cr="${c.id}" x="${it.a1-4}" y="${cg.t0-COLH}" width="8" height="${COLH}" style="fill:transparent"/>`;
      }else{
        if(i%2)s+=`<rect x="${cg.t0}" y="${it.a0}" width="${cg.t1-cg.t0}" height="${len}" style="fill:${th.text};fill-opacity:.05;pointer-events:none"/>`;
        s+=`<path d="M${-HW} ${it.a0} H${cg.t1}" style="fill:none;stroke:${th.laneLine};stroke-width:1.5;stroke-dasharray:7 5;pointer-events:none"/>`;
        s+=`<g class="lh" data-cl="${c.id}"><rect x="${-HW}" y="${it.a0}" width="${HW}" height="${len}" style="${hs}"/>`+colText(c,-HW/2,it.a0+len/2,c.rot===90?len-18:HW-18,th)+'</g>';
        if(o.screen)s+=`<rect class="lr" data-cr="${c.id}" x="${-HW}" y="${it.a1-4}" width="${HW}" height="8" style="fill:transparent"/>`;
      }
    });
    const last=cg.items[cg.items.length-1];
    if(last)s+=!hv?`<path d="M${last.a1} ${cg.t0-COLH} V${cg.t1}" style="fill:none;stroke:${th.laneLine};stroke-width:1.5;stroke-dasharray:7 5;pointer-events:none"/>`:`<path d="M${-HW} ${last.a1} H${cg.t1}" style="fill:none;stroke:${th.laneLine};stroke-width:1.5;stroke-dasharray:7 5;pointer-events:none"/>`;
  }
  // conexiones
  let lbl='';
  for(const e of M.conexiones){
    const a=G[e.de],b=G[e.a];if(!a||!b)continue;if(o.only&&!(o.only.has(e.de)&&o.only.has(e.a)))continue;
    const pts=RT[e.id]||route(a,b),sel=o.screen&&selE===e.id,col=sel?th.accent:th.edge,sw=sel?3:2;
    const dash=e.linea==='punteada'?'stroke-dasharray="8 6"':'';
    const d=rpath(pts);
    s+=`<g data-e="${e.id}" class="ed">`;
    if(o.screen)s+=`<path d="${d}" style="fill:none;stroke:transparent;stroke-width:16"/>`;
    s+=`<path d="${d}" ${dash} style="fill:none;stroke:${col};stroke-width:${sw};stroke-linecap:butt"/>`;
    if(e.flechas!=='ninguna')s+=arrow(pts[pts.length-1],pts[pts.length-2],col);
    if(e.flechas==='ambas')s+=arrow(pts[0],pts[1],col);
    s+='</g>';
    if(e.texto){
      const p=labelPos(pts);mctx.font='13px '+FONT;const tw=mctx.measureText(e.texto).width+14;
      const ln=laneAtY(V?p.x:p.y);const idx=ln?M.calles.indexOf(ln):0;
      const bg=o.only?'#FFFFFF':M.calles.length?(idx%2?th.laneB:th.laneA):th.canvas;
      lbl+=`<g data-e="${e.id}" class="ed"><rect x="${R(p.x-tw/2)}" y="${R(p.y-10)}" width="${R(tw)}" height="20" rx="10" style="fill:${bg};stroke:${sel?th.accent:'none'};stroke-width:1.5"/><text x="${R(p.x)}" y="${R(p.y)}" text-anchor="middle" dominant-baseline="central" style="font:13px ${FONT};fill:${sel?th.accent:th.text}">${esc(e.texto)}</text></g>`;
    }
  }
  s+=lbl;
  // figuras
  for(const n of M.figuras){
    if(o.only&&!o.only.has(n.id))continue;
    const g=G[n.id],p=pal(n.color,o.dark),sel=o.screen&&selN.has(n.id);
    const x=g.x-g.w/2,y=g.y-g.h/2;
    s+=`<g class="nd${sel?' sel':''}" data-n="${n.id}">`;
    if(o.screen)s+=`<rect x="${R(x)}" y="${R(y)}" width="${g.w}" height="${g.h}" style="fill:transparent"/>`;
    const st=`style="fill:${p.f};stroke:${p.s};stroke-width:${n.tipo==='fin'?3:2};stroke-linejoin:round"`;
    if(n.tipo==='decision')s+=`<polygon points="${R(g.x)},${R(y)} ${R(x+g.w)},${R(g.y)} ${R(g.x)},${R(y+g.h)} ${R(x)},${R(g.y)}" ${st}/>`;
    else if(n.tipo==='documento'){const w=g.w,h=g.h;s+=`<path d="M${R(x)} ${R(y)} L${R(x+w)} ${R(y)} L${R(x+w)} ${R(y+h-12)} Q${R(x+w*.75)} ${R(y+h-28)} ${R(x+w*.5)} ${R(y+h-12)} T${R(x)} ${R(y+h-12)} Z" ${st}/>`}
    else if(n.tipo==='subproceso'){s+=`<rect x="${R(x)}" y="${R(y)}" width="${g.w}" height="${g.h}" rx="4" ${st}/><path d="M${R(x+16)} ${R(y)} V${R(y+g.h)} M${R(x+g.w-16)} ${R(y)} V${R(y+g.h)}" style="fill:none;stroke:${p.s};stroke-width:2"/>`}
    else if(isPl(n.tipo)){const w=g.w,h=g.h,r=h/2,cx=x+24,cy=g.y;s+=`<path d="M${R(x)} ${R(y)} H${R(x+w-r)} A${R(r)} ${R(r)} 0 0 1 ${R(x+w-r)} ${R(y+h)} H${R(x)} Z" ${st}/>`;
      s+=`<rect x="${R(cx-10)}" y="${R(cy-9)}" width="20" height="19" rx="3" style="fill:none;stroke:${p.s};stroke-width:2"/><path d="M${R(cx-10)} ${R(cy-3)} H${R(cx+10)} M${R(cx-5)} ${R(cy-12)} V${R(cy-7)} M${R(cx+5)} ${R(cy-12)} V${R(cy-7)}" style="fill:none;stroke:${p.s};stroke-width:2;stroke-linecap:round"/><circle cx="${R(cx-4)}" cy="${R(cy+4)}" r="1.6" style="fill:${p.s}"/><circle cx="${R(cx+3)}" cy="${R(cy+4)}" r="1.6" style="fill:${p.s}"/>`}
    else if(n.tipo==='conector')s+=`<circle cx="${R(g.x)}" cy="${R(g.y)}" r="${R(g.w/2)}" ${st}/>`;
    else if(n.tipo==='datos'){const w=g.w,h=g.h,ry=10;s+=`<path d="M${R(x)} ${R(y+ry)} A${w/2} ${ry} 0 0 1 ${R(x+w)} ${R(y+ry)} V${R(y+h-ry)} A${w/2} ${ry} 0 0 1 ${R(x)} ${R(y+h-ry)} Z" ${st}/><path d="M${R(x)} ${R(y+ry)} A${w/2} ${ry} 0 0 0 ${R(x+w)} ${R(y+ry)}" style="fill:none;stroke:${p.s};stroke-width:2"/>`}
    else if(n.tipo==='inicio'||n.tipo==='fin')s+=`<rect x="${R(x)}" y="${R(y)}" width="${g.w}" height="${g.h}" rx="${g.h/2}" ${st}/>`;
    else if(n.tipo==='texto')s+=n.color==='nada'?'':`<rect x="${R(x)}" y="${R(y)}" width="${g.w}" height="${g.h}" rx="6" style="fill:${p.f};stroke:${p.s};stroke-width:1.5;stroke-dasharray:5 4"/>`;
    else s+=`<rect x="${R(x)}" y="${R(y)}" width="${g.w}" height="${g.h}" rx="10" ${st}/>`;
    const y0=g.y+(n.tipo==='documento'?-6:n.tipo==='datos'?6:0)-(g.lines.length-1)*g.lh/2;
    const cxx=g.x+g.dx,tx=g.al==='l'?cxx-g.inner/2:g.al==='r'?cxx+g.inner/2:cxx,anc=g.al==='l'?'start':g.al==='r'?'end':'middle';
    g.lines.forEach((t,j)=>{s+=`<text x="${R(tx)}" y="${R(y0+j*g.lh)}" text-anchor="${anc}" dominant-baseline="central" style="font:${g.css};fill:${th.text}">${esc(t)}</text>`});
    if(o.screen){
      if(sel)s+=`<rect x="${R(x-6)}" y="${R(y-6)}" width="${g.w+12}" height="${g.h+12}" rx="9" style="fill:none;stroke:${th.accent};stroke-width:2;stroke-dasharray:5 4;pointer-events:none"/>`;
      const hs={r:[g.x+g.w/2+14,g.y],l:[g.x-g.w/2-14,g.y],t:[g.x,g.y-g.h/2-14],b:[g.x,g.y+g.h/2+14]};
      for(const k in hs){const [hx,hy]=hs[k];s+=`<g class="hd" data-h="${n.id}:${k}"><circle cx="${R(hx)}" cy="${R(hy)}" r="8" style="fill:${th.accent};stroke:${th.white};stroke-width:2"/><path d="M${R(hx-3.5)} ${R(hy)}H${R(hx+3.5)}M${R(hx)} ${R(hy-3.5)}V${R(hy+3.5)}" style="stroke:#fff;stroke-width:1.6;fill:none"/></g>`}
    }
    s+='</g>';
  }
  if(!o.only)(M.dib||[]).forEach(d=>{s+=dSvg(d,o,th)});
  if(o.screen&&selE){const e=M.conexiones.find(x=>x.id===selE),pts=e&&RT[e.id];
    const mh=(x,y,vert,conv)=>vert?`<g class="eh" data-eh="${e.id}" data-ax="x"${conv?` data-conv="${conv}"`:''}><rect x="${R(x-9)}" y="${R(y-16)}" width="18" height="32" rx="9" style="fill:${th.accent};stroke:${th.white};stroke-width:2"/><path d="M${R(x-3)} ${R(y-5)}V${R(y+5)}M${R(x+3)} ${R(y-5)}V${R(y+5)}" style="stroke:#fff;stroke-width:1.6;fill:none"/></g>`
      :`<g class="eh y" data-eh="${e.id}" data-ax="y"${conv?` data-conv="${conv}"`:''}><rect x="${R(x-16)}" y="${R(y-9)}" width="32" height="18" rx="9" style="fill:${th.accent};stroke:${th.white};stroke-width:2"/><path d="M${R(x-5)} ${R(y-3)}H${R(x+5)}M${R(x-5)} ${R(y+3)}H${R(x+5)}" style="stroke:#fff;stroke-width:1.6;fill:none"/></g>`;
    if(pts&&pts.length>=2)[[pts[0],'s'],[pts[pts.length-1],'t']].forEach(([q,w])=>{s+=`<circle class="ep" data-ep="${e.id}:${w}" cx="${R(q.x)}" cy="${R(q.y)}" r="7" style="fill:${th.white};stroke:${th.accent};stroke-width:3;cursor:grab"/>`});
    if(pts&&pts.length===4){const vert=Math.abs(pts[1].x-pts[2].x)<.5;s+=mh((pts[1].x+pts[2].x)/2,(pts[1].y+pts[2].y)/2,vert,null)}
    else if(pts&&pts.length===3){ // en «L»: se puede correr cada tramo; la línea pasa a «Z» y sigue unida a las figuras
      const firstV=Math.abs(pts[0].x-pts[1].x)<.5,v=firstV?[pts[0],pts[1]]:[pts[1],pts[2]],hh=firstV?[pts[1],pts[2]]:[pts[0],pts[1]];
      if(dist(v[0],v[1])>40)s+=mh((v[0].x+v[1].x)/2,(v[0].y+v[1].y)/2,true,'hvh');
      if(dist(hh[0],hh[1])>40)s+=mh((hh[0].x+hh[1].x)/2,(hh[0].y+hh[1].y)/2,false,'vhv')}}
  return {svg:s,H};
}
function render(){
  $('scene').innerHTML=scene({screen:true,dark:isDark()}).svg;
  BND=bounds();
  drawOverlay();applyView();updOrient();
}
let ovState=null;
function drawOverlay(){
  const th=isDark()?TH.dark:TH.light;let s='';
  if(ovState){
    if(ovState.band){const b=ovState.band;s+=`<rect x="${Math.min(b.x0,b.x1)}" y="${Math.min(b.y0,b.y1)}" width="${Math.abs(b.x1-b.x0)}" height="${Math.abs(b.y1-b.y0)}" style="fill:${th.accent};fill-opacity:.12;stroke:${th.accent};stroke-width:1"/>`}
    if(ovState.ep){const q=ovState.ep;
      s+=`<path d="M${q.fx} ${q.fy} L${q.x} ${q.y}" style="stroke:${th.accent};stroke-width:2.5;stroke-dasharray:6 4;fill:none"/>`;
      if(q.tgt){const g=G[q.tgt.id];s+=`<rect x="${g.x-g.w/2-5}" y="${g.y-g.h/2-5}" width="${g.w+10}" height="${g.h+10}" rx="9" style="fill:none;stroke:${th.accent};stroke-width:3"/>`;
        for(const k of ['l','r','t','b']){const pt=sidePt(g,k),on=k===q.tgt.side;s+=`<circle cx="${R(pt.x)}" cy="${R(pt.y)}" r="${on?9:5}" style="fill:${on?th.accent:th.white};stroke:${th.accent};stroke-width:2"/>`}}}
    if(ovState.link){const l=ovState.link;s+=`<path d="M${l.x0} ${l.y0} L${l.x1} ${l.y1}" style="stroke:${th.accent};stroke-width:2.5;stroke-dasharray:6 4;fill:none"/>`;
      if(l.target){const g=G[l.target];s+=`<rect x="${g.x-g.w/2-5}" y="${g.y-g.h/2-5}" width="${g.w+10}" height="${g.h+10}" rx="9" style="fill:none;stroke:${th.accent};stroke-width:3"/>`}}
  }
  if(ovState&&ovState.guias)ovState.guias.forEach(q=>{s+=q.x!=null?`<path d="M${q.x} ${q.y0} V${q.y1}" style="stroke:#E0468A;stroke-width:1.5;stroke-dasharray:5 4;fill:none"/>`:`<path d="M${q.x0} ${q.y} H${q.x1}" style="stroke:#E0468A;stroke-width:1.5;stroke-dasharray:5 4;fill:none"/>`});
  $('ov').innerHTML=s;
}

/* ---------- vista ---------- */
function applyView(){
  if(typeof $('cv').getBoundingClientRect==='function')clampView();
  $('vp').setAttribute('transform',`translate(${view.tx} ${view.ty}) scale(${view.k})`);
  const cv=$('cv');cv.style.backgroundSize=(24*view.k)+'px '+(24*view.k)+'px';cv.style.backgroundPosition=view.tx+'px '+view.ty+'px';
  $('zl').textContent=Math.round(view.k*100)+'%';
  if(typeof updScroll==='function')updScroll();
}
let sbFrozen=null;
function viewLimits(){
  const r=$('cv').getBoundingClientRect(),k=view.k,vw=Math.max(1,(r.width-14)/k),vh=Math.max(1,(r.height-14)/k);
  const minX=BND.x0-60,minY=BND.y0-60;
  return {vw,vh,minX,minY,maxX:Math.max(BND.x1+160,minX+vw),maxY:Math.max(BND.y1+160,minY+vh),rw:r.width-14,rh:r.height-14};
}
function clampView(){ // el lienzo nunca se pierde: no se puede pasar de sus bordes (más un margen)
  const L=viewLimits(),k=view.k;let vx=-view.tx/k,vy=-view.ty/k;
  vx=Math.max(L.minX,Math.min(L.maxX-L.vw,vx));vy=Math.max(L.minY,Math.min(L.maxY-L.vh,vy));
  view.tx=-vx*k;view.ty=-vy*k;
}
function sbExt(){const L=viewLimits(),k=view.k;return {vx:-view.tx/k,vy:-view.ty/k,vw:L.vw,vh:L.vh,rw:L.rw,rh:L.rh,minX:L.minX,maxX:L.maxX,minY:L.minY,maxY:L.maxY}}
function updScroll(){
  const e=sbExt();
  const lh=Math.min(e.rw,Math.max(30,e.vw/(e.maxX-e.minX)*e.rw)),ph=(e.vx-e.minX)/(e.maxX-e.minX)*e.rw;
  const lv=Math.min(e.rh,Math.max(30,e.vh/(e.maxY-e.minY)*e.rh)),pv=(e.vy-e.minY)/(e.maxY-e.minY)*e.rh;
  const th=document.querySelector('#sbh .th'),tv=document.querySelector('#sbv .th');
  th.style.width=lh+'px';th.style.left=Math.max(0,Math.min(e.rw-lh,ph))+'px';
  tv.style.height=lv+'px';tv.style.top=Math.max(0,Math.min(e.rh-lv,pv))+'px';
}
(function(){
  for(const [id,horiz] of [['sbh',true],['sbv',false]]){
    const box=$(id),th=box.firstElementChild;let st=null;
    th.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();th.setPointerCapture(e.pointerId);th.classList.add('on');closeEditor(true);
      const x=sbExt();sbFrozen={minX:x.minX,maxX:x.maxX,minY:x.minY,maxY:x.maxY};st={p:horiz?e.clientX:e.clientY,v:horiz?x.vx:x.vy};
    });
    th.addEventListener('pointermove',e=>{
      if(!st)return;const x=sbExt(),k=view.k;
      const d=((horiz?e.clientX:e.clientY)-st.p)/(horiz?x.rw:x.rh)*(horiz?x.maxX-x.minX:x.maxY-x.minY);
      if(horiz)view.tx=-(st.v+d)*k;else view.ty=-(st.v+d)*k;applyView();
    });
    const end=()=>{st=null;sbFrozen=null;th.classList.remove('on');updScroll()};
    th.addEventListener('pointerup',end);th.addEventListener('pointercancel',end);
    box.addEventListener('pointerdown',e=>{
      if(e.target!==box)return;e.preventDefault();closeEditor(true);
      const x=sbExt(),r=box.getBoundingClientRect(),k=view.k;
      if(horiz){const w=x.minX+(e.clientX-r.left)/x.rw*(x.maxX-x.minX)-x.vw/2;view.tx=-w*k}
      else{const w=x.minY+(e.clientY-r.top)/x.rh*(x.maxY-x.minY)-x.vh/2;view.ty=-w*k}
      applyView();
    });
  }
})();
function setOrient(o){
  if(M.orient===o)return;
  const toV=o==='v',cl=v=>Math.max(CALLE_MIN,Math.min(CALLE_MAX,Math.round(v/10)*10));
  const f={};M.calles.forEach(c=>{const na=cl(toV?c.alto*1.3:c.alto/1.3);f[c.id]=na/c.alto;c.alto=na});
  M.figuras.forEach(n=>{
    const k=n.calle?f[n.calle]:1,ox=n.x,oy=n.y;
    if(toV){n.x=oy*k;n.y=n.calle?(ox-HW)*0.75+HH:ox*0.75}
    else{n.x=n.calle?(oy-HH)/0.75+HW:oy/0.75;n.y=ox*k}
  });
  M.orient=o;changed();fit();
}
document.querySelectorAll('#orient button').forEach(b=>b.onclick=()=>setOrient(b.dataset.o));
function updOrient(){document.querySelectorAll('#orient button').forEach(b=>b.classList.toggle('on',b.dataset.o===M.orient))}
function toWorld(e){const r=$('cv').getBoundingClientRect();return {x:(e.clientX-r.left-view.tx)/view.k,y:(e.clientY-r.top-view.ty)/view.k}}
function zoomAt(f,cx,cy){
  const r=$('cv').getBoundingClientRect();if(cx==null){cx=r.width/2;cy=r.height/2}
  const nk=Math.max(0.2,Math.min(3,view.k*f));const wx=(cx-view.tx)/view.k,wy=(cy-view.ty)/view.k;
  view.k=nk;view.tx=cx-wx*nk;view.ty=cy-wy*nk;closeEditor(true);applyView();
}
function bounds(){
  const maxR=computeGeom();let x0=0,y0=0,x1=laneW,y1=totalLaneH();if(isV()){x1=totalLaneH();y1=laneW}
  if(!M.calles.length){x0=1e9;y0=1e9;x1=-1e9;y1=-1e9;for(const id in G){const g=G[id];x0=Math.min(x0,g.x-g.w/2);y0=Math.min(y0,g.y-g.h/2);x1=Math.max(x1,g.x+g.w/2);y1=Math.max(y1,g.y+g.h/2)}if(x0>x1){x0=0;y0=0;x1=600;y1=300}}
  else if(isV()){x1=totalLaneH();y1=maxR+70}else x1=maxR+70;
  if((M.cols||[]).length){const cg=colGeom();if(isV()){x0=Math.min(x0,-HW);y1=Math.max(y1,cg.end)}else{y0=Math.min(y0,cg.t0-COLH);x1=Math.max(x1,cg.end)}}
  (M.dib||[]).forEach(d=>{const q=dBox(d),p=d.g/2+4;x0=Math.min(x0,q.x0-p);y0=Math.min(y0,q.y0-p);x1=Math.max(x1,q.x1+p);y1=Math.max(y1,q.y1+p)});
  return {x0,y0,x1,y1};
}
function fit(){
  const b=bounds(),r=$('cv').getBoundingClientRect(),pad=40;
  const k=Math.max(0.25,Math.min(1.2,(r.width-pad*2)/(b.x1-b.x0),(r.height-pad*2-60)/(b.y1-b.y0)));
  view.k=k;view.tx=-(b.x0-60)*k;view.ty=-(b.y0-60)*k;
  closeEditor(true);applyView();
}

/* ---------- modelo: serializar / leer ---------- */
function serialize(){
  return {formato:'flujograma-v1',titulo:M.titulo,orientacion:isV()?'vertical':'horizontal',
    calles:M.calles.map(c=>{const o={id:c.id,nombre:c.nombre,alto:c.alto};if(c.fs&&c.fs!==13)o.tam=c.fs;if(c.ff&&c.ff!=='std')o.fuente=c.ff;if(c.rot===90)o.giro=90;return o}),
    ...((M.cols||[]).length?{columnas:M.cols.map(c=>{const o={id:c.id,nombre:c.nombre,ancho:c.ancho};if(c.fs&&c.fs!==13)o.tam=c.fs;if(c.ff&&c.ff!=='std')o.fuente=c.ff;if(c.rot===90)o.giro=90;return o})}:{}),
    ...((M.dib||[]).length?{dibujos:M.dib.map(d=>d.pts?{...d,pts:d.pts.map(v=>Math.round(v*10)/10)}:{...d,x:Math.round(d.x),y:Math.round(d.y),w:Math.round(d.w),h:Math.round(d.h)})}:{}),
    figuras:M.figuras.map(n=>{const o={id:n.id,tipo:n.tipo,texto:n.texto,color:n.color,x:Math.round(n.x),y:Math.round(n.y)};if(n.calle)o.calle=n.calle;if(n.ancho)o.ancho=n.ancho;if(n.al&&n.al!=='c')o.alineacion=n.al==='l'?'izquierda':'derecha';if(n.fs&&n.fs!==14)o.tam=n.fs;if(n.ff&&n.ff!=='std')o.fuente=n.ff;if(n.b)o.negrita=true;if(n.i)o.cursiva=true;return o}),
    conexiones:M.conexiones.map(e=>{const o={id:e.id,de:e.de,a:e.a,linea:e.linea,flechas:e.flechas};if(e.texto)o.texto=e.texto;if(e.forma&&e.forma!=='auto')o.forma=e.forma;if(e.off)o.desvio=Math.round(e.off);if(e.sd)o.ladoDe=e.sd;if(e.ed)o.ladoA=e.ed;return o})};
}
const TIPO_ALIAS={inicio:'inicio',start:'inicio',comienzo:'inicio',proceso:'proceso',process:'proceso',actividad:'proceso',tarea:'proceso',paso:'proceso',decision:'decision',condicion:'decision',pregunta:'decision',texto:'texto',text:'texto',nota:'texto',comentario:'texto',fin:'fin',documento:'documento',doc:'documento',formulario:'documento',informe:'documento',subproceso:'subproceso',subrutina:'subproceso','proceso predefinido':'subproceso',datos:'datos','base de datos':'datos',basededatos:'datos',bd:'datos',database:'datos',sistema:'datos',archivo:'datos',end:'fin',termino:'fin',final:'fin',stop:'fin',plazo:'plazocal',retraso:'plazocal',espera:'plazocal',demora:'plazocal',vencimiento:'plazocal',delay:'plazocal',fecha:'plazocal',conector:'conector',conexion:'conector',enlace:'conector',empalme:'conector',circulo:'conector',connector:'conector',calendario:'plazocal',plazocal:'plazocal','fecha limite':'plazocal',fechalimite:'plazocal'};
function fromData(d,warn){
  warn=warn||[];
  if(!d||typeof d!=='object')throw new Error('El contenido no es un flujograma válido.');
  if(!Array.isArray(d.figuras))throw new Error('Falta la lista "figuras".');
  const m={titulo:String(d.titulo||'Flujograma sin nombre').slice(0,120),orient:/^v/.test(norm(d.orientacion))?'v':'h',calles:[],cols:[],dib:[],figuras:[],conexiones:[]};
  {const usedC=new Set();(Array.isArray(d.columnas)?d.columnas:Array.isArray(d.etapas)?d.etapas:Array.isArray(d.fases)?d.fases:[]).forEach((c,i)=>{
    if(typeof c==='string')c={nombre:c};
    const id=c.id&&!usedC.has(sid(c.id))?sid(c.id):rid('k',usedC);usedC.add(id);
    const L={id,nombre:String(c.nombre||c.titulo||'Columna '+(i+1)).slice(0,60),ancho:Math.max(CALLE_MIN,Math.min(CALLE_MAX,Number(c.ancho)||STEP))};
    const tz=Math.round(Number(c.tam));if(tz>=8&&tz<=40&&tz!==13)L.fs=tz;if(FUENTES[c.fuente]&&c.fuente!=='std')L.ff=c.fuente;if(Number(c.giro)===90)L.rot=90;
    m.cols.push(L)})}
  const V=m.orient==='v';
  const usedL=new Set();
  (Array.isArray(d.calles)?d.calles:[]).forEach((c,i)=>{
    if(typeof c==='string')c={nombre:c};
    let id=c.id&&!usedL.has(sid(c.id))?sid(c.id):rid('c',usedL);usedL.add(id);
    const L={id,nombre:String(c.nombre||c.titulo||'Calle '+(i+1)).slice(0,60),alto:Math.max(CALLE_MIN,Math.min(CALLE_MAX,Number(c.alto)||(V?230:170)))};
    {const tz=Math.round(Number(c.tam));if(tz>=8&&tz<=40&&tz!==13)L.fs=tz;if(FUENTES[c.fuente]&&c.fuente!=='std')L.ff=c.fuente;if(Number(c.giro)===90)L.rot=90}
    m.calles.push(L);
  });
  {const ud=new Set(),cl=(v,a,b,df)=>{v=Number(v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):df},hx=v=>/^#[0-9a-fA-F]{6}$/.test(v)?v:null;
   (Array.isArray(d.dibujos)?d.dibujos:[]).slice(0,600).forEach(q=>{
    if(!q||!['rect','ell','linea','flecha','lapiz','resaltador'].includes(q.tipo))return;
    const o={id:rid('d',ud),tipo:q.tipo,c:hx(q.c)||'#D64545',g:cl(q.g,1,40,3)};ud.add(o.id);if(q.p)o.p=true;
    if(q.tipo==='lapiz'||q.tipo==='resaltador'){let pts=(Array.isArray(q.pts)?q.pts:[]).slice(0,8000).map(Number).filter(Number.isFinite);if(pts.length%2)pts.pop();if(pts.length<2)return;o.pts=pts}
    else{for(const k of ['x','y','w','h']){const v=Number(q[k]);if(!Number.isFinite(v))return;o[k]=Math.max(-20000,Math.min(20000,v))}
      if((q.tipo==='rect'||q.tipo==='ell')&&q.r){const r=q.r==='='?'=':hx(q.r);if(r){o.r=r;o.ro=cl(q.ro,.05,1,.3)}}}
    m.dib.push(o)})}
  const laneBy=v=>{if(v==null||v==='')return null;let c=m.calles.find(c=>c.id===sid(v));if(!c)c=m.calles.find(c=>norm(c.nombre)===norm(v));if(!c&&Number.isInteger(+v)&&m.calles[+v-1])c=m.calles[+v-1];return c||null};
  const usedN=new Set();
  if(d.figuras.length>2000){warn.push('Solo se abrieron las primeras 2000 figuras.');d.figuras=d.figuras.slice(0,2000)}
  d.figuras.forEach((f,i)=>{
    if(!f||typeof f!=='object')return;
    const tipo=TIPO_ALIAS[norm(f.tipo)]||'proceso';
    if(!TIPO_ALIAS[norm(f.tipo)])warn.push(`La figura ${i+1} tiene un tipo desconocido ("${f.tipo}"); se usó "proceso".`);
    let id=f.id!=null&&!usedN.has(sid(f.id))?sid(f.id):rid('n',usedN);usedN.add(id);
    let color=norm(f.color);if(['ninguno','sin','transparente','none','sinrelleno'].includes(color))color='nada';
    if(!PAL[color])color=TIPOS[tipo].color;
    const ln=laneBy(f.calle);
    if(f.calle!=null&&f.calle!==''&&!ln)warn.push(`La figura "${f.texto||id}" apunta a una calle que no existe ("${f.calle}").`);
    const paso=Number(f.paso)>0?Number(f.paso):i+1;
    const hasX=Number.isFinite(+f.x)&&f.x!=null&&f.x!=='',hasY=Number.isFinite(+f.y)&&f.y!=null&&f.y!=='';
    const along=V?Y0V+(paso-1)*STEPV:X0+(paso-1)*STEP;
    const lane=m.calles.length?(ln||m.calles[0]):null;
    const cross=lane?(Number(f.fila)>=1?(V?100:52)+(Number(f.fila)-1)*(V?210:112):lane.alto/2):(V?140:100)+((Number(f.fila)||1)-1)*(V?230:130);
    const x=hasX?+f.x:(V?cross:along),y=hasY?+f.y:(V?along:cross);
    const n={id,tipo,texto:String(f.texto==null?'':f.texto).slice(0,400),color,x,y,calle:m.calles.length?(ln||m.calles[0]).id:null};
    if(Number(f.ancho)>60)n.ancho=Math.min(500,Number(f.ancho));
    {const al=norm(f.alineacion||f.align);if(/^(izq|left|l$)/.test(al))n.al='l';else if(/^(der|right|r$)/.test(al))n.al='r';
     const fs=Number(f.tam||f.tamano||f.size);if(fs>=8&&fs<=60&&fs!==14)n.fs=Math.round(fs);
     const ff=norm(f.fuente||f.letra);if(FUENTES[ff]&&ff!=='std')n.ff=ff;
     if(f.negrita===true||f.bold===true)n.b=true;if(f.cursiva===true||f.italic===true)n.i=true}
    m.figuras.push(n);
  });
  // que cada calle alcance para sus figuras
  for(const n of m.figuras){if(!n.calle)continue;const c=m.calles.find(c=>c.id===n.calle);const h=nodeSize(n).h;const sz=nodeSize(n);c.alto=Math.max(c.alto,Math.ceil(((V?n.x+sz.w/2:n.y+h/2)+24)/10)*10)}
  const ids=new Set(m.figuras.map(n=>n.id)),usedE=new Set();
  (Array.isArray(d.conexiones)?d.conexiones:[]).forEach((c,i)=>{
    if(!c)return;const de=sid(c.de!=null?c.de:c.desde!=null?c.desde:c.from),a=sid(c.a!=null?c.a:c.hasta!=null?c.hasta:c.to);
    if(!ids.has(de)||!ids.has(a)||de===a){warn.push(`La conexión ${i+1} (${de} → ${a}) se omitió porque una figura no existe.`);return}
    const ln=norm(c.linea),fl=norm(c.flechas);
    let id=c.id&&!usedE.has(sid(c.id))?sid(c.id):rid('e',usedE);usedE.add(id);
    m.conexiones.push({id,de,a,texto:c.texto?String(c.texto).slice(0,60):'',
      linea:['punteada','discontinua','dashed','punteado'].includes(ln)?'punteada':'continua',
      flechas:['ambas','ambos','doble','dos','<->','both'].includes(fl)?'ambas':['ninguna','sin','no','none','-','ninguno'].includes(fl)?'ninguna':'fin',
      forma:['hvh','vhv','lhv','lvh'].includes(norm(c.forma))?norm(c.forma):'auto',off:Number.isFinite(+c.desvio)?Math.max(-3000,Math.min(3000,+c.desvio)):0,
      ...(['l','r','t','b'].includes(c.ladoDe)?{sd:c.ladoDe}:{}),...(['l','r','t','b'].includes(c.ladoA)?{ed:c.ladoA}:{})});
  });
  return m;
}
function parseText(txt,warn){
  let t=String(txt||'').trim();
  if(!t)throw new Error('No hay texto para abrir.');
  const a=t.indexOf('{'),b=t.lastIndexOf('}');
  if(a<0||b<a)throw new Error('No encontré un flujograma en el texto (debe empezar con { ).');
  let d;try{d=JSON.parse(t.slice(a,b+1))}catch(e){throw new Error('El texto no es JSON válido: '+e.message)}
  return fromData(d,warn);
}

/* ---------- historial y guardado ---------- */
function snap(){return JSON.stringify(serialize())}
function resetHist(){hist=[snap()];hi=0;updUndo()}
function updUndo(){$('b-undo').disabled=hi<=0;$('b-redo').disabled=hi>=hist.length-1}
function changed(){
  userTouched=true;
  const s=snap();if(s===hist[hi]){refresh();return}
  hist=hist.slice(0,hi+1);hist.push(s);if(hist.length>150)hist.shift();hi=hist.length-1;
  updUndo();scheduleSave();refresh();
}
function restore(i){
  hi=i;M=fromData(JSON.parse(hist[hi]));
  const ids=new Set(M.figuras.map(n=>n.id));selN=new Set([...selN].filter(x=>ids.has(x)));
  if(selE&&!M.conexiones.find(e=>e.id===selE))selE=null;if(selL&&!M.calles.find(c=>c.id===selL))selL=null;if(selC&&!(M.cols||[]).find(c=>c.id===selC))selC=null;if(selD&&!(M.dib||[]).find(d=>d.id===selD))selD=null;
  $('titulo').value=M.titulo;updUndo();scheduleSave();refresh();
}
const undo=()=>{if(hi>0){closeEditor(false);restore(hi-1)}};
const redo=()=>{if(hi<hist.length-1){closeEditor(false);restore(hi+1)}};

let db=null,col=null,saveTimer=0,saving=false,again=false;
function setEstado(t){$('estado').textContent=t}
function scheduleSave(){setEstado('Guardando…');clearTimeout(saveTimer);saveTimer=setTimeout(doSave,1200)}
/* Almacén: dentro de Claude, tu cuenta; en la app instalada, este navegador (IndexedDB, varios flujogramas). */
const IDBN='flujograma',IDBS='flujos';let idbP=null;
function idbOpen(){if(idbP)return idbP;idbP=new Promise((res,rej)=>{try{const r=indexedDB.open(IDBN,1);r.onupgradeneeded=()=>r.result.createObjectStore(IDBS,{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}});return idbP}
function idbTx(mode,fn){return idbOpen().then(db=>new Promise((res,rej)=>{const t=db.transaction(IDBS,mode);const rq=fn(t.objectStore(IDBS));t.oncomplete=()=>res(rq&&rq.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}))}
const store={
  ok:()=>!!col||typeof indexedDB!=='undefined',
  async list(){if(col){const s=await col.get();return s.docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()}))}return (await idbTx('readonly',st=>st.getAll()))||[]},
  async get(id){return (await store.list()).find(r=>r.id===id)||null},
  async put(r){if(col){await col.doc(r.id).set({nombre:r.nombre,datos:r.datos,actualizado:r.actualizado});return}await idbTx('readwrite',st=>st.put(r))},
  async del(id){if(col){await col.doc(id).delete();return}await idbTx('readwrite',st=>st.delete(id))}
};
async function doSave(){
  if(saving){again=true;return}
  saving=true;
  try{
    const datos=JSON.stringify(serialize());
    if(col&&flowId){
      if(datos.length>240000){setEstado('Muy grande para sincronizar: guarda un archivo');}
      else{await store.put({id:flowId,nombre:M.titulo,datos,actualizado:Date.now()});setEstado('Guardado y sincronizado ✓')}
    }else{
      let okIdb=false;
      if(typeof indexedDB!=='undefined'){try{await store.put({id:flowId,nombre:M.titulo,datos,actualizado:Date.now()});okIdb=true}catch(e){}}
      let okLs=false;try{localStorage.setItem('flujograma-actual',datos);localStorage.setItem('flujograma-ultimo',flowId);okLs=true}catch(e){}
      setEstado(okIdb?'Guardado en este navegador ✓':okLs?'Guardado solo en este navegador':'Sin guardado automático: usa Guardar archivo')
    }
  }catch(e){setEstado('No se pudo sincronizar: usa Guardar archivo')}
  saving=false;if(again){again=false;scheduleSave()}
}
function loadModel(m,id,keepView){
  closeEditor(false);M=m;flowId=id||('f'+Date.now().toString(36)+Math.random().toString(36).slice(2,5));
  selN=new Set();selE=null;selL=null;selC=null;selD=null;$('titulo').value=M.titulo;resetHist();refresh();if(!keepView)fit();
  try{localStorage.setItem('flujograma-ultimo',flowId)}catch(e){}
}

/* ---------- selección y barra contextual ---------- */
function clearSel(){selN=new Set();selE=null;selL=null;selC=null;selD=null}
let cinta='marino',fmtClip=null;try{cinta=localStorage.getItem('flujograma_cinta')||'marino'}catch(e){}
const CINTAS={marino:['Azul marino','#14213D'],pizarra:['Azul pizarra','#DCE6F3'],hielo:['Azul hielo','#EAF1FB'],crema:['Crema (clásico)','#FFFCF7']};
function aplicarCinta(){const r=document.documentElement;if(cinta==='crema'||!CINTAS[cinta]||isDark())r.removeAttribute('data-cinta');else r.setAttribute('data-cinta',cinta)}
function refresh(){aplicarCinta();render();renderBar()}
function swatches(cur){
  const dark=isDark();let h='<span class="lbl">Color</span>';
  for(const k in PAL){const p=pal(k,dark);
    h+=`<button class="sw${cur===k?' on':''}" data-a="color:${k}" title="${PAL[k].n}" aria-label="${PAL[k].n}" style="background:${k==='nada'?'transparent':p.f};border-color:${k==='nada'?'var(--muted)':p.s};${k==='nada'?'border-style:dashed':''}"></button>`}
  return h;
}
function setTool(k){
  tool=k||null;clearSel();if(tool==='lapiz'||tool==='resaltador'||tool==='erase'||tool)closeEditor(true);
  $('cv').dataset.tool=tool||'';refresh();
}
function eraseAt(e){
  const el=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.closest&&x.closest('[data-d]'));
  if(!el)return false;const id=el.closest('[data-d]').dataset.d;const n=M.dib.length;M.dib=M.dib.filter(d=>d.id!==id);
  if(M.dib.length!==n){render();return true}return false;
}
function dibBox0(d){return d.pts?{pts:d.pts.slice()}:{x:d.x,y:d.y,w:d.w,h:d.h}}
function dibBar(){
  const d=(M.dib||[]).find(x=>x.id===selD),pen=d?!!d.pts:(tool==='lapiz'||tool==='resaltador'),shape=d?(d.tipo==='rect'||d.tipo==='ell'):(tool==='rect'||tool==='ell');
  const cfg=d||(tool==='lapiz'?penCfg:tool==='resaltador'?hlCfg:shapeCfg),line=d?(d.tipo==='linea'||d.tipo==='flecha'):(tool==='linea'||tool==='flecha');
  let h=`<span class="lbl"><b>${d?DNOM[d.tipo]:tool==='erase'?'Goma':'Dibujar: '+DNOM[tool]}</b></span>`;
  if(tool==='erase'&&!d)return h+'<span class="lbl">Pasa sobre un trazo o forma para borrarlo.</span><button data-a="dlisto" class="primary">Listo</button>';
  h+='<span class="lbl">Color</span>'+DCOL.map(c=>`<button class="sw${cfg.c.toUpperCase()===c?' on':''}" data-a="dc:${c}" title="${c}" aria-label="Color ${c}" style="background:${c};border-color:#888"></button>`).join('')+`<input type="color" id="b-dcol" value="${cfg.c}" title="Otro color" aria-label="Otro color" style="width:34px;height:30px;padding:0;border:1px solid var(--line);border-radius:8px;background:var(--btn)">`;
  h+=`<span class="sep"></span><span class="lbl">Grosor</span><select id="b-dg" aria-label="Grosor">${[1,2,3,4,6,8,12,16,24,32].map(v=>`<option value="${v}"${cfg.g===v?' selected':''}>${v}</option>`).join('')}</select>`;
  if(!pen)h+=`<button data-a="dp" class="${cfg.p?'on':''}" title="Línea punteada">Punteado</button>`;
  if(shape){const fo=cfg.r===undefined||cfg.r===null?'':cfg.r;
    h+=`<span class="sep"></span><span class="lbl">Relleno</span><select id="b-dr" aria-label="Relleno"><option value=""${fo===''?' selected':''}>Sin relleno</option><option value="="${fo==='='?' selected':''}>Mismo color</option><option value="#FFE066"${fo==='#FFE066'?' selected':''}>Amarillo</option><option value="#9BE7B0"${fo==='#9BE7B0'?' selected':''}>Verde</option><option value="#A8D8FF"${fo==='#A8D8FF'?' selected':''}>Celeste</option><option value="#FFB3C7"${fo==='#FFB3C7'?' selected':''}>Rosado</option></select>`;
    h+=`<select id="b-dro" aria-label="Opacidad del relleno"${fo===''?' disabled':''}>${[[.15,'15 %'],[.3,'30 %'],[.5,'50 %'],[.75,'75 %'],[1,'100 %']].map(([v,t])=>`<option value="${v}"${Math.abs((cfg.ro||.3)-v)<.01?' selected':''}>${t}</option>`).join('')}</select>`}
  if(d)h+='<span class="sep"></span><button data-a="dfront" title="Pasar por encima de lo demás">Al frente</button><button data-a="ddup">Duplicar</button><button class="danger" data-a="ddel">Eliminar</button>';
  else h+='<span class="sep"></span><button data-a="dlisto" class="primary">Listo</button>';
  return h;
}
function renderBar(){
  const b=$('bar');let h='';
  if(selD||(tool&&!selN.size)){h=dibBar()}
  else if(selN.size){
    const ns=M.figuras.filter(n=>selN.has(n.id)),cols=new Set(ns.map(n=>n.color)),tps=new Set(ns.map(n=>n.tipo));
    h+='<span class="lbl"><b>Figura</b></span>'+swatches(cols.size===1?[...cols][0]:null)+'<span class="sep"></span>';
    h+=`<select id="b-tipo" aria-label="Tipo de figura">${tps.size>1?'<option value="">Tipo…</option>':''}${Object.keys(TIPOS).map(k=>`<option value="${k}"${tps.size===1&&tps.has(k)?' selected':''}>${TIPOS[k].label}</option>`).join('')}</select>`;
    h+='<button data-a="texto">Escribir</button><button data-a="dup">Duplicar</button><button data-a="cimg" title="Copia las figuras como imagen para pegar en Word o PowerPoint (también con Ctrl+C)">Copiar imagen</button><button class="danger" data-a="del">Eliminar</button>';
    if(ns.length>1){h+='<span class="sep"></span><span class="lbl">Alinear</span>'+[['aizq','⇤','Alinear al borde izquierdo'],['acx','↔','Centrar en vertical (mismo eje)'],['ader','⇥','Alinear al borde derecho'],['asup','⤒','Alinear al borde de arriba'],['acy','↕','Centrar en horizontal (mismo eje)'],['ainf','⤓','Alinear al borde de abajo']].map(([a,t,ti])=>`<button data-a="${a}" title="${ti}" aria-label="${ti}">${t}</button>`).join('');
      if(ns.length>2)h+='<button data-a="dh" title="Repartir parejo en horizontal">Repartir ↔</button><button data-a="dv" title="Repartir parejo en vertical">Repartir ↕</button>'}
    const one=k=>{const v=new Set(ns.map(n=>n[k]));return v.size===1?[...v][0]:undefined};
    const al=one('al')||'c',fs=one('fs')||14,ff=one('ff')||'std';
    h+='<span class="sep"></span><span class="fmt" style="display:contents"><span class="lbl">Texto</span>';
    h+=[['l','Izq','Alinear a la izquierda'],['c','Cen','Centrar'],['r','Der','Alinear a la derecha']].map(([v,t,ti])=>`<button data-a="al:${v}" title="${ti}" class="${al===v?'on':''}">${t}</button>`).join('');
    h+=`<select id="b-fs" aria-label="Tamaño de letra">${one('fs')===undefined?'<option value="">Tam…</option>':''}${TAMS.map(t=>`<option value="${t}"${fs===t?' selected':''}>${t}</option>`).join('')}</select>`;
    h+=`<select id="b-ff" aria-label="Tipo de letra">${one('ff')===undefined?'<option value="">Letra…</option>':''}${Object.keys(FUENTES).map(k=>`<option value="${k}" style="font-family:${FUENTES[k].f.replace(/"/g,'&quot;')}"${ff===k?' selected':''}>${FUENTES[k].n}</option>`).join('')}</select>`;
    h+=`<button data-a="b" title="Negrita" class="${one('b')?'on':''}"><b>N</b></button><button data-a="i" title="Cursiva" class="${one('i')?'on':''}"><i>C</i></button><button data-a="cfmt" title="Copiar el formato de texto de la figura" aria-label="Copiar formato de texto">Copiar</button><button data-a="pfmt" title="Pegar el formato de texto copiado" aria-label="Pegar formato de texto"${fmtClip?'':' disabled'}>Pegar</button></span>`;
  }else if(selE){
    const e=M.conexiones.find(e=>e.id===selE);
    if(e){
      h+=`<span class="lbl">Línea</span><button data-a="linea:continua" class="${e.linea==='continua'?'on':''}">Continua</button><button data-a="linea:punteada" class="${e.linea==='punteada'?'on':''}">Punteada</button><span class="sep"></span>`;
      h+=`<span class="lbl">Flechas</span><button data-a="flechas:fin" class="${e.flechas==='fin'?'on':''}" title="Flecha hacia el final">→</button><button data-a="flechas:ambas" class="${e.flechas==='ambas'?'on':''}" title="Flechas en ambos sentidos">↔</button><button data-a="flechas:ninguna" class="${e.flechas==='ninguna'?'on':''}" title="Sin flechas">—</button><span class="sep"></span>`;
      h+=`<span class="lbl">Recorrido</span><select id="b-forma" aria-label="Forma del recorrido"><option value="auto"${(!e.forma||e.forma==='auto')?' selected':''}>Automático</option><option value="hvh"${e.forma==='hvh'?' selected':''}>Z horizontal</option><option value="vhv"${e.forma==='vhv'?' selected':''}>Z vertical</option><option value="lhv"${e.forma==='lhv'?' selected':''}>L horizontal primero</option><option value="lvh"${e.forma==='lvh'?' selected':''}>L vertical primero</option></select>`;
      h+=`<button data-a="enderezar" title="Vuelve el tramo movido a su lugar"${e.off?'':' disabled'}>Centrar tramo</button><button data-a="lados" title="Los extremos vuelven a elegir su lado solos"${(e.sd||e.ed)?'':' disabled'}>Lados automáticos</button><span class="sep"></span>`;
      h+='<button data-a="etq">Texto (Sí / No…)</button><button data-a="inv">Invertir</button><button class="danger" data-a="del">Eliminar</button>';
    }
  }else if(selC&&(M.cols||[]).find(c=>c.id===selC)){
    const c=M.cols.find(c=>c.id===selC),i=M.cols.indexOf(c),V=isV();
    h+=`<span class="lbl"><b>Columna</b></span><button data-a="crename">Renombrar</button><button data-a="cup" ${i===0?'disabled':''}>${V?'↑ Antes':'← Antes'}</button><button data-a="cdown" ${i===M.cols.length-1?'disabled':''}>${V?'↓ Después':'→ Después'}</button><button data-a="cbig">Más ancha</button><button data-a="csmall">Más angosta</button><button data-a="cancho" title="Escribir el ancho exacto">Ancho…</button><span class="sep"></span><span class="lbl">Nombre</span><select id="b-cfs" aria-label="Tamaño del nombre">${TAMS.concat([13]).sort((p,q)=>p-q).filter((v,k,ar)=>ar.indexOf(v)===k).map(t=>`<option value="${t}"${(c.fs||13)===t?' selected':''}>${t}</option>`).join('')}</select><select id="b-cff" aria-label="Letra del nombre">${Object.keys(FUENTES).map(k=>`<option value="${k}" style="font-family:${FUENTES[k].f.replace(/"/g,'&quot;')}"${(c.ff||'std')===k?' selected':''}>${FUENTES[k].n}</option>`).join('')}</select><button data-a="crot:0" title="Nombre horizontal" class="${c.rot===90?'':'on'}">0°</button><button data-a="crot:90" title="Nombre girado 90°" class="${c.rot===90?'on':''}">90°</button><span class="sep"></span><button class="danger" data-a="cdel">Eliminar</button>`;
  }else if(selL){
    const i=M.calles.findIndex(c=>c.id===selL);
    if(i>=0)h+=`<span class="lbl">Calle</span><button data-a="lrename">Renombrar</button><button data-a="lup" ${i===0?'disabled':''}>↑ Subir</button><button data-a="ldown" ${i===M.calles.length-1?'disabled':''}>↓ Bajar</button><button data-a="lbig">Más alta</button><button data-a="lsmall">Más baja</button><button data-a="lalto" title="Escribir el alto exacto">Alto…</button><span class="sep"></span><span class="lbl">Nombre</span><select id="b-lfs" aria-label="Tamaño del nombre">${TAMS.concat([13]).sort((p,q)=>p-q).filter((v,k,ar)=>ar.indexOf(v)===k).map(t=>`<option value="${t}"${(M.calles[i].fs||13)===t?' selected':''}>${t}</option>`).join('')}</select><select id="b-lff" aria-label="Letra del nombre">${Object.keys(FUENTES).map(k=>`<option value="${k}" style="font-family:${FUENTES[k].f.replace(/"/g,'&quot;')}"${(M.calles[i].ff||'std')===k?' selected':''}>${FUENTES[k].n}</option>`).join('')}</select><button data-a="lrot:0" title="Nombre horizontal" class="${M.calles[i].rot===90?'':'on'}">0°</button><button data-a="lrot:90" title="Nombre girado 90°" class="${M.calles[i].rot===90?'on':''}">90°</button><span class="sep"></span><button class="danger" data-a="ldel">Eliminar</button>`;
  }
  b.innerHTML=h||'<span class="vacio">Selecciona una figura, línea, calle o columna para editarla aquí.</span>';
}
$('bar').addEventListener('click',e=>{
  const bt=e.target.closest('[data-a]');if(!bt)return;
  const [a,v]=bt.dataset.a.split(':');
  if(a==='color'){M.figuras.forEach(n=>{if(selN.has(n.id))n.color=v});changed()}
  else if(a==='texto'){const id=[...selN][0];if(id)openEditor('node',id)}
  else if(a==='dup'){copySel();pasteClip()}
  else if(a==='cimg')copiarImagen(false);
  else if(a==='del')delSel();
  else if(a==='linea'||a==='flechas'){const x=M.conexiones.find(x=>x.id===selE);if(x){x[a]=v;changed()}}
  else if(a==='etq')openEditor('edge',selE);
  else if(a==='al'){M.figuras.forEach(n=>{if(selN.has(n.id)){if(v==='c')delete n.al;else n.al=v}});changed()}
  else if(a==='b'||a==='i'){const ns=M.figuras.filter(n=>selN.has(n.id)),on=!ns.every(n=>n[a]);ns.forEach(n=>{if(on)n[a]=true;else delete n[a]});changed()}
  else if(/^(aizq|acx|ader|asup|acy|ainf|dh|dv)$/.test(a))alinear(a);
  else if(a==='cfmt'){const n=M.figuras.find(n=>selN.has(n.id));if(n){fmtClip={al:n.al,fs:n.fs,ff:n.ff,b:n.b,i:n.i};renderBar();toast('Formato copiado. Selecciona otras figuras y pulsa «Pegar formato».')}}
  else if(a==='pfmt'){if(fmtClip){M.figuras.forEach(n=>{if(selN.has(n.id))['al','fs','ff','b','i'].forEach(k=>{if(fmtClip[k]===undefined)delete n[k];else n[k]=fmtClip[k]})});changed()}}
  else if(a==='lados'){const x=M.conexiones.find(x=>x.id===selE);if(x){delete x.sd;delete x.ed;changed()}}
  else if(a==='enderezar'){const x=M.conexiones.find(x=>x.id===selE);if(x){x.off=0;changed()}}
  else if(a==='dlisto')setTool(null);
  else if(/^(dc|dp|dfront|ddup|ddel)$/.test(a)){const d=M.dib.find(x=>x.id===selD),cfg=d||(tool==='lapiz'?penCfg:tool==='resaltador'?hlCfg:shapeCfg);
    if(a==='dc'){cfg.c=v;if(d)changed();else renderBar()}
    else if(a==='dp'){cfg.p=!cfg.p;if(d){if(!cfg.p)delete d.p;changed()}else renderBar()}
    else if(d&&a==='dfront'){M.dib=M.dib.filter(x=>x!==d).concat([d]);changed()}
    else if(d&&a==='ddup'){const u=new Set(M.dib.map(x=>x.id)),c=JSON.parse(JSON.stringify(d));c.id=rid('d',u);if(c.pts)c.pts=c.pts.map((q,i)=>q+20);else{c.x+=20;c.y+=20}M.dib.push(c);selD=c.id;changed()}
    else if(d&&a==='ddel'){delSel()}}
  else if(a==='crename')openEditor('col',selC);
  else if(a==='cup')moveCol(selC,-1);else if(a==='cdown')moveCol(selC,1);
  else if(a==='cbig'||a==='csmall'){const c=M.cols.find(c=>c.id===selC);if(c){c.ancho=Math.max(CALLE_MIN,Math.min(CALLE_MAX,c.ancho+(a==='cbig'?40:-40)));changed()}}
  else if(a==='cancho'){const c=M.cols.find(c=>c.id===selC);if(c)anchoCol(c)}
  else if(a==='crot'){const c=M.cols.find(c=>c.id===selC);if(c){if(v==='90')c.rot=90;else delete c.rot;changed()}}
  else if(a==='cdel')delCol(selC);
  else if(a==='lrot'){const c=M.calles.find(c=>c.id===selL);if(c){if(v==='90')c.rot=90;else delete c.rot;changed()}}
  else if(a==='lalto'){const c=M.calles.find(c=>c.id===selL);if(c)altoCalle(c)}
  else if(a==='inv'){const x=M.conexiones.find(x=>x.id===selE);if(x){[x.de,x.a]=[x.a,x.de];[x.sd,x.ed]=[x.ed,x.sd];if(!x.sd)delete x.sd;if(!x.ed)delete x.ed;changed()}}
  else if(a==='lrename')openEditor('lane',selL);
  else if(a==='lup')moveLane(selL,-1);else if(a==='ldown')moveLane(selL,1);
  else if(a==='lbig'||a==='lsmall'){const c=M.calles.find(c=>c.id===selL);if(c){c.alto=Math.max(CALLE_MIN,Math.min(CALLE_MAX,c.alto+(a==='lbig'?40:-40)));changed()}}
  else if(a==='ldel')delLane(selL);
});
$('bar').addEventListener('change',e=>{
  if(e.target.id==='b-fs'&&e.target.value){const v=+e.target.value;M.figuras.forEach(n=>{if(selN.has(n.id)){if(v===14)delete n.fs;else n.fs=v}});changed();return}
  if(e.target.id==='b-ff'&&e.target.value){const v=e.target.value;M.figuras.forEach(n=>{if(selN.has(n.id)){if(v==='std')delete n.ff;else n.ff=v}});changed();return}
  if(e.target.id==='b-dcol'||e.target.id==='b-dg'||e.target.id==='b-dr'||e.target.id==='b-dro'){
    const d=M.dib.find(x=>x.id===selD),cfg=d||(tool==='lapiz'?penCfg:tool==='resaltador'?hlCfg:shapeCfg),id=e.target.id,v=e.target.value;
    if(id==='b-dcol')cfg.c=v.toUpperCase();else if(id==='b-dg')cfg.g=+v;else if(id==='b-dro')cfg.ro=+v;
    else{if(v===''){delete cfg.r;if(!d)cfg.r=null}else{cfg.r=v;if(!cfg.ro)cfg.ro=.3}}
    if(d)changed();else renderBar();return}
  if(e.target.id==='b-cfs'){const c=M.cols.find(c=>c.id===selC);if(c){const v=+e.target.value;if(v===13)delete c.fs;else c.fs=v;changed()}return}
  if(e.target.id==='b-cff'){const c=M.cols.find(c=>c.id===selC);if(c){const v=e.target.value;if(v==='std')delete c.ff;else c.ff=v;changed()}return}
  if(e.target.id==='b-lfs'){const c=M.calles.find(c=>c.id===selL);if(c){const v=+e.target.value;if(v===13)delete c.fs;else c.fs=v;changed()}return}
  if(e.target.id==='b-lff'){const c=M.calles.find(c=>c.id===selL);if(c){const v=e.target.value;if(v==='std')delete c.ff;else c.ff=v;changed()}return}
  if(e.target.id==='b-forma'){const x=M.conexiones.find(x=>x.id===selE);if(x){x.forma=e.target.value;x.off=0;changed()}return}
  if(e.target.id==='b-tipo'&&e.target.value){
    M.figuras.forEach(n=>{if(selN.has(n.id)){if(n.color===TIPOS[n.tipo].color)n.color=TIPOS[e.target.value].color;n.tipo=e.target.value}});changed();
  }
});

function alinear(a){
  const ns=M.figuras.filter(n=>selN.has(n.id)&&G[n.id]);if(ns.length<2)return;
  const gs=ns.map(n=>({n,g:G[n.id]}));
  const L=g=>g.x-g.w/2,Rr=g=>g.x+g.w/2,T=g=>g.y-g.h/2,B=g=>g.y+g.h/2;
  const pos=new Map();
  if(a==='aizq'){const v=Math.min(...gs.map(o=>L(o.g)));gs.forEach(o=>pos.set(o.n.id,[v+o.g.w/2,o.g.y]))}
  else if(a==='ader'){const v=Math.max(...gs.map(o=>Rr(o.g)));gs.forEach(o=>pos.set(o.n.id,[v-o.g.w/2,o.g.y]))}
  else if(a==='acx'){const v=gs.reduce((s,o)=>s+o.g.x,0)/gs.length;gs.forEach(o=>pos.set(o.n.id,[v,o.g.y]))}
  else if(a==='asup'){const v=Math.min(...gs.map(o=>T(o.g)));gs.forEach(o=>pos.set(o.n.id,[o.g.x,v+o.g.h/2]))}
  else if(a==='ainf'){const v=Math.max(...gs.map(o=>B(o.g)));gs.forEach(o=>pos.set(o.n.id,[o.g.x,v-o.g.h/2]))}
  else if(a==='acy'){const v=gs.reduce((s,o)=>s+o.g.y,0)/gs.length;gs.forEach(o=>pos.set(o.n.id,[o.g.x,v]))}
  else{
    const H=a==='dh',key=H?'x':'y',sz=H?'w':'h';
    const so=[...gs].sort((p,q)=>p.g[key]-q.g[key]);
    const a0=so[0].g[key]-so[0].g[sz]/2,a1=so[so.length-1].g[key]+so[so.length-1].g[sz]/2;
    const tot=so.reduce((s,o)=>s+o.g[sz],0),gap=(a1-a0-tot)/(so.length-1);let cur=a0;
    so.forEach(o=>{const c=cur+o.g[sz]/2;pos.set(o.n.id,H?[c,o.g.y]:[o.g.x,c]);cur+=o.g[sz]+gap});
  }
  pos.forEach(([x,y],id)=>placeAbs(M.figuras.find(n=>n.id===id),Math.round(x),Math.round(y),false));
  changed();
}

/* ---------- edición de contenido ---------- */
function newNode(tipo,x,y,texto){
  const T=TIPOS[tipo];let calle=null,ry=y;
  const n={id:rid('n',new Set(M.figuras.map(n=>n.id))),tipo,texto:texto==null?(tipo==='conector'?'A':T.label):texto,color:T.color,x:0,y:0,calle:null};
  placeAbs(n,x,y,true);M.figuras.push(n);return n;
}
const snapG=v=>Math.round(v/GRID)*GRID;
// coloca una figura en coordenadas absolutas del lienzo, asignándola a la calle que corresponda
function placeAbs(n,ax,ay,snap){
  const V=isV(),s=nodeSize(n);
  if(snap){ax=snapG(ax);ay=snapG(ay)}
  if(M.calles.length){
    const cc=V?ax:ay,c=laneAtY(cc);n.calle=c.id;
    const half=(V?s.w:s.h)/2,rel=Math.max(10+half*0,Math.min(c.alto-10,cc-LT[c.id]));
    const along=V?Math.max(ay,HH+s.h/2+10):Math.max(ax,HW+s.w/2+10);
    if(V){n.x=rel;n.y=along}else{n.y=rel;n.x=along}
  }else{n.calle=null;n.x=ax;n.y=ay}
}
function addAtCenter(tipo){
  const r=$('cv').getBoundingClientRect();const c={x:(r.width/2-view.tx)/view.k,y:(r.height/2-view.ty)/view.k};
  firstAdd=(firstAdd+1)%6;
  const n=newNode(tipo,c.x+firstAdd*24,c.y+firstAdd*24);
  clearSel();selN.add(n.id);changed();openEditor('node',n.id);
}
function delSel(){
  if(selN.size){M.conexiones=M.conexiones.filter(e=>!selN.has(e.de)&&!selN.has(e.a));M.figuras=M.figuras.filter(n=>!selN.has(n.id));selN=new Set()}
  else if(selE){M.conexiones=M.conexiones.filter(e=>e.id!==selE);selE=null}
  else if(selD){M.dib=M.dib.filter(d=>d.id!==selD);selD=null}
  else return;
  changed();
}
async function copiarImagen(quiet){
  const ids=new Set([...selN].filter(i=>G[i]));if(!ids.size)return;
  try{
    const sc=scene({screen:false,dark:false,tight:true,only:ids});
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    ids.forEach(i=>{const g=G[i];x0=Math.min(x0,g.x-g.w/2);y0=Math.min(y0,g.y-g.h/2);x1=Math.max(x1,g.x+g.w/2);y1=Math.max(y1,g.y+g.h/2)});
    M.conexiones.forEach(e=>{if(ids.has(e.de)&&ids.has(e.a)){(RT[e.id]||[]).forEach(p=>{x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)})}});
    const pad=12,x=Math.floor(x0-pad),y=Math.floor(y0-pad),w=Math.ceil(x1-x0+pad*2),h=Math.ceil(y1-y0+pad*2);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${sc.svg}</svg>`;
    const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
    const k=Math.min(3,6000/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));
    await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
    toast('Imagen copiada. Pégala en Word o PowerPoint con Ctrl+V.');
  }catch(e){if(!quiet)toast('No se pudo copiar la imagen. Usa «Exportar → PNG».')}
}
function copySel(){
  if(!selN.size)return;
  clip={f:M.figuras.filter(n=>selN.has(n.id)).map(n=>({...n})),e:M.conexiones.filter(e=>selN.has(e.de)&&selN.has(e.a)).map(e=>({...e}))};
}
function pasteClip(){
  if(!clip||!clip.f.length)return;
  const map={},used=new Set(M.figuras.map(n=>n.id));selN=new Set();selE=null;selL=null;selC=null;selD=null;
  clip.f.forEach(n=>{const id=rid('n',used);used.add(id);map[n.id]=id;const c=M.calles.find(c=>c.id===n.calle)||M.calles[0];
    const m={...n,id,x:n.x+30,y:n.y+30,calle:c?c.id:null};if(c){if(isV())m.x=Math.min(m.x,c.alto-20);else m.y=Math.min(m.y,c.alto-20)}M.figuras.push(m);selN.add(id)});
  const ue=new Set(M.conexiones.map(e=>e.id));
  clip.e.forEach(e=>{const id=rid('e',ue);ue.add(id);M.conexiones.push({...e,id,de:map[e.de],a:map[e.a]})});
  clip.f=clip.f.map(n=>({...n,x:n.x+30,y:n.y+30}));
  changed();
}
function addEdge(de,a){
  if(de===a||M.conexiones.some(e=>e.de===de&&e.a===a))return null;
  const e={id:rid('e',new Set(M.conexiones.map(e=>e.id))),de,a,texto:'',linea:'continua',flechas:'fin'};
  const src=M.figuras.find(n=>n.id===de);
  M.conexiones.push(e);return e;
}
/* calles */
function addLane(){
  const used=new Set(M.calles.map(c=>c.id));
  const V=isV(),c={id:rid('c',used),nombre:'Calle '+(M.calles.length+1),alto:V?230:170};
  if(!M.calles.length&&M.figuras.length){
    let top=1e9,bot=-1e9;M.figuras.forEach(n=>{const z=nodeSize(n),hs=(V?z.w:z.h)/2,cc=V?n.x:n.y;top=Math.min(top,cc-hs);bot=Math.max(bot,cc+hs)});
    c.alto=Math.max(c.alto,Math.ceil((bot-top+80)/10)*10);
    M.figuras.forEach(n=>{const z=nodeSize(n);n.calle=c.id;if(V){n.x=n.x-top+40;n.y=Math.max(n.y,HH+z.h/2+10)}else{n.y=n.y-top+40;n.x=Math.max(n.x,HW+z.w/2+10)}});
  }
  M.calles.push(c);clearSel();selL=c.id;changed();openEditor('lane',c.id);
}
function addCol(){
  M.cols=M.cols||[];const used=new Set(M.cols.map(c=>c.id));
  const c={id:rid('k',used),nombre:'Columna '+(M.cols.length+1),ancho:STEP};
  M.cols.push(c);clearSel();selC=c.id;changed();openEditor('col',c.id);
}
function delCol(id){const i=(M.cols||[]).findIndex(c=>c.id===id);if(i<0)return;M.cols.splice(i,1);selC=null;changed();toast('Columna eliminada. Las figuras no se movieron. Puedes deshacer con Ctrl+Z.')}
function moveCol(id,dir){const i=M.cols.findIndex(c=>c.id===id),j=i+dir;if(i<0||j<0||j>=M.cols.length)return;[M.cols[i],M.cols[j]]=[M.cols[j],M.cols[i]];changed()}
function anchoCol(c){
  openModal('Ancho de la columna',`<p>Escribe el ancho en píxeles (de ${CALLE_MIN} a ${CALLE_MAX}). Hoy: <b>${c.ancho}</b>.</p><input id="m-ancho" type="number" min="${CALLE_MIN}" max="${CALLE_MAX}" step="10" value="${c.ancho}" style="font-size:16px;padding:8px;border:1px solid var(--line);border-radius:10px;width:140px;background:var(--btn)">`,'<button id="m-c">Cancelar</button><button id="m-ok" class="primary">Aplicar</button>');
  $('m-c').onclick=closeModal;
  $('m-ok').onclick=()=>{const v=Math.round(+$('m-ancho').value);if(!(v>=CALLE_MIN&&v<=CALLE_MAX)){toast(`Debe estar entre ${CALLE_MIN} y ${CALLE_MAX}.`);return}c.ancho=v;closeModal();changed()};
  $('m-ancho').focus();$('m-ancho').select();
}
function moveLane(id,dir){
  const i=M.calles.findIndex(c=>c.id===id),j=i+dir;if(i<0||j<0||j>=M.calles.length)return;
  [M.calles[i],M.calles[j]]=[M.calles[j],M.calles[i]];changed();
}
function altoCalle(c){
  openModal('Alto de la calle',`<p>Escribe el alto en píxeles (de ${CALLE_MIN} a ${CALLE_MAX}). Hoy: <b>${c.alto}</b>.</p><input id="m-alto" type="number" min="${CALLE_MIN}" max="${CALLE_MAX}" step="10" value="${c.alto}" style="font-size:16px;padding:8px;border:1px solid var(--line);border-radius:12px;background:var(--canvas);color:var(--ink)" aria-label="Alto de la calle en píxeles">`,'<button id="m-c">Cancelar</button><button id="m-ok" class="primary">Aplicar</button>');
  $('m-c').onclick=closeModal;
  $('m-ok').onclick=()=>{const v=Math.round(+$('m-alto').value);if(!(v>=CALLE_MIN&&v<=CALLE_MAX)){toast(`Debe estar entre ${CALLE_MIN} y ${CALLE_MAX}.`);return}c.alto=v;closeModal();changed()};
  $('m-alto').focus();$('m-alto').select();
}
function delLane(id){
  const i=M.calles.findIndex(c=>c.id===id);if(i<0)return;
  const c=M.calles[i];computeGeom();
  if(M.calles.length===1){M.figuras.forEach(n=>{n.x=G[n.id].x;n.y=G[n.id].y;n.calle=null})}
  else{const t=M.calles[i>0?i-1:i+1];M.figuras.forEach(n=>{if(n.calle===id){n.calle=t.id;if(isV())n.x=Math.max(20,Math.min(t.alto-20,n.x));else n.y=Math.max(20,Math.min(t.alto-20,n.y))}})}
  M.calles.splice(i,1);selL=null;changed();toast('Calle eliminada. Las figuras pasaron a la calle vecina. Puedes deshacer con Ctrl+Z.');
}

/* editor de texto sobre el lienzo */
let edState=null;
function openEditor(kind,id){
  closeEditor(true);computeGeom();
  const ed=$('ed');let x,y,w,h,val,multi=false;
  if(kind==='node'){const g=G[id],n=M.figuras.find(n=>n.id===id);if(!g)return;w=Math.max(g.w,150);h=Math.max(g.h,60);x=g.x-w/2;y=g.y-h/2;val=n.texto;multi=true}
  else if(kind==='edge'){const e=M.conexiones.find(e=>e.id===id);if(!e)return;const p=labelPos(RT[e.id]||route(G[e.de],G[e.a]));w=130;h=34;x=p.x-w/2;y=p.y-h/2;val=e.texto||''}
  else if(kind==='col'){const it=colGeom().items.find(i=>i.c.id===id);if(!it)return;const cg=colGeom();if(isV()){w=HW;h=40;x=-HW;y=it.a0+(it.a1-it.a0)/2-20}else{w=it.a1-it.a0;h=40;x=it.a0;y=cg.t0-COLH}val=it.c.nombre}
  else{const c=M.calles.find(c=>c.id===id);if(!c)return;if(isV()){w=c.alto;h=40;x=LT[id];y=(HH-40)/2}else{w=HW;h=40;x=0;y=LT[id]+c.alto/2-20}val=c.nombre}
  ed.style.left=(view.tx+x*view.k)+'px';ed.style.top=(view.ty+y*view.k)+'px';ed.style.width=(w*view.k)+'px';ed.style.height=(h*view.k)+'px';
  ed.innerHTML=multi?'<textarea id="ed-in" aria-label="Texto de la figura"></textarea>':'<input id="ed-in" type="text" aria-label="Texto">';
  const inp=$('ed-in');inp.value=val;inp.style.fontSize=(14*Math.max(view.k,.7))+'px';
  if(kind==='node'){const n=M.figuras.find(n=>n.id===id),F=nfont(n);inp.style.fontSize=(F.fs*Math.max(view.k,.7))+'px';inp.style.fontFamily=F.fam;inp.style.lineHeight='1.3';inp.style.textAlign=n.al==='l'?'left':n.al==='r'?'right':'center';if(n.b)inp.style.fontWeight='700';if(n.i)inp.style.fontStyle='italic'}
  ed.hidden=false;
  edState={kind,id,multi};
  inp.focus();inp.select();
  inp.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){ev.preventDefault();closeEditor(false)}
    else if(ev.key==='Enter'&&(!multi||!ev.shiftKey)){ev.preventDefault();closeEditor(true)}
    ev.stopPropagation();
  });
  inp.addEventListener('blur',()=>closeEditor(true));
}
function closeEditor(commit){
  if(!edState)return;const st=edState;edState=null;
  const inp=$('ed-in');const v=inp?inp.value:'';$('ed').hidden=true;$('ed').innerHTML='';
  if(!commit)return;
  let ch=false;
  if(st.kind==='node'){const n=M.figuras.find(n=>n.id===st.id);if(n&&n.texto!==v.slice(0,400)){n.texto=v.slice(0,400);ch=true}}
  else if(st.kind==='edge'){const e=M.conexiones.find(e=>e.id===st.id);if(e&&(e.texto||'')!==v.trim().slice(0,60)){e.texto=v.trim().slice(0,60);ch=true}}
  else if(st.kind==='col'){const c=(M.cols||[]).find(c=>c.id===st.id);if(c&&v.trim()&&c.nombre!==v.trim().slice(0,60)){c.nombre=v.trim().slice(0,60);ch=true}}
  else{const c=M.calles.find(c=>c.id===st.id);if(c&&v.trim()&&c.nombre!==v.trim().slice(0,60)){c.nombre=v.trim().slice(0,60);ch=true}}
  if(ch)changed();else refresh();
  $('cv').focus({preventScroll:true});
}

/* ---------- interacción con el lienzo ---------- */
const sv=$('sv');let drag=null,last={key:null,t:0,x:0,y:0},spaceDown=false;
function nodeAt(p,skip){for(let i=M.figuras.length-1;i>=0;i--){const n=M.figuras[i];if(n.id===skip)continue;const g=G[n.id];if(Math.abs(p.x-g.x)<=g.w/2&&Math.abs(p.y-g.y)<=g.h/2)return n.id}return null}
/* ---------- táctil: solo dedos (el mouse no cambia). Un dedo en el fondo mueve el lienzo; dos dedos mueven y hacen zoom ---------- */
const tPtr=new Map();let tG=null,tLane={id:null,t:0};
function tCtr(){const a=[...tPtr.values()];return {x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1}}
sv.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch')return;
  tPtr.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(tPtr.size===2){
    if(drag){if((drag.mode==='move'||drag.mode==='dpen')&&drag.moved)changed();drag=null;ovState=null;drawOverlay()}
    tG={mode:'pinch',c:tCtr()};e.stopImmediatePropagation();e.preventDefault();try{sv.setPointerCapture(e.pointerId)}catch(_){}return;
  }
  if(tPtr.size>2){e.stopImmediatePropagation();return}
  if(tool)return;
  if(!e.target.closest('[data-h],[data-n],[data-e],[data-lr],[data-eh],[data-ep],[data-cr],[data-d],[data-dh]')){
    if(edState)closeEditor(true);
    const lt=e.target.closest('[data-l],[data-cl]');
    tG={mode:'pan',x:e.clientX,y:e.clientY,tx:view.tx,ty:view.ty,moved:false,lane:lt?lt.dataset.l:null,col:lt?lt.dataset.cl:null};
    e.stopImmediatePropagation();e.preventDefault();try{sv.setPointerCapture(e.pointerId)}catch(_){}
  }
},true);
sv.addEventListener('pointermove',e=>{
  if(e.pointerType!=='touch'||!tPtr.has(e.pointerId))return;
  tPtr.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(!tG)return;e.stopImmediatePropagation();
  if(tG.mode==='pinch'&&tPtr.size===2){
    const c=tCtr(),r=$('cv').getBoundingClientRect();
    view.tx+=c.x-tG.c.x;view.ty+=c.y-tG.c.y;applyView();
    zoomAt(c.d/tG.c.d,c.x-r.left,c.y-r.top);tG.c=c;
  }else if(tG.mode==='pan'){
    if(Math.hypot(e.clientX-tG.x,e.clientY-tG.y)>5)tG.moved=true;
    if(tG.moved){view.tx=tG.tx+e.clientX-tG.x;view.ty=tG.ty+e.clientY-tG.y;applyView()}
  }
},true);
function tEnd(e){
  if(e.pointerType!=='touch'||!tPtr.has(e.pointerId))return;
  tPtr.delete(e.pointerId);
  if(!tG)return;e.stopImmediatePropagation();
  if(tG.mode==='pan'&&!tG.moved){
    if(tG.lane){const now=Date.now(),dbl=tLane.id===tG.lane&&now-tLane.t<380;tLane={id:dbl?null:tG.lane,t:now};clearSel();selL=tG.lane;refresh();if(dbl)openEditor('lane',tG.lane)}
    else if(tG.col){clearSel();selC=tG.col;refresh()}
    else if(selN.size||selE||selL||selC){clearSel();refresh()}
  }
  if(tG.mode==='pinch'&&tPtr.size>0)return;
  tG=null;
}
sv.addEventListener('pointerup',tEnd,true);sv.addEventListener('pointercancel',tEnd,true);
sv.addEventListener('pointerdown',e=>{
  if(edState)closeEditor(true);
  $('cv').focus({preventScroll:true});
  if(e.button===1||(e.button===0&&spaceDown)){drag={mode:'pan',x:e.clientX,y:e.clientY,tx:view.tx,ty:view.ty};sv.setPointerCapture(e.pointerId);e.preventDefault();return}
  if(e.button!==0)return;
  computeGeom();
  const p=toWorld(e);
  if(tool){
    if(tool==='erase'){drag={mode:'derase',moved:false};sv.setPointerCapture(e.pointerId);e.preventDefault();if(eraseAt(e))drag.moved=true;return}
    const u=new Set(M.dib.map(x=>x.id)),id=rid('d',u);let d;
    if(tool==='lapiz'||tool==='resaltador'){const c=tool==='lapiz'?penCfg:hlCfg;d={id,tipo:tool,c:c.c,g:c.g,pts:[p.x,p.y]};M.dib.push(d);drag={mode:'dpen',d,moved:false}}
    else{d={id,tipo:tool,x:p.x,y:p.y,w:0,h:0,c:shapeCfg.c,g:shapeCfg.g};if(shapeCfg.p)d.p=true;if((tool==='rect'||tool==='ell')&&shapeCfg.r){d.r=shapeCfg.r;d.ro=shapeCfg.ro||.3}M.dib.push(d);drag={mode:'dnew',d,p0:p,moved:false}}
    sv.setPointerCapture(e.pointerId);e.preventDefault();render();return;
  }
  const t=e.target.closest('[data-h],[data-n],[data-e],[data-l],[data-cl],[data-cr],[data-lr],[data-eh],[data-ep],[data-d],[data-dh]');
  const now=Date.now();
  const key=t?(t.dataset.eh?'x'+t.dataset.eh:t.dataset.n?'n'+t.dataset.n:t.dataset.e?'e'+t.dataset.e:t.dataset.l?'l'+t.dataset.l:null):null;
  const isDbl=key&&last.key===key&&now-last.t<380&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<6;
  last={key:isDbl?null:key,t:now,x:e.clientX,y:e.clientY};
  if(t&&t.dataset.dh){
    const [id,k]=t.dataset.dh.split(':'),d=M.dib.find(x=>x.id===id);if(!d)return;
    drag={mode:'dres',d,k,p0:p,o:dibBox0(d),b:dBox(d),moved:false};sv.setPointerCapture(e.pointerId);e.preventDefault();return;
  }
  if(t&&t.dataset.d){
    const d=M.dib.find(x=>x.id===t.dataset.d);if(!d)return;
    if(selD!==d.id){clearSel();selD=d.id;refresh()}
    drag={mode:'dmove',d,p0:p,o:dibBox0(d),moved:false,cx:e.clientX,cy:e.clientY};sv.setPointerCapture(e.pointerId);e.preventDefault();return;
  }
  if(t&&t.dataset.ep){
    const [eid,w]=t.dataset.ep.split(':'),ed=M.conexiones.find(x=>x.id===eid);if(!ed)return;
    const pts=RT[eid],fx=w==='s'?pts[pts.length-1]:pts[0];
    drag={mode:'ep',id:eid,end:w,fx:fx.x,fy:fx.y,moved:false,p0:p};sv.setPointerCapture(e.pointerId);e.preventDefault();return;
  }
  if(t&&t.dataset.eh){
    const ed=M.conexiones.find(x=>x.id===t.dataset.eh);if(!ed)return;
    if(isDbl){ed.off=0;changed();e.preventDefault();return}
    drag={mode:'eh',id:ed.id,ax:t.dataset.ax,conv:t.dataset.conv||null,off0:ed.off||0,p0:p,moved:false};sv.setPointerCapture(e.pointerId);e.preventDefault();return;
  }
  if(t&&t.dataset.h){
    const [id,side]=t.dataset.h.split(':');const g=G[id];
    const sp={r:[g.x+g.w/2,g.y],l:[g.x-g.w/2,g.y],t:[g.x,g.y-g.h/2],b:[g.x,g.y+g.h/2]}[side];
    drag={mode:'link',from:id,sx:sp[0],sy:sp[1]};ovState={link:{x0:sp[0],y0:sp[1],x1:p.x,y1:p.y}};sv.setPointerCapture(e.pointerId);e.preventDefault();return;
  }
  if(t&&t.dataset.n){
    const id=t.dataset.n;
    if(isDbl){clearSel();selN.add(id);refresh();openEditor('node',id);e.preventDefault();return}
    if(e.shiftKey){selN.has(id)?selN.delete(id):selN.add(id);selE=null;selL=null;selC=null;selD=null;refresh();if(!selN.has(id))return}
    else if(!selN.has(id)){clearSel();selN.add(id);refresh()}
    const orig=new Map();selN.forEach(i=>{const n=M.figuras.find(n=>n.id===i);orig.set(i,{ax:G[i].x,ay:G[i].y,x:n.x,y:n.y})});
    drag={mode:'move',p0:p,cx:e.clientX,cy:e.clientY,orig,anchor:id,moved:false,wasSel:true};sv.setPointerCapture(e.pointerId);return;
  }
  if(t&&t.dataset.e){
    const id=t.dataset.e;if(isDbl){selE=id;selN=new Set();selL=null;refresh();openEditor('edge',id);return}
    clearSel();selE=id;refresh();return;
  }
  if(t&&t.dataset.cr){
    const c=M.cols.find(c=>c.id===t.dataset.cr);if(!c)return;clearSel();selC=c.id;refresh();
    drag={mode:'cr',id:c.id,y0:isV()?p.y:p.x,w0:c.ancho,moved:false};sv.setPointerCapture(e.pointerId);return;
  }
  if(t&&t.dataset.cl){
    const id=t.dataset.cl;if(isDbl){clearSel();selC=id;refresh();openEditor('col',id);return}
    clearSel();selC=id;refresh();return;
  }
  if(t&&t.dataset.l){
    const id=t.dataset.l;if(isDbl){clearSel();selL=id;refresh();openEditor('lane',id);return}
    clearSel();selL=id;refresh();return;
  }
  if(t&&t.dataset.lr){
    const c=M.calles.find(c=>c.id===t.dataset.lr);clearSel();selL=c.id;refresh();
    drag={mode:'lr',id:c.id,y0:isV()?p.x:p.y,h0:c.alto,moved:false};sv.setPointerCapture(e.pointerId);return;
  }
  // fondo: selección por recuadro
  if(!e.shiftKey&&(selN.size||selE||selL||selC)){clearSel();refresh()}
  drag={mode:'band',p0:p,add:e.shiftKey,moved:false};ovState={band:{x0:p.x,y0:p.y,x1:p.x,y1:p.y}};sv.setPointerCapture(e.pointerId);
});
sv.addEventListener('pointermove',e=>{
  if(!drag)return;
  if(drag.mode==='pan'){view.tx=drag.tx+e.clientX-drag.x;view.ty=drag.ty+e.clientY-drag.y;applyView();return}
  const p=toWorld(e);
  if(drag.mode==='move'){
    if(!drag.moved&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<4)return;drag.moved=true;
    let dx=p.x-drag.p0.x,dy=p.y-drag.p0.y;const a=drag.orig.get(drag.anchor);
    dx=snapG(a.ax+dx)-a.ax;dy=snapG(a.ay+dy)-a.ay;
    const guias=[];let bx=null,by=null;const ga=G[drag.anchor];
    for(const n2 of M.figuras){if(drag.orig.has(n2.id))continue;const g2=G[n2.id];if(!g2)continue;
      const cx=a.ax+dx,cy=a.ay+dy;
      for(const [mine,theirs] of [[cx,g2.x],[cx-ga.w/2,g2.x-g2.w/2],[cx+ga.w/2,g2.x+g2.w/2]])if(Math.abs(mine-theirs)<=6&&(!bx||Math.abs(mine-theirs)<Math.abs(bx.d))){bx={d:theirs-mine,v:theirs,g2}}
      for(const [mine,theirs] of [[cy,g2.y],[cy-ga.h/2,g2.y-g2.h/2],[cy+ga.h/2,g2.y+g2.h/2]])if(Math.abs(mine-theirs)<=6&&(!by||Math.abs(mine-theirs)<Math.abs(by.d))){by={d:theirs-mine,v:theirs,g2}}
    }
    if(bx){dx+=bx.d;}if(by){dy+=by.d;}
    if(bx)guias.push({x:bx.v,y0:Math.min(bx.g2.y-bx.g2.h/2,a.ay+dy-ga.h/2)-20,y1:Math.max(bx.g2.y+bx.g2.h/2,a.ay+dy+ga.h/2)+20});
    if(by)guias.push({y:by.v,x0:Math.min(by.g2.x-by.g2.w/2,a.ax+dx-ga.w/2)-20,x1:Math.max(by.g2.x+by.g2.w/2,a.ax+dx+ga.w/2)+20});
    ovState={guias};
    drag.orig.forEach((o,id)=>{
      const n=M.figuras.find(n=>n.id===id),g=G[id];let ax=o.ax+dx,ay=o.ay+dy;
      placeAbs(n,ax,ay,false);
    });
    render();drawOverlay();return;
  }
  if(drag.mode==='eh'){const ed=M.conexiones.find(x=>x.id===drag.id);if(!ed)return;
    if(Math.hypot(p.x-drag.p0.x,p.y-drag.p0.y)<4&&!drag.moved)return;
    let no;
    if(drag.conv){ // desde una «L»: la mitad entre las dos figuras es el 0 de la nueva «Z»
      const a=G[ed.de],b=G[ed.a];if(!a||!b)return;const dx=b.x-a.x,dy=b.y-a.y;
      const s=drag.conv==='hvh'?sidePt(a,dx>=0?'r':'l'):sidePt(a,dy>=0?'b':'t'),t=drag.conv==='hvh'?sidePt(b,dx>=0?'l':'r'):sidePt(b,dy>=0?'t':'b');
      no=Math.round(((drag.ax==='x'?p.x-(s.x+t.x)/2:p.y-(s.y+t.y)/2))/5)*5;
      if(ed.forma!==drag.conv){ed.forma=drag.conv;drag.moved=true}
    }else no=Math.round((drag.off0+(drag.ax==='x'?p.x-drag.p0.x:p.y-drag.p0.y))/5)*5;
    no=Math.max(-3000,Math.min(3000,no));
    if(no!==(ed.off||0)||drag.moved){ed.off=no;drag.moved=true;render()}return}
  if(drag.mode==='band'){drag.moved=true;ovState.band.x1=p.x;ovState.band.y1=p.y;drawOverlay();return}
  if(drag.mode==='link'){const tgt=nodeAt(p,drag.from);ovState.link.x1=p.x;ovState.link.y1=p.y;ovState.link.target=tgt;drawOverlay();return}
  if(drag.mode==='dnew'){const d=drag.d;d.w=p.x-d.x;d.h=p.y-d.y;if(Math.hypot(d.w,d.h)>5)drag.moved=true;render();return}
  if(drag.mode==='dpen'){const d=drag.d,n=d.pts.length,lx=d.pts[n-2],ly=d.pts[n-1];if(Math.hypot(p.x-lx,p.y-ly)<2)return;d.pts.push(p.x,p.y);drag.moved=true;
    const el=sv.querySelector(`[data-pen="${d.id}"]`);if(el){const q=penPath(d.pts);el.setAttribute('d',q)}else render();return}
  if(drag.mode==='derase'){if(eraseAt(e))drag.moved=true;return}
  if(drag.mode==='dmove'){const d=drag.d;if(!drag.moved&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<4)return;drag.moved=true;
    const dx=p.x-drag.p0.x,dy=p.y-drag.p0.y;if(d.pts)d.pts=drag.o.pts.map((v,i)=>v+(i%2?dy:dx));else{d.x=drag.o.x+dx;d.y=drag.o.y+dy}render();return}
  if(drag.mode==='dres'){const d=drag.d,k=drag.k,o=drag.o,b=drag.b;drag.moved=true;
    if(k==='p1'){d.x=p.x;d.y=p.y;d.w=o.x+o.w-p.x;d.h=o.y+o.h-p.y}
    else if(k==='p2'){d.w=p.x-d.x;d.h=p.y-d.y}
    else{let x0=b.x0,y0=b.y0,x1=b.x1,y1=b.y1;if(k.includes('w'))x0=Math.min(p.x,x1-6);if(k.includes('e'))x1=Math.max(p.x,x0+6);if(k.includes('n'))y0=Math.min(p.y,y1-6);if(k.includes('s'))y1=Math.max(p.y,y0+6);
      if(d.pts){const sx=(x1-x0)/Math.max(1,b.x1-b.x0),sy=(y1-y0)/Math.max(1,b.y1-b.y0);d.pts=o.pts.map((v,i)=>i%2?y0+(v-b.y0)*sy:x0+(v-b.x0)*sx)}else{d.x=x0;d.y=y0;d.w=x1-x0;d.h=y1-y0}}
    render();return}
  if(drag.mode==='ep'){const ed=M.conexiones.find(x=>x.id===drag.id);if(!ed)return;
    if(!drag.moved&&Math.hypot(p.x-drag.p0.x,p.y-drag.p0.y)<4)return;drag.moved=true;
    const other=drag.end==='s'?ed.a:ed.de;let tgt=null;const id=nodeAt(p,other);
    if(id){const g=G[id];let bs=null,bd=1e9;for(const k of ['l','r','t','b']){const pt=sidePt(g,k),d=Math.hypot(pt.x-p.x,pt.y-p.y);if(d<bd){bd=d;bs=k}}tgt={id,side:bs}}
    ovState={ep:{fx:drag.fx,fy:drag.fy,x:p.x,y:p.y,tgt}};drag.tgt=tgt;drawOverlay();return}
  if(drag.mode==='cr'){const c=M.cols.find(c=>c.id===drag.id);if(!c)return;const nw=Math.max(CALLE_MIN,Math.min(CALLE_MAX,snapG(drag.w0+(isV()?p.y:p.x)-drag.y0)));if(nw!==c.ancho){c.ancho=nw;drag.moved=true;render()}return}
  if(drag.mode==='lr'){const c=M.calles.find(c=>c.id===drag.id);const nh=Math.max(CALLE_MIN,Math.min(CALLE_MAX,snapG(drag.h0+(isV()?p.x:p.y)-drag.y0)));if(nh!==c.alto){c.alto=nh;drag.moved=true;render()}return}
});
function endDrag(e){
  if(!drag)return;const d=drag;drag=null;const ov=ovState;ovState=null;
  try{sv.releasePointerCapture(e.pointerId)}catch(_){}
  if(d.mode==='move'){if(d.moved)changed();else{if(!e.shiftKey&&selN.size>1){clearSel();selN.add(d.anchor)}refresh()}return}
  if(d.mode==='dnew'){const x=d.d;
    if(!d.moved){if(x.tipo==='rect'||x.tipo==='ell'){x.w=140;x.h=90}else{x.w=140;x.h=0}}
    clearSel();selD=x.id;tool=null;$('cv').dataset.tool='';changed();return}
  if(d.mode==='dpen'){changed();return}
  if(d.mode==='derase'){if(d.moved)changed();return}
  if(d.mode==='dmove'||d.mode==='dres'){if(d.moved)changed();else refresh();return}
  if(d.mode==='ep'){const ed=M.conexiones.find(x=>x.id===d.id);
    if(d.moved&&d.tgt&&ed){const t=d.tgt;
      if(d.end==='s'){ed.de=t.id;ed.sd=t.side}else{ed.a=t.id;ed.ed=t.side}
      if(ed.de===ed.a){toast('Una línea no puede unir una figura consigo misma.');refresh();return}
      ed.off=0;changed()}
    else{drawOverlay();if(d.moved)toast('Suelta el extremo sobre una figura.')}
    return}
  if(d.mode==='lr'||d.mode==='cr'){if(d.moved)changed();else drawOverlay();return}
  if(d.mode==='eh'){if(d.moved)changed();else drawOverlay();return}
  if(d.mode==='band'){
    const b=ov&&ov.band;
    if(b&&(Math.abs(b.x1-b.x0)>4||Math.abs(b.y1-b.y0)>4)){
      const x0=Math.min(b.x0,b.x1),x1=Math.max(b.x0,b.x1),y0=Math.min(b.y0,b.y1),y1=Math.max(b.y0,b.y1);
      if(!d.add)selN=new Set();selE=null;selL=null;selC=null;selD=null;
      M.figuras.forEach(n=>{const g=G[n.id];if(g.x+g.w/2>=x0&&g.x-g.w/2<=x1&&g.y+g.h/2>=y0&&g.y-g.h/2<=y1)selN.add(n.id)});
    }
    refresh();return;
  }
  if(d.mode==='link'){
    const l=ov&&ov.link;if(!l){drawOverlay();return}
    if(l.target){const ed=addEdge(d.from,l.target);if(ed){clearSel();selE=ed.id;changed()}else drawOverlay();return}
    if(Math.hypot(l.x1-d.sx,l.y1-d.sy)>50){
      const n=newNode('proceso',l.x1,l.y1,'');
      const ed=addEdge(d.from,n.id);clearSel();selN.add(n.id);changed();openEditor('node',n.id);
    }else drawOverlay();
    return;
  }
  drawOverlay();
}
sv.addEventListener('pointerup',endDrag);
sv.addEventListener('pointercancel',endDrag);
$('cv').addEventListener('wheel',e=>{
  e.preventDefault();const r=$('cv').getBoundingClientRect();
  if(e.ctrlKey||e.metaKey)zoomAt(Math.exp(-e.deltaY*(e.ctrlKey&&Math.abs(e.deltaY)<20?0.012:0.0025)),e.clientX-r.left,e.clientY-r.top);
  else{closeEditor(true);view.tx-=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;view.ty-=e.shiftKey&&!e.deltaX?0:e.deltaY;applyView()}
},{passive:false});
// arrastrar figuras desde la paleta
$('cv').addEventListener('dragover',e=>{e.preventDefault()});
$('cv').addEventListener('drop',e=>{
  e.preventDefault();const t=e.dataTransfer&&e.dataTransfer.getData('text/plain');
  if(t&&t.startsWith('fig:')){const p=toWorld(e);computeGeom();const n=newNode(t.slice(4),p.x,p.y);clearSel();selN.add(n.id);changed();openEditor('node',n.id);return}
  const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)readFile(f);
});
document.addEventListener('keydown',e=>{
  const tg=e.target;if(tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))return;
  if(!$('modal').hidden){if(e.key==='Escape')closeModal();return}
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(e.code==='Space'){spaceDown=true;sv.style.cursor='grab';e.preventDefault();return}
  if(mod&&k==='z'){e.preventDefault();e.shiftKey?redo():undo()}
  else if(mod&&k==='y'){e.preventDefault();redo()}
  else if(mod&&k==='a'){e.preventDefault();clearSel();M.figuras.forEach(n=>selN.add(n.id));refresh()}
  else if(mod&&k==='c'){copySel();copiarImagen(true)}
  else if(mod&&k==='x'){copySel();delSel()}
  else if(mod&&k==='d'){e.preventDefault();copySel();pasteClip()}
  else if(mod&&k==='s'){e.preventDefault();saveJSON()}
  else if(k==='escape'&&(tool||selD)){e.preventDefault();if(tool)setTool(null);else{clearSel();refresh()}}
  else if(k==='delete'||k==='backspace'){e.preventDefault();delSel();if(selL)delLane(selL);if(selC)delCol(selC)}
  else if(k==='escape'){clearSel();refresh()}
  else if(k==='enter'&&selN.size===1){openEditor('node',[...selN][0]);e.preventDefault()}
  else if(k==='f2'&&selL)openEditor('lane',selL);else if(k==='f2'&&selC)openEditor('col',selC);
  else if(k.startsWith('arrow')&&selN.size){
    e.preventDefault();const s=e.shiftKey?1:GRID,dx=k==='arrowleft'?-s:k==='arrowright'?s:0,dy=k==='arrowup'?-s:k==='arrowdown'?s:0;
    computeGeom();M.figuras.forEach(n=>{if(selN.has(n.id)){n.x+=dx;n.y+=dy}});changed();
  }
  else if(!mod&&(k==='+'||k==='='))zoomAt(1.2);else if(!mod&&k==='-')zoomAt(1/1.2);
});
document.addEventListener('keyup',e=>{if(e.code==='Space'){spaceDown=false;sv.style.cursor=''}});
document.addEventListener('paste',e=>{
  const tg=e.target;if(tg&&/^(INPUT|TEXTAREA)$/.test(tg.tagName))return;
  const txt=e.clipboardData&&e.clipboardData.getData('text/plain');
  if(txt&&(/"formato"\s*:\s*"flujograma/.test(txt)||/<mxfile|<mxGraphModel/.test(txt)||(window.CLImportar&&CLImportar.detectar(txt)==='mermaid'))){e.preventDefault();importText(txt);return}
  if(clip){e.preventDefault();pasteClip()}
});

/* ---------- mensajes y diálogos ---------- */
let toastT=0;
function toast(t){if(window.LL){LL.aviso(t,/^No se pudo|^No pude/.test(t)?'error':'ok');return}const el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true},4200)}
function openModal(title,bodyHtml,footHtml){
  const m=$('modal');m.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h3>${esc(title)}</h3><button id="m-x" aria-label="Cerrar">✕</button></header><div class="body">${bodyHtml}</div>${footHtml?`<footer>${footHtml}</footer>`:''}</div>`;
  m.hidden=false;$('m-x').onclick=closeModal;m.onmousedown=ev=>{if(ev.target===m)closeModal()};
}
function closeModal(){$('modal').hidden=true;$('modal').innerHTML=''}

/* abrir / pegar */
async function importText(txt){
  const warn=[];let m;
  try{
    if(String(txt||'').length>MAX_BYTES)throw new Error('El texto es demasiado grande (máximo 5 MB).');
    const k=window.CLImportar?CLImportar.detectar(txt):'json';
    if(k==='respaldo'){let o;try{o=JSON.parse(String(txt).trim())}catch(e){throw new Error('El respaldo no se pudo leer (¿está incompleto?).')}return await restaurarRespaldo(o)}
    if(k==='mermaid')txt=JSON.stringify(CLImportar.mermaid(txt));
    else if(k==='drawio')txt=JSON.stringify(await CLImportar.drawio(txt));
    m=parseText(txt,warn)
  }catch(e){openModal('No se pudo abrir',`<p>${esc(e.message)}</p><p>Revisa el archivo o pídele a Claude que lo corrija. El formato propio está en el botón «Formato Claude»; también se leen .drawio (diagrams.net) y Mermaid (.mmd).</p>`,'<button id="m-ok">Cerrar</button>');$('m-ok').onclick=closeModal;return false}
  if(flowId&&userTouched)doSave();
  loadModel(m,null);userTouched=true;scheduleSave();closeModal();
  toast(warn.length?`Abierto con ${warn.length} aviso(s): ${warn[0]}`:'Flujograma abierto. Ya puedes editarlo.');
  return true;
}
const MAX_BYTES=5e6;
function readFile(f){if(f&&f.size>MAX_BYTES){toast('No pude leer el archivo: pesa más de 5 MB.');return}const r=new FileReader();r.onload=()=>importText(r.result);r.onerror=()=>toast('No pude leer el archivo.');r.readAsText(f)}
$('file').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)readFile(f)});
$('b-imp').onclick=()=>{
  openModal('Abrir o pegar un flujograma',`<p>Elige un archivo (<b>.json</b> de este editor, <b>.drawio</b> de diagrams.net o <b>.mmd</b> de Mermaid), o pega aquí el texto que te entregó Claude.</p><button id="m-file">Elegir archivo…</button><textarea id="m-txt" class="big" placeholder='{ "formato": "flujograma-v1", ... }  ·  flowchart TD  ·  <mxfile ...>' aria-label="Texto del flujograma"></textarea><p style="color:var(--muted);font-size:12px">Se abre como un flujograma nuevo; el que tenías queda guardado en «Mis flujogramas».</p>`,'<button id="m-c">Cancelar</button><button id="m-ok" class="primary">Abrir</button>');
  $('m-file').onclick=()=>$('file').click();$('m-c').onclick=closeModal;$('m-ok').onclick=()=>importText($('m-txt').value);$('m-txt').focus();
};

/* exportar */
function safeName(){return (M.titulo||'flujograma').replace(/[\\/:*?"<>|]+/g,'').trim().slice(0,80)||'flujograma'}
/* En este archivo (fuera de Claude) se descarga con el navegador; dentro de Claude usa su módulo de descargas. */
async function saveFile(name,data,okMsg){
  let dl=null;try{if(window.claude&&window.claude.use)dl=await window.claude.use('downloads')}catch(e){}
  if(dl){
    try{await dl.save({filename:name,data});toast(okMsg);return true}catch(e){if(e&&e.code!=='declined')toast('No se pudo guardar el archivo ('+(e.code||'error')+').');return false}
  }
  try{
    const blob=data instanceof Blob?data:new Blob([data],{type:/\.json$/.test(name)?'application/json':/\.svg$/.test(name)?'image/svg+xml':'text/plain'});
    if(!window.CLGuardar){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast(okMsg);return true}
    const r=await CLGuardar.guardar(blob,name,{titulo:name});toast(r==='cancelado'?CLGuardar.mensaje(r):/\.json$/.test(name)?CLGuardar.mensaje(r):okMsg);return r!=='cancelado';
  }catch(e){toast('No se pudo descargar el archivo.');return false}
}
function saveJSON(){saveFile(safeName()+'.json',JSON.stringify(serialize(),null,2),'Archivo guardado. Ábrelo en el otro computador con «Abrir / pegar».')}
let EXP={enc:false,marca:'',pdf:'grande'};
try{Object.assign(EXP,JSON.parse(localStorage.getItem('flujograma_exp')||'{}'))}catch(e){}
function fechaHoy(){const [a,m,d]=hoyIso().split('-');return d+'-'+m+'-'+a}
function buildExport(){
  const sc=scene({screen:false,dark:false,tight:true}),b=bounds(),pad=24,hd=EXP.enc?46:0;
  const x=b.x0-pad,w=Math.max(Math.ceil(b.x1-b.x0+pad*2),EXP.enc?360:0),h0=Math.ceil(b.y1-b.y0+pad*2),h=h0+hd,y=b.y0-pad-hd;
  let extra='';
  if(EXP.enc)extra+=`<text x="${x+16}" y="${y+29}" style="font:700 18px ${FONT};fill:#14213D">${esc(M.titulo||'Flujograma')}</text><text x="${x+w-16}" y="${y+29}" text-anchor="end" style="font:14px ${FONT};fill:#5A6378">${fechaHoy()}</text><path d="M${x+16} ${y+hd-6} H${x+w-16}" style="stroke:#C9CED8;stroke-width:1.5"/>`;
  const mk=String(EXP.marca||'').trim();
  if(mk){const fs=Math.round(Math.max(36,Math.min(120,Math.min(w,h)/(Math.max(6,mk.length*0.55)))));extra+=`<text x="${x+w/2}" y="${y+hd+h0/2}" text-anchor="middle" dominant-baseline="central" transform="rotate(-28 ${x+w/2} ${y+hd+h0/2})" style="font:700 ${fs}px ${FONT};fill:#14213D;fill-opacity:.09">${esc(mk)}</text>`}
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFFFFF"/>${sc.svg}${extra}</svg>`;
  return {svg,w,h};
}
function guardarExp(){try{localStorage.setItem('flujograma_exp',JSON.stringify(EXP))}catch(e){}}
function pedirExport(fmt){
  if(!M.figuras.length&&!M.calles.length){toast('No hay nada que exportar todavía.');return}
  const NM={png:'PNG',pdf:'PDF',svg:'SVG'};
  openModal('Exportar '+NM[fmt],`<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="x-enc"${EXP.enc?' checked':''}> Encabezado con nombre y fecha de hoy</label>
  <label style="display:block;margin:10px 0 2px">Marca de agua (opcional)</label><input id="x-mk" type="text" maxlength="40" placeholder="Ej.: BORRADOR, CONFIDENCIAL" value="${esc(EXP.marca)}" style="width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid var(--line)">`+(fmt==='pdf'?`
  <p style="margin:12px 0 4px"><b>Tamaño del PDF</b></p>
  <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="radio" name="x-pdf" value="grande"${EXP.pdf!=='carta'?' checked':''}> Una hoja grande (tamaño del flujograma)</label>
  <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="radio" name="x-pdf" value="carta"${EXP.pdf==='carta'?' checked':''}> Dividido en hojas carta (tamaño real, para imprimir)</label>`:'')+`<p style="color:var(--muted);font-size:12px">Se recuerdan en este equipo.</p>`,'<button id="m-c">Cancelar</button><button id="m-ok" class="primary">Exportar</button>');
  $('m-c').onclick=closeModal;
  $('m-ok').onclick=()=>{EXP.enc=$('x-enc').checked;EXP.marca=$('x-mk').value.trim();if(fmt==='pdf')EXP.pdf=document.querySelector('input[name=x-pdf]:checked').value;guardarExp();closeModal();
    if(fmt==='png')exportPNG();else if(fmt==='pdf')exportPDF();else exportSVG()};
}
function exportSVG(){if(!M.figuras.length){toast('No hay nada que exportar todavía.');return}saveFile(safeName()+'.svg',buildExport().svg,'SVG guardado. En PowerPoint: Insertar → Imágenes; luego clic derecho → Convertir en forma.')}
async function exportPNG(){
  if(!M.figuras.length&&!M.calles.length){toast('No hay nada que exportar todavía.');return}
  const {svg,w,h}=buildExport();
  try{
    const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
    const s=Math.min(2,8000/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
    const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));
    await saveFile(safeName()+'.png',blob,'Imagen guardada. Pégala en Word o PowerPoint con Insertar → Imágenes.');
  }catch(e){toast('No se pudo crear la imagen.')}
}
async function exportPDF(){
  if(!M.figuras.length&&!M.calles.length){toast('No hay nada que exportar todavía.');return}
  if(!window.CLPDF){toast('No se pudo crear el PDF.');return}
  const {svg,w,h}=buildExport();
  try{
    const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
    const s=Math.min(2,8000/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
    const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
    if(EXP.pdf==='carta'){
      const land=w>h,PW=land?792:612,PH=land?612:792,mg=28,ft=16,uw=PW-mg*2,uh=PH-mg*2-ft,K=0.75;
      const tw=uw/K,th=uh/K,cols=Math.max(1,Math.ceil(w/tw-0.001)),rows=Math.max(1,Math.ceil(h/th-0.001)),pags=[];
      for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){
        const sx=q*tw,sy=r*th,sw=Math.min(tw,w-sx),sh=Math.min(th,h-sy);
        const t=document.createElement('canvas');t.width=Math.max(1,Math.round(sw*(c.width/w)));t.height=Math.max(1,Math.round(sh*(c.height/h)));
        const tc=t.getContext('2d');tc.fillStyle='#fff';tc.fillRect(0,0,t.width,t.height);tc.drawImage(c,sx*c.width/w,sy*c.height/h,sw*c.width/w,sh*c.height/h,0,0,t.width,t.height);
        const bl=await new Promise(r2=>t.toBlob(r2,'image/jpeg',0.9));
        pags.push({w:PW,h:PH,jpeg:new Uint8Array(await bl.arrayBuffer()),wPx:t.width,hPx:t.height,x:mg,y:PH-mg-sh*K,iw:sw*K,ih:sh*K,
          pie:(rows*cols>1?'Hoja '+(pags.length+1)+' de '+(rows*cols)+' (fila '+(r+1)+', columna '+(q+1)+')':'')});
      }
      const pdf=CLPDF.paginas(pags,M.titulo);
      await saveFile(safeName()+'.pdf',new Blob([pdf],{type:'application/pdf'}),pags.length>1?`PDF guardado en ${pags.length} hojas carta. Pégalas por los bordes siguiendo fila y columna.`:'PDF guardado en una hoja carta.');
      return;
    }
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.92));
    const jpeg=new Uint8Array(await blob.arrayBuffer());
    const pdf=CLPDF.crear(jpeg,c.width,c.height,w,h,M.titulo);
    await saveFile(safeName()+'.pdf',new Blob([pdf],{type:'application/pdf'}),'PDF guardado. Ábrelo o imprímelo; la página tiene el tamaño del flujograma.');
  }catch(e){toast('No se pudo crear el PDF.')}
}
const mexp=$('mexp');
function cerrarMenu(){mexp.hidden=true;$('b-exp').setAttribute('aria-expanded','false')}
$('b-exp').onclick=e=>{e.stopPropagation();if(!mexp.hidden){cerrarMenu();return}const r=$('b-exp').getBoundingClientRect();mexp.style.top=(r.bottom+4)+'px';mexp.style.left=Math.max(8,Math.min(r.left,innerWidth-212))+'px';mexp.hidden=false;$('b-exp').setAttribute('aria-expanded','true')};
mexp.addEventListener('click',e=>{const t=e.target.closest('[data-x]');if(!t)return;cerrarMenu();pedirExport(t.dataset.x)});
const mdib=$('mdib');
function cerrarMdib(){mdib.hidden=true;$('b-dib').setAttribute('aria-expanded','false')}
$('b-dib').onclick=e=>{e.stopPropagation();if(!mdib.hidden){cerrarMdib();return}cerrarMenu();const r=$('b-dib').getBoundingClientRect();mdib.style.top=(r.bottom+4)+'px';mdib.style.left=Math.max(8,Math.min(r.left,innerWidth-212))+'px';mdib.hidden=false;$('b-dib').setAttribute('aria-expanded','true')};
mdib.addEventListener('click',e=>{const t=e.target.closest('[data-t]');if(!t)return;cerrarMdib();setTool(t.dataset.t||null)});
document.addEventListener('click',e=>{if(!mexp.hidden&&!e.target.closest('#mexp'))cerrarMenu();if(!mdib.hidden&&!e.target.closest('#mdib'))cerrarMdib()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mexp.hidden)cerrarMenu()},true);
$('b-json').onclick=saveJSON;
function nombreFecha(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())}
function hoyIso(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function preguntar(titulo,texto,si){
  if(window.LL)return LL.confirmar({titulo,texto,si});
  return new Promise(res=>{openModal(titulo,`<p>${esc(texto)}</p>`,`<button id="m-c">Cancelar</button><button id="m-ok" class="primary">${esc(si||'Aceptar')}</button>`);
    $('m-c').onclick=()=>{closeModal();res(false)};$('m-ok').onclick=()=>{closeModal();res(true)}});
}
async function respaldarTodo(){
  try{
    await doSave();const rows=await store.list();
    if(!rows.length){toast('Aún no hay flujogramas para respaldar.');return}
    const obj={formato:'flujograma-respaldo-v1',fecha:new Date().toISOString(),flujos:rows.map(r=>({id:r.id,nombre:r.nombre||'',actualizado:r.actualizado||0,datos:JSON.parse(r.datos)}))};
    const ok=await saveFile('flujograma-respaldo-'+nombreFecha()+'.json',JSON.stringify(obj),'Respaldo guardado ✅');
    if(ok){try{localStorage.setItem('flujograma_bk',hoyIso())}catch(e){}}
  }catch(e){toast('No se pudo crear el respaldo.')}
}
async function restaurarRespaldo(o){
  const fl=Array.isArray(o&&o.flujos)?o.flujos.filter(f=>f&&f.datos):[];
  if(!fl.length){toast('El respaldo no tiene flujogramas.');return false}
  const si=await preguntar('Restaurar respaldo',`Se agregarán hasta ${fl.length} flujograma(s) a «Mis flujogramas». No se borra ni se pisa nada de lo que ya tienes.`,'Restaurar');
  if(!si)return false;
  try{
    const ya=await store.list(),ids=new Set(ya.map(r=>r.id));let n=0;
    for(const f of fl){
      const datos=JSON.stringify(typeof f.datos==='string'?JSON.parse(f.datos):f.datos);fromData(JSON.parse(datos));
      const igual=ya.find(r=>r.id===f.id&&r.datos===datos);if(igual)continue;
      let id=String(f.id||'');if(!id||ids.has(id))id=rid('f',ids);ids.add(id);
      await store.put({id,nombre:String(f.nombre||'Sin nombre')+(ya.some(r=>r.id===f.id)?' (restaurado)':''),datos,actualizado:Date.now()});n++;
    }
    toast(n?`Se restauraron ${n} flujograma(s). Míralos en «Mis flujogramas».`:'Todo lo del respaldo ya estaba aquí.');
    return true;
  }catch(e){toast('No se pudo restaurar: el archivo parece dañado.');return false}
}
function avisoRespaldo(){
  if(col||!window.LL)return;
  try{
    const hoy=hoyIso();if(localStorage.getItem('flujograma_avs')===hoy)return;
    if(!localStorage.getItem('flujograma_ini'))localStorage.setItem('flujograma_ini',hoy);
    const ref=localStorage.getItem('flujograma_bk')||localStorage.getItem('flujograma_ini');
    const dias=Math.round((Date.parse(hoy+'T12:00:00Z')-Date.parse(ref+'T12:00:00Z'))/864e5);
    if(dias>=7){localStorage.setItem('flujograma_avs',hoy);LL.aviso('Hace '+dias+' días que no respaldas tus flujogramas. Toca «i» → Guardar respaldo.',dias>=14?'error':'aviso',{ms:7000})}
  }catch(e){}
}

/* biblioteca */
async function openLib(){
  openModal('Mis flujogramas','<p>Cargando…</p>','<button id="m-c">Cerrar</button><button id="m-new" class="primary">Nuevo flujograma</button>');
  $('m-c').onclick=closeModal;$('m-new').onclick=()=>{closeModal();newFlow()};
  const body=document.querySelector('#modal .body');
  if(!store.ok()){body.innerHTML='<p>Este navegador no permite guardar varios flujogramas. Usa <b>Guardar archivo</b> y <b>Abrir / pegar</b>.</p>';return}
  try{
    await doSave();
    const rows=(await store.list()).sort((a,b)=>(b.actualizado||0)-(a.actualizado||0));
    if(!rows.length){body.innerHTML='<p>Aún no tienes flujogramas guardados.</p>';return}
    body.innerHTML='<p style="color:var(--muted);font-size:12px">'+(col?'Se guardan en tu cuenta de Claude y aparecen en cualquier computador donde abras este artefacto con tu cuenta.':'Se guardan solo en este equipo. Para tener una copia, usa «i» → Guardar respaldo.')+'</p>'+rows.map(r=>`<div class="row"><div class="grow" data-open="${esc(r.id)}"><b>${esc(r.nombre||'Sin nombre')}${r.id===flowId?' (abierto)':''}</b><span>${new Date(r.actualizado||0).toLocaleString('es-CL')}</span></div><button data-del="${esc(r.id)}" class="danger">Borrar</button></div>`).join('');
    body.onclick=async ev=>{
      const o=ev.target.closest('[data-open]'),d=ev.target.closest('[data-del]');
      if(o){const r=rows.find(r=>r.id===o.dataset.open);try{const m=fromData(JSON.parse(r.datos));loadModel(m,r.id);closeModal()}catch(e){toast('No pude abrir ese flujograma.')}}
      else if(d){
        if(d.dataset.sure!=='1'){d.dataset.sure='1';d.textContent='¿Seguro? Toca otra vez';return}
        const rec=rows.find(r=>r.id===d.dataset.del);
        try{
          await store.del(d.dataset.del);
          if(d.dataset.del===flowId){newFlow()}
          if(window.LL&&rec)LL.aviso('Flujograma borrado','ok',{deshacer:async()=>{try{await store.put(rec);toast('Flujograma recuperado.')}catch(e){toast('No se pudo recuperar.')}}});
          openLib();
        }catch(e){toast('No se pudo borrar.')}
      }
    };
  }catch(e){body.innerHTML='<p>No pude leer tus flujogramas guardados. Intenta de nuevo o usa Guardar archivo.</p>'}
}
$('b-lib').onclick=openLib;
function blank(){return {titulo:'Flujograma nuevo',cols:[],dib:[],calles:[{id:'c1',nombre:'Calle 1',alto:170}],figuras:[],conexiones:[]}}
function newFlow(){if(userTouched)doSave();loadModel(blank(),null);userTouched=true;scheduleSave();$('tip').hidden=false}
$('b-nuevo').onclick=newFlow;

/* formato para Claude */
const EJEMPLO={formato:'flujograma-v1',titulo:'Ejemplo: aprobar una solicitud',
  calles:[{id:'sol',nombre:'Solicitante'},{id:'jef',nombre:'Jefatura'},{id:'cdg',nombre:'Control de Gestión'}],
  figuras:[
    {id:'a',tipo:'inicio',texto:'Necesito algo',calle:'sol',paso:1},
    {id:'b',tipo:'proceso',texto:'Completar el formulario de solicitud',calle:'sol',paso:2},
    {id:'c',tipo:'decision',texto:'¿La jefatura aprueba?',calle:'jef',paso:3},
    {id:'d',tipo:'proceso',texto:'Registrar el requerimiento y asignar presupuesto',calle:'cdg',paso:4},
    {id:'e',tipo:'texto',texto:'Plazo máximo: 3 días hábiles',calle:'cdg',paso:5,color:'arena'},
    {id:'f',tipo:'proceso',texto:'Corregir y reenviar',calle:'sol',paso:4,color:'coral'},
    {id:'g',tipo:'fin',texto:'Solicitud lista',calle:'cdg',paso:6}],
  conexiones:[
    {de:'a',a:'b'},{de:'b',a:'c'},{de:'c',a:'d',texto:'Sí'},{de:'c',a:'f',texto:'No'},
    {de:'f',a:'b',linea:'punteada'},{de:'d',a:'g'},{de:'e',a:'d',linea:'punteada',flechas:'ninguna'}]};
const SPEC=`FORMATO «flujograma-v1» (JSON). Entrega SOLO el JSON, sin explicaciones.
{
  "formato": "flujograma-v1",
  "titulo": "Nombre del flujograma",
  "orientacion": "horizontal",
  "calles": [ { "id": "c1", "nombre": "Nombre de la calle", "alto": 170 } ],
  "figuras": [
    { "id": "n1", "tipo": "inicio", "texto": "…", "calle": "c1", "paso": 1, "color": "salvia" }
  ],
  "conexiones": [
    { "de": "n1", "a": "n2", "texto": "Sí", "linea": "continua", "flechas": "fin" }
  ]
}
REGLAS
- "orientacion": horizontal (calles como filas, el flujo va de izquierda a derecha) o vertical (calles como columnas, el flujo va de arriba hacia abajo). Por defecto horizontal.
- "calles": opcional (0, 1 o varias; de arriba hacia abajo si son horizontales, de izquierda a derecha si son verticales). "alto" es el grosor de la calle y es opcional; también opcionales "tam" (8 a 40, por defecto 13), "fuente" (serif | mono | man) y "giro" (90 para escribir el nombre girado) (170 horizontal, 230 vertical).
- "tipo": inicio | proceso | decision | texto | fin | documento | subproceso | datos (base de datos o sistema) | plazocal (plazo, espera o fecha límite, con calendario; también vale «plazo») | conector (círculo con una letra o número, une dos partes del flujograma: «A» sale en un lugar y «A» entra en otro).
- "calle": id (o nombre) de la calle donde va la figura. Obligatorio si hay calles.
- "paso": número (1, 2, 3…) en el sentido del flujo; el editor ubica la figura sola. Dos figuras no deben tener la misma calle y el mismo paso.
- Sin calles, usa "paso" (sentido del flujo) y "fila" (1, 2, 3…, en el otro sentido) para ubicar. Opcional: "x" e "y" exactos.
- "color" (opcional): durazno | mantequilla | coral | arena | salvia | cielo | malva | hueso | nada.
  Por defecto: inicio=salvia, proceso=durazno, decision=mantequilla, fin=coral, texto=nada.
- Formato de texto de una figura (opcional): "alineacion" (izquierda | derecha; por defecto centro), "tam" (8 a 60, por defecto 14), "fuente" (serif | mono | man), "negrita": true, "cursiva": true.
- "columnas" (opcional): etapas o fases que cruzan las calles, con su nombre: [ { "id": "k1", "nombre": "Etapa 1", "ancho": 230 } ]. Solo ordenan a la vista; las figuras no quedan atadas. También admiten "tam", "fuente" y "giro" como las calles.
- "dibujos" (opcional): formas y trazos encima de las figuras: { "tipo": "rect|ell|linea|flecha", "x":0, "y":0, "w":140, "h":90, "c":"#D64545", "g":3, "p":true, "r":"#FFE066", "ro":0.3 } o { "tipo": "lapiz|resaltador", "pts":[x1,y1,x2,y2,…], "c":"#D64545", "g":3 }. Normalmente los crea el usuario con el botón «Dibujo».
- "conexiones": "de" y "a" son ids de figuras. "texto" (opcional) es la etiqueta, p. ej. Sí / No.
  "linea": continua | punteada (por defecto continua).
  "flechas": fin | ambas | ninguna (por defecto fin).
  "forma" (opcional): hvh | vhv | lhv | lvh (recorrido de la línea); "desvio": número de píxeles que se corre el tramo del medio.
  "ladoDe" / "ladoA" (opcional): lado de la figura donde sale / llega la línea: l (izquierda) | r (derecha) | t (arriba) | b (abajo).
- Cada decisión debe tener al menos dos salidas con etiqueta.
- Textos cortos (máx. ~60 caracteres por figura).`;
$('b-fmt').onclick=()=>{
  openModal('Formato para pedirle flujogramas a Claude',
   `<p>Claude puede escribir un flujograma en este formato y tú lo abres en el editor para modificarlo con el mouse. Para pedirlo, copia el formato y pégalo en tu mensaje con tu descripción del proceso, o simplemente dile «hazme el flujograma en formato flujograma-v1».</p><b>Formato</b><pre id="m-spec"></pre><b>Ejemplo (es el que se carga al inicio)</b><pre id="m-ej"></pre>`,
   '<button id="m-c">Cerrar</button><button id="m-cs">Copiar formato</button><button id="m-ce">Abrir el ejemplo</button>');
  $('m-spec').textContent=SPEC;$('m-ej').textContent=JSON.stringify(EJEMPLO,null,1);
  $('m-c').onclick=closeModal;
  $('m-ce').onclick=()=>importText(JSON.stringify(EJEMPLO));
  $('m-cs').onclick=async()=>{try{await navigator.clipboard.writeText(SPEC);toast('Formato copiado.')}catch(e){const r=document.createRange();r.selectNodeContents($('m-spec'));const s=getSelection();s.removeAllRanges();s.addRange(r);toast('Selecciona y copia con Ctrl+C.')}};
};
/* color de la cinta */
$('b-cinta').onclick=()=>{
  openModal('Color de la cinta',`<p>Elige el color de la franja de herramientas${isDark()?' (en modo oscuro la cinta siempre es oscura)':''}.</p>`+Object.keys(CINTAS).map(k=>`<button class="cinta-op${cinta===k?' on':''}" data-ci="${k}"><i style="background:${CINTAS[k][1]}"></i>${CINTAS[k][0]}${k==='marino'?' (por defecto)':''}</button>`).join(''),'<button id="m-c">Cerrar</button>');
  $('m-c').onclick=closeModal;
  $('modal').querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>{cinta=b.dataset.ci;try{localStorage.setItem('flujograma_cinta',cinta)}catch(e){}aplicarCinta();$('modal').querySelectorAll('[data-ci]').forEach(x=>x.classList.toggle('on',x===b))});
};
/* ancho del lateral */
function aplicarPalW(w){w=Math.max(128,Math.min(200,Math.round(w)));document.documentElement.style.setProperty('--palw',w+'px');$('pal').classList.toggle('wide',w>=150);return w}
let palW=128;try{palW=+localStorage.getItem('flujograma_palw')||128}catch(e){}
aplicarPalW(palW);
(function(){const h=$('palr');let d=null;
  h.addEventListener('pointerdown',e=>{d={x:e.clientX,w:$('pal').getBoundingClientRect().width};h.classList.add('on');h.setPointerCapture(e.pointerId);e.preventDefault()});
  h.addEventListener('pointermove',e=>{if(!d)return;palW=aplicarPalW(d.w+e.clientX-d.x);applyView()});
  const fin=()=>{if(!d)return;d=null;h.classList.remove('on');try{localStorage.setItem('flujograma_palw',String(palW))}catch(e){}refresh()};
  h.addEventListener('pointerup',fin);h.addEventListener('pointercancel',fin);
  h.addEventListener('dblclick',()=>{palW=aplicarPalW(128);try{localStorage.setItem('flujograma_palw','128')}catch(e){}refresh()});
})();
/* plantillas listas */
function F(id,tipo,texto,calle,paso,extra){return Object.assign({id,tipo,texto,calle,paso},extra||{})}
const PLANTILLAS=[
 {nombre:'Aprobación de una solicitud',desc:'3 calles: quien pide, jefatura y finanzas. Con plazo de respuesta y corrección.',m:{formato:'flujograma-v1',titulo:'Aprobación de una solicitud',orientacion:'horizontal',
  calles:[{id:'c1',nombre:'Solicitante'},{id:'c2',nombre:'Jefatura'},{id:'c3',nombre:'Finanzas'}],
  figuras:[F('n1','inicio','Inicio','c1',1),F('n2','proceso','Completar la solicitud','c1',2),F('n3','plazocal','Respuesta en 3 días hábiles','c2',3),F('n4','proceso','Revisar la solicitud','c2',4),F('n5','decision','¿Aprueba?','c2',5),F('n6','proceso','Corregir la solicitud','c1',5),F('n7','proceso','Verificar presupuesto','c3',6),F('n8','proceso','Ejecutar y avisar','c1',7),F('n9','fin','Fin','c1',8)],
  conexiones:[{de:'n1',a:'n2'},{de:'n2',a:'n3'},{de:'n3',a:'n4'},{de:'n4',a:'n5'},{de:'n5',a:'n7',texto:'Sí'},{de:'n5',a:'n6',texto:'No'},{de:'n6',a:'n2',linea:'punteada'},{de:'n7',a:'n8'},{de:'n8',a:'n9'}]}},
 {nombre:'Proceso de compras',desc:'4 calles: solicitante, compras, proveedor y finanzas. Con plazo de entrega.',m:{formato:'flujograma-v1',titulo:'Proceso de compras',orientacion:'horizontal',
  calles:[{id:'c1',nombre:'Solicitante'},{id:'c2',nombre:'Compras'},{id:'c3',nombre:'Proveedor'},{id:'c4',nombre:'Finanzas'}],
  figuras:[F('n1','inicio','Necesidad de compra','c1',1),F('n2','documento','Pedido de compra','c1',2),F('n3','proceso','Pedir 3 cotizaciones','c2',3),F('n4','documento','Enviar cotización','c3',4),F('n5','proceso','Comparar y elegir','c2',5),F('n6','decision','¿Dentro del presupuesto?','c4',6),F('n7','proceso','Emitir orden de compra','c2',7),F('n12','proceso','Ajustar el pedido','c1',7),F('n8','plazocal','Entrega en 10 días','c3',8),F('n9','proceso','Recepción conforme','c1',9),F('n10','proceso','Pagar la factura','c4',10),F('n11','fin','Fin','c4',11)],
  conexiones:[{de:'n1',a:'n2'},{de:'n2',a:'n3'},{de:'n3',a:'n4'},{de:'n4',a:'n5'},{de:'n5',a:'n6'},{de:'n6',a:'n7',texto:'Sí'},{de:'n6',a:'n12',texto:'No'},{de:'n12',a:'n2',linea:'punteada'},{de:'n7',a:'n8'},{de:'n8',a:'n9'},{de:'n9',a:'n10'},{de:'n10',a:'n11'}]}}];
$('b-plant').onclick=()=>{
  openModal('Plantillas',`<p>Elige una para abrirla y cambiarla a tu gusto. El flujograma actual queda guardado en «Mis flujogramas».</p>`+PLANTILLAS.map((p,i)=>`<button class="primary" data-pl="${i}" style="display:block;width:100%;text-align:left;margin:8px 0"><b>${esc(p.nombre)}</b><br><span style="font-weight:400;font-size:12px">${esc(p.desc)}</span></button>`).join(''),'<button id="m-c">Cerrar</button>');
  $('m-c').onclick=closeModal;
  $('modal').querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>importText(JSON.stringify(PLANTILLAS[+b.dataset.pl].m)));
};
if(window.CL_MANT)window.CL_MANT.backup=()=>{$('b-json').click()};
const AYUDA=`<ol>
  <li><b>Agregar figuras:</b> haz clic en una figura de la izquierda (o arrástrala al lienzo) y escribe. «Plazo» lleva un calendario y texto editable.</li>
  <li><b>Escribir:</b> doble clic sobre una figura. <kbd>Enter</kbd> guarda; <kbd>Shift</kbd>+<kbd>Enter</kbd> hace otra línea. Con la figura seleccionada, la cinta de arriba muestra alineación, tamaño, letra, negrita y cursiva; «Copiar formato» y «Pegar formato» lo pasan a otras figuras.</li>
  <li><b>Conectar:</b> pasa el mouse sobre una figura y arrastra desde un punto azul hasta otra. Si sueltas en un espacio vacío, se crea una figura nueva ya conectada.</li>
  <li><b>Extremos:</b> con la línea seleccionada, arrastra un círculo de sus extremos a otro punto de la misma figura (cambia el lado) o a otra figura (cambia el flujo).</li>
  <li><b>Líneas:</b> clic en una línea para cambiarla a punteada, poner flechas, escribirle «Sí» / «No» o elegir su recorrido. Arrastra la manija azul del tramo del medio para correrlo; doble clic en la manija lo devuelve al centro.</li>
  <li><b>Dibujo:</b> el botón «✏️ Dibujo» ofrece cuadrado, círculo, línea, flecha, lápiz, resaltador y goma. Las formas llevan contorno y, si quieres, relleno con transparencia; se agrandan con las manijas y quedan por encima de las figuras. Esc termina el dibujo.</li>
  <li><b>Columnas:</b> «＋ Nueva» en el lateral agrega una columna (etapa) con nombre que cruza las calles. Clic en su nombre para renombrar, mover, cambiar ancho, letra y giro; arrastra su borde para el ancho. Las figuras quedan libres.</li>
  <li><b>Calles:</b> «＋ Nueva calle»; «Filas» o «Columnas» eligen la dirección. Clic en su nombre para renombrar, subir, bajar, borrar o fijar el alto exacto (60 a 2000). Arrastra su borde para cambiar el alto.</li>
  <li><b>Color:</b> selecciona una o varias figuras y elige un color en la barra del lienzo.</li>
  <li><b>Pegar en Word:</b> selecciona figuras y pulsa «Copiar imagen» (o Ctrl+C); en Word o PowerPoint, Ctrl+V pega la imagen.</li>
  <li><b>Conector:</b> el círculo une dos partes del flujograma (por ejemplo con otra hoja): pon la misma letra «A» donde sale y donde entra.</li>
  <li><b>Alinear:</b> selecciona 2 o más figuras (Shift o recuadro) y usa los botones Alinear / Repartir. Al arrastrar, una línea rosada avisa cuando quedas alineado con otra figura.</li>
  <li><b>Lateral y cinta:</b> arrastra el borde del lateral para ensancharlo (doble clic lo devuelve). El botón 🎨 cambia el color de la cinta.</li>
  <li><b>Moverte:</b> barras de desplazamiento o rueda del mouse. <kbd>Ctrl</kbd> + rueda para zoom. Barra espaciadora + arrastrar también mueve. «Ver todo» te devuelve al inicio del lienzo.</li>
  <li><b>Abrir:</b> archivos .json de este editor, .drawio (diagrams.net) y .mmd (Mermaid), o texto pegado.</li>
  <li><b>Exportar:</b> menú «Exportar»: PNG, PDF (una hoja grande o dividido en hojas carta) o SVG para PowerPoint; al elegir pregunta encabezado con fecha y marca de agua. «Guardar» baja el archivo para seguir editando.</li>
  <li><b>Atajos:</b> <kbd>Ctrl</kbd>+<kbd>Z</kbd> deshacer, <kbd>Ctrl</kbd>+<kbd>Y</kbd> rehacer, <kbd>Ctrl</kbd>+<kbd>C</kbd>/<kbd>V</kbd> copiar y pegar, <kbd>Ctrl</kbd>+<kbd>D</kbd> duplicar, <kbd>Supr</kbd> borrar, flechas para mover.</li>
  <li><b>Dos computadores:</b> en «i» → Guardar respaldo, elige una carpeta de Drive; en el otro equipo ábrelo con «Abrir / pegar».</li></ol>`;
const VER='2.0.0';
$('b-help').onclick=()=>{
  if(window.LL){LL.info();return}
  openModal('Cómo usar el editor',AYUDA+'<div id="clm-host"></div>','<button id="m-c" class="primary">Entendido</button>');
  $('m-c').onclick=closeModal;
};
if(window.LL){const b=$('b-help');b.className='ll-i';b.textContent='i';b.title='Información';b.setAttribute('aria-label','Información');
  LL.config({version:VER,acerca:'Dibuja flujogramas con calles, figuras, flechas editables y plazos. Abre archivos de este editor, de diagrams.net (.drawio) y Mermaid (.mmd) y exporta PNG, PDF y SVG. Todo queda en este equipo.',
    privacidad:'Tus flujogramas se guardan solo en este equipo y no se envían a ningún servidor. Los respaldos y exportaciones quedan donde tú los guardes. No están cifrados: el PIN solo bloquea la pantalla, y las apps de LuiLab en este sitio comparten el almacenamiento del navegador. Abre solo archivos de personas de confianza. Si crees que un archivo malo se abrió, usa Mantenimiento → Borrar datos de esta app y restaura tu último respaldo; luego avisa a contacto@luilab.cl.',
    ayuda:()=>AYUDA,respaldar:()=>respaldarTodo(),restaurar:()=>$('file').click(),
    ultimoRespaldo:()=>{try{return localStorage.getItem('flujograma_bk')}catch(e){return null}},alCambiarTema:()=>refresh()})}

/* paleta */
const ICON={
  inicio:'<rect x="3" y="7" width="38" height="16" rx="8"/>',proceso:'<rect x="3" y="5" width="38" height="20" rx="4"/>',
  decision:'<polygon points="22,2 41,15 22,28 3,15"/>',texto:'<rect x="3" y="6" width="38" height="18" rx="3" stroke-dasharray="3 3"/><path d="M12 15h20" />',fin:'<rect x="3" y="7" width="38" height="16" rx="8" style="stroke-width:3"/>',
  documento:'<path d="M4 4H40V21Q31 14 22 21T4 21Z"/>',subproceso:'<rect x="3" y="5" width="38" height="20" rx="3"/><path d="M9 5V25M35 5V25"/>',datos:'<path d="M5 8A17 4 0 0 1 39 8V22A17 4 0 0 1 5 22Z"/><path d="M5 8A17 4 0 0 0 39 8"/>',
  conector:'<circle cx="22" cy="15" r="11"/>',
  plazocal:'<path d="M4 5H30A10 10 0 0 1 30 25H4Z"/><rect x="8" y="10" width="10" height="9" rx="1.5"/><path d="M8 13H18M11 8V11M15 8V11"/>'};
$('shapes').style.cssText='display:flex;flex-direction:column;gap:6px';
Object.keys(TIPOS).forEach(k=>{
  const b=document.createElement('button');b.className='shape-btn';b.draggable=true;b.dataset.t=k;b.title='Clic para agregar, o arrástrala al lienzo';
  b.innerHTML=`<svg width="44" height="30" viewBox="0 0 44 30" style="fill:var(--btn);stroke:var(--muted);stroke-width:1.8;fill:none">${ICON[k]}</svg><span>${TIPOS[k].label}</span>`;
  b.onclick=()=>addAtCenter(k);b.ondragstart=e=>{e.dataTransfer.setData('text/plain','fig:'+k);e.dataTransfer.effectAllowed='copy'};
  $('shapes').appendChild(b);
});
$('b-calle').onclick=addLane;$('b-col').onclick=addCol;
$('b-undo').onclick=undo;$('b-redo').onclick=redo;
$('b-zm').onclick=()=>zoomAt(1/1.2);$('b-zp').onclick=()=>zoomAt(1.2);$('b-fit').onclick=fit;
$('tip-x').onclick=()=>{$('tip').hidden=true};
$('titulo').addEventListener('change',e=>{M.titulo=e.target.value.trim()||'Flujograma sin nombre';e.target.value=M.titulo;changed()});
$('titulo').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur();e.stopPropagation()});

/* tema */
new MutationObserver(()=>refresh()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-tema']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>refresh());
window.addEventListener('resize',()=>closeEditor(true));
window.addEventListener('beforeunload',()=>{if(userTouched){try{localStorage.setItem('flujograma-actual',JSON.stringify(serialize()))}catch(e){}}});

/* ---------- arranque ---------- */
async function boot(){
  loadModel(fromData(EJEMPLO),null);userTouched=false;setEstado('Ejemplo cargado');
  try{
    const cl=window.claude;if(!cl||!cl.use)throw 0;
    const user=await cl.use('user');const uid=user?await user.id():null;db=await cl.use('db');
    if(db&&uid)col=db.collection('data/users/'+uid+'/flujos');
  }catch(e){}
  if(col){
    try{
      const s=await col.get();const rows=s.docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.actualizado||0)-(a.actualizado||0));
      if(rows.length&&!userTouched){const r=rows[0];
        loadModel(fromData(JSON.parse(r.datos)),r.id);userTouched=false;setEstado('Sincronizado ✓');$('tip').hidden=true}
      else if(!rows.length){userTouched=true;scheduleSave()}
    }catch(e){setEstado('No pude leer tus datos guardados')}
  }else{
    try{
      let rows=[];try{rows=await store.list()}catch(e){}
      const ult=localStorage.getItem('flujograma-ultimo');
      const r=rows.find(r=>r.id===ult)||rows.slice().sort((a,b)=>(b.actualizado||0)-(a.actualizado||0))[0];
      const t=localStorage.getItem('flujograma-actual');
      if(r&&!userTouched){loadModel(fromData(JSON.parse(r.datos)),r.id);userTouched=false;setEstado('Recuperado de este navegador')}
      else if(t&&!userTouched){loadModel(fromData(JSON.parse(t)),null);userTouched=true;scheduleSave();setEstado('Recuperado de este navegador')}
      else setEstado('Ejemplo cargado: se guarda solo en este navegador')
    }catch(e){setEstado('Guarda con «Guardar archivo»')}
    avisoRespaldo();
  }
  try{
    const d=await window.claude.use('desktop');const st=d&&d.install?await d.install.state():null;
    const b=$('b-app');
    if(st==='available'){b.hidden=false;b.textContent='Instalar como app';b.onclick=()=>d.install.request().catch(()=>{})}
    else if(st==='installed'&&d.install.open){b.hidden=false;b.textContent='Abrir app';b.onclick=()=>d.install.open().catch(()=>{})}
  }catch(e){}
}
applyView();boot();
window.__fx={copiarImagen,get M(){return M},serialize,fromData,parseText,importText,render,fit,exportPNG,exportPDF,buildExport,PLANTILLAS,alinear,get EXP(){return EXP},get store(){return store},restaurarRespaldo,respaldarTodo,get view(){return view},get G(){return G},get selD(){return selD},set selD(v){selD=v},refresh,scene};
})();
