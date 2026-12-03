/* =========================================================
   charts.js — hand-built SVG charts (light blue/white theme)
   ========================================================= */
(function(){
const NS='http://www.w3.org/2000/svg';
const C={
  blue:'#2563eb', amber:'#d97706', red:'#dc2626', green:'#059669',
  violet:'#7c3aed', cyan:'#0891b2', muted:'#7b89a6',
  grid:'#e3eaf7', gridSoft:'#eef3fb', axis:'#c4d2ea',
  text:'#51617f', textDim:'#8493b0', ink:'#0f1e3d', bg:'#ffffff',
  palette:['#2563eb','#d97706','#7c3aed','#0891b2','#059669','#dc2626','#4f46e5','#0d9488','#ca8a04','#9333ea','#64748b']
};
const FONT='"Fira Code",Consolas,monospace';
const FONT_SANS='"Fira Sans","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';

function E(tag,attrs){const e=document.createElementNS(NS,tag);if(attrs)for(const k in attrs)e.setAttribute(k,attrs[k]);return e;}
function T(s){const t=E('text');t.textContent=s;return t;}
function thousands(n){ if(n==null||isNaN(n))return '–'; return Math.round(n).toLocaleString('en-US'); }
function nice(min,max,count){
  if(min===max){max=min+1;}
  const span=max-min; const step0=span/(count||4);
  const mag=Math.pow(10,Math.floor(Math.log10(Math.abs(step0)||1)));
  const norm=step0/mag; let step;
  if(norm<1.5)step=1; else if(norm<3)step=2; else if(norm<7)step=5; else step=10;
  step*=mag;
  const lo=Math.floor(min/step)*step, hi=Math.ceil(max/step)*step;
  const ticks=[]; for(let v=lo;v<=hi+step*1e-6;v+=step)ticks.push(+v.toFixed(6));
  return {lo,hi,ticks,step};
}
function smooth(pts){
  if(pts.length<2)return pts.length?('M'+pts[0][0]+','+pts[0][1]):'';
  if(pts.length<3)return 'M'+pts.map(p=>p[0]+','+p[1]).join('L');
  let d='M'+pts[0][0]+','+pts[0][1];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    const c1x=p1[0]+(p2[0]-p0[0])/6, c1y=p1[1]+(p2[1]-p0[1])/6;
    const c2x=p2[0]-(p3[0]-p1[0])/6, c2y=p2[1]-(p3[1]-p1[1])/6;
    d+=`C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}
function svg(host,w,h,label){
  host.innerHTML='';
  const s=E('svg',{viewBox:`0 0 ${w} ${h}`,preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':label||'数据图表'});
  host.appendChild(s); return s;
}
function animateIn(host,build){
  if(window.__STATIC||!window.gsap){build();return;}
  const st=window.ScrollTrigger;
  if(st){
    let done=false;
    st.create({trigger:host,start:'top 88%',once:true,onEnter:()=>{if(!done){done=true;build();}}});
    requestAnimationFrame(()=>{const r=host.getBoundingClientRect();if(r.top<window.innerHeight*0.92&&!done){done=true;build();}});
  } else build();
}
function yGrid(s,g,N,fmtRight){
  N.ticks.forEach(t=>{
    const y=g.y(t);
    s.appendChild(E('line',{x1:g.x0,y1:y,x2:g.x0+g.plotW,y2:y,stroke:t===N.lo?C.axis:C.grid,'stroke-width':1}));
    const tx=T(g.yfmt(t)); tx.setAttribute('x',g.x0-10); tx.setAttribute('y',y+4); tx.setAttribute('text-anchor','end');
    tx.setAttribute('fill',C.textDim); tx.setAttribute('font-size',10.5); tx.setAttribute('font-family',FONT); s.appendChild(tx);
  });
}
function xLabels(s,g,labels,every,rotate){
  const thr=(labels[0]&&labels[0].length<=3)?24:48;
  const idx=[]; labels.forEach((_,i)=>{if(i%every===0)idx.push(i);});
  if(idx[idx.length-1]!==labels.length-1)idx.push(labels.length-1);
  const keep=[];
  idx.forEach(i=>{const x=g.x(i);
    if(keep.length && x-g.x(keep[keep.length-1])<thr){ if(i===labels.length-1){keep.pop();}else{return;} }
    keep.push(i);});
  keep.forEach(i=>{
    const t=T(labels[i].replace('-','/'));
    const x=g.x(i), y=g.y0+g.plotH+18;
    if(rotate){
      t.setAttribute('transform',`translate(${x},${y}) rotate(-32)`);
      t.setAttribute('text-anchor','end');
    }else{
      t.setAttribute('x',x); t.setAttribute('y',y+6); t.setAttribute('text-anchor','middle');
    }
    t.setAttribute('fill',C.textDim); t.setAttribute('font-size',10.5); t.setAttribute('font-family',FONT);
    s.appendChild(t);
  });
}

/* ---------- line ---------- */
function lineChart(host,o){
  const W=o.w||Math.max(340,host.clientWidth||900),H=o.h||330,m={l:o.ml||58,r:o.mr||18,t:o.mt||18,b:o.b||40};
  const s=svg(host,W,H,o.aria);
  const all=o.series.flatMap(x=>x.values).filter(v=>v!=null&&!isNaN(v));
  const log=!!o.yLog;
  let N,g;
  const g0=frame(W,H,m);
  if(log){
    const lo=Math.min(...all.filter(v=>v>0)), hi=Math.max(...all);
    const l0=Math.floor(Math.log10(lo)), l1=Math.ceil(Math.log10(hi));
    const ticks=[]; for(let k=l0;k<=l1;k++)ticks.push(Math.pow(10,k));
    N={lo:Math.pow(10,l0),hi:Math.pow(10,l1),ticks};
    g={...g0}; g.y=v=>g0.y0+g0.plotH-((Math.log10(Math.max(v,N.lo))-l0)/(l1-l0))*g0.plotH;
    g.yfmt=o.yFmt||(v=>thousands(v));
  } else {
    const ymin=o.yMin!=null?o.yMin:Math.min(...all);
    const ymax=o.yMax!=null?o.yMax:Math.max(...all);
    const pad=(ymax-ymin)*0.12||Math.abs(ymax)*0.1||1;
    N=nice(o.yMin!=null?o.yMin:ymin-pad,o.yMax!=null?o.yMax:ymax+pad,4);
    g={...g0}; g.y=v=>g0.y0+g0.plotH-((v-N.lo)/(N.hi-N.lo))*g0.plotH;
    g.yfmt=o.yFmt||thousands;
  }
  g.x=i=>g.x0+(o.labels.length<=1?0:(i/(o.labels.length-1))*g.plotW);
  yGrid(s,g,N); xLabels(s,g,o.labels,o.every||2,o.rotate);

  (o.bands||[]).forEach(b=>{
    const x1=g.x(b.from),x2=g.x(b.to);
    s.appendChild(E('rect',{x:x1,y:g.y0,width:Math.max(2,x2-x1),height:g.plotH,fill:b.color||C.amber,opacity:b.opacity||.10,rx:4}));
    if(b.label){const t=T(b.label);t.setAttribute('x',(x1+x2)/2);t.setAttribute('y',g.y0+13);t.setAttribute('text-anchor','middle');t.setAttribute('fill',b.color||C.amber);t.setAttribute('font-size',10);t.setAttribute('font-family',FONT);s.appendChild(t);}
  });

  const anims=[];
  o.series.forEach((ser,si)=>{
    const pts=[]; ser.values.forEach((v,i)=>{if(v!=null&&!isNaN(v))pts.push([g.x(i),g.y(v)]);});
    if(ser.area&&pts.length){
      const d=smooth(pts)+`L${pts[pts.length-1][0]},${g.y0+g.plotH}L${pts[0][0]},${g.y0+g.plotH}Z`;
      const id='g'+Math.random().toString(36).slice(2,7);
      const defs=E('defs'),lg=E('linearGradient',{id,x1:0,y1:0,x2:0,y2:1});
      lg.appendChild(E('stop',{offset:'0%','stop-color':ser.color||C.blue,'stop-opacity':.20}));
      lg.appendChild(E('stop',{offset:'100%','stop-color':ser.color||C.blue,'stop-opacity':0}));
      defs.appendChild(lg); s.appendChild(defs);
      s.appendChild(E('path',{d,fill:`url(#${id})`,stroke:'none'}));
    }
    const path=E('path',{d:smooth(pts),fill:'none',stroke:ser.color||C.blue,'stroke-width':ser.width||2.4,'stroke-linecap':'round','stroke-linejoin':'round',opacity:ser.opacity||1});
    if(ser.dash)path.setAttribute('stroke-dasharray','5 5');
    s.appendChild(path);
    if(ser.dots!==false){
      pts.forEach(p=>{s.appendChild(E('circle',{cx:p[0],cy:p[1],r:o.dotR||2.8,fill:C.bg,stroke:ser.color||C.blue,'stroke-width':1.8}));});
    }
    if(!ser.dash){const len=path.getTotalLength?path.getTotalLength():1000;path.style.strokeDasharray=len;path.style.strokeDashoffset=len;
      anims.push(()=>window.gsap.to(path,{strokeDashoffset:0,duration:1.3,ease:'power2.out',delay:si*.08}));}
  });

  if(o.tip){
    const overlay=E('rect',{x:g.x0,y:g.y0,width:g.plotW,height:g.plotH,fill:'transparent',style:'cursor:crosshair'});s.appendChild(overlay);
    let guide=E('line',{stroke:C.amber,'stroke-width':1,'stroke-dasharray':'3 4',opacity:0,x1:0,y1:g.y0,x2:0,y2:g.y0+g.plotH});s.appendChild(guide);
    overlay.addEventListener('mousemove',ev=>{
      const r=s.getBoundingClientRect();const rx=(ev.clientX-r.left)/r.width*s.viewBox.baseVal.width;
      let i=Math.round((rx-g.x0)/g.plotW*(o.labels.length-1));i=Math.max(0,Math.min(o.labels.length-1,i));
      const x=g.x(i);guide.setAttribute('x1',x);guide.setAttribute('x2',x);guide.style.opacity=1;
      const rows=o.series.map(ser=>`<div><i class="tk" style="background:${ser.color}"></i>${ser.name}: <b>${ser.values[i]==null?'—':(o.tipFmt||thousands)(ser.values[i])}</b></div>`).join('');
      window.tipShow(ev.clientX,ev.clientY,`<div class="tt">${o.labels[i]}</div>${rows}`);
    });
    overlay.addEventListener('mouseleave',()=>{guide.style.opacity=0;window.tipHide();});
  }
  animateIn(host,()=>{anims.forEach(f=>f());});
}

function frame(W,H,m){return {plotW:W-m.l-m.r,plotH:H-m.t-m.b,x0:m.l,y0:m.t};}

/* ---------- stacked area / ribbon ---------- */
function stackedArea(host,o){
  const W=o.w||Math.max(340,host.clientWidth||900),H=o.h||300,m={l:o.ml||56,r:o.mr||18,t:o.mt||16,b:o.b||40};
  const s=svg(host,W,H,o.aria),n=o.labels.length;
  const sums=o.labels.map((_,i)=>o.series.reduce((a,se)=>a+(se.values[i]||0),0));
  const N=nice(0,Math.max(...sums)*1.05,4);
  const g=frame(W,H,m); g.y=v=>g.y0+g.plotH-(v/N.hi)*g.plotH;
  g.x=i=>g.x0+(n<=1?0:(i/(n-1))*g.plotW); g.yfmt=o.yFmt||thousands;
  yGrid(s,g,N); xLabels(s,g,o.labels,o.every||3,o.rotate);
  const cum=o.labels.map(()=>0),layers=[];
  o.series.forEach(se=>{
    const top=cum.map((c,i)=>c+(se.values[i]||0));
    const pT=top.map((v,i)=>[g.x(i),g.y(v)]);
    const pB=cum.map((v,i)=>[g.x(i),g.y(v)]);
    const d=smooth(pT)+`L${pB[pB.length-1][0]},${pB[pB.length-1][1]}`+smooth(pB.slice().reverse()).replace(/^M/,'L')+'Z';
    const p=E('path',{d,fill:se.color,opacity:.85,stroke:C.bg,'stroke-width':1});s.appendChild(p);layers.push(p);
    for(let i=0;i<n;i++)cum[i]=top[i];
  });
  if(o.tip){
    const overlay=E('rect',{x:g.x0,y:g.y0,width:g.plotW,height:g.plotH,fill:'transparent',style:'cursor:crosshair'});s.appendChild(overlay);
    overlay.addEventListener('mousemove',ev=>{
      const r=s.getBoundingClientRect();const rx=(ev.clientX-r.left)/r.width*s.viewBox.baseVal.width;
      let i=Math.round((rx-g.x0)/g.plotW*(o.labels.length-1));i=Math.max(0,Math.min(o.labels.length-1,i));
      const rows=o.series.map(se=>`<div><i class="tk" style="background:${se.color}"></i>${se.name}: <b>${(o.tipFmt||thousands)(se.values[i])}</b></div>`).join('');
      window.tipShow(ev.clientX,ev.clientY,`<div class="tt">${o.labels[i]}</div>${rows}`);
    });
    overlay.addEventListener('mouseleave',()=>window.tipHide());
  }
  animateIn(host,()=>{if(window.gsap)window.gsap.from(layers,{opacity:0,duration:.6,stagger:.06,ease:'power1.out'});});
}

/* ---------- combo: columns (left axis) + line (right axis) ---------- */
function comboChart(host,o){
  const W=o.w||Math.max(340,host.clientWidth||900),H=o.h||300,m={l:58,r:60,t:18,b:40};
  const s=svg(host,W,H,o.aria),n=o.labels.length;
  const bmax=Math.max(...o.bars.values)*1.12; const Nl=nice(0,bmax,4);
  const lv=o.line.values.filter(v=>v!=null); const Nl2=nice(Math.min(...lv)*0.92,Math.max(...lv)*1.04,4);
  const g=frame(W,H,m); g.x=i=>g.x0+(n<=1?0:(i/(n-1))*g.plotW);
  const bw=g.plotW/n*0.56;
  // left grid
  Nl.ticks.forEach(t=>{const y=g.y0+g.plotH-((t-Nl.lo)/(Nl.hi-Nl.lo))*g.plotH;
    s.appendChild(E('line',{x1:g.x0,y1:y,x2:g.x0+g.plotW,y2:y,stroke:t===Nl.lo?C.axis:C.grid,'stroke-width':1}));
    const tx=T(o.yFmtL?o.yFmtL(t):thousands(t));tx.setAttribute('x',g.x0-10);tx.setAttribute('y',y+4);tx.setAttribute('text-anchor','end');tx.setAttribute('fill',C.textDim);tx.setAttribute('font-size',10.5);tx.setAttribute('font-family',FONT);s.appendChild(tx);});
  // right axis labels
  Nl2.ticks.forEach(t=>{const y=g.y0+g.plotH-((t-Nl2.lo)/(Nl2.hi-Nl2.lo))*g.plotH;
    const tx=T(o.yFmtR?o.yFmtR(t):thousands(t));tx.setAttribute('x',g.x0+g.plotW+10);tx.setAttribute('y',y+4);tx.setAttribute('text-anchor','start');tx.setAttribute('fill',o.line.color||C.amber);tx.setAttribute('font-size',10.5);tx.setAttribute('font-family',FONT);s.appendChild(tx);});
  xLabels(s,g,o.labels,o.every||3,o.rotate);
  // bars
  const rects=[];
  o.bars.values.forEach((v,i)=>{const y=g.y0+g.plotH-((v-Nl.lo)/(Nl.hi-Nl.lo))*g.plotH;
    const r=E('rect',{x:g.x(i)-bw/2,y,width:bw,height:g.y0+g.plotH-y,fill:o.bars.color,rx:3,opacity:.85});s.appendChild(r);rects.push(r);});
  // line
  const pts=o.line.values.map((v,i)=>v==null?null:[g.x(i),g.y0+g.plotH-((v-Nl2.lo)/(Nl2.hi-Nl2.lo))*g.plotH]).filter(Boolean);
  const lp=E('path',{d:smooth(pts),fill:'none',stroke:o.line.color,'stroke-width':2.6,'stroke-linecap':'round'});s.appendChild(lp);
  pts.forEach(p=>s.appendChild(E('circle',{cx:p[0],cy:p[1],r:3,fill:C.bg,stroke:o.line.color,'stroke-width':2})));
  const len=lp.getTotalLength?lp.getTotalLength():1000;lp.style.strokeDasharray=len;lp.style.strokeDashoffset=len;
  if(o.tip)tooltipXY(s,g,o);
  animateIn(host,()=>{if(window.gsap){window.gsap.from(rects,{scaleY:0,transformOrigin:'50% 100%',duration:.5,stagger:.02,ease:'power2.out'});window.gsap.to(lp,{strokeDashoffset:0,duration:1.2,ease:'power2.out'});}});
}
function tooltipXY(s,g,o){
  const overlay=E('rect',{x:g.x0,y:g.y0,width:g.plotW,height:g.plotH,fill:'transparent',style:'cursor:crosshair'});s.appendChild(overlay);
  overlay.addEventListener('mousemove',ev=>{
    const r=s.getBoundingClientRect();const rx=(ev.clientX-r.left)/r.width*s.viewBox.baseVal.width;
    let i=Math.round((rx-g.x0)/g.plotW*(o.labels.length-1));i=Math.max(0,Math.min(o.labels.length-1,i));
    const rows=[o.bars,o.line].map(sr=>`<div><i class="tk" style="background:${sr.color}"></i>${sr.name}: <b>${sr.values[i]==null?'—':thousands(sr.values[i])}</b></div>`).join('');
    window.tipShow(ev.clientX,ev.clientY,`<div class="tt">${o.labels[i]}</div>${rows}`);
  });
  overlay.addEventListener('mouseleave',()=>window.tipHide());
}

/* ---------- grouped columns ---------- */
function groupedBars(host,o){
  const W=o.w||Math.max(340,host.clientWidth||900),H=o.h||300,m={l:o.ml||54,r:18,t:18,b:40};
  const s=svg(host,W,H,o.aria),n=o.labels.length,k=o.series.length;
  const vmax=Math.max(...o.series.flatMap(s=>s.values.filter(v=>v!=null)))*1.1;
  const N=nice(0,vmax,4);const g=frame(W,H,m);g.y=v=>g.y0+g.plotH-(v/N.hi)*g.plotH;
  g.x=i=>g.x0+(i+0.5)*(g.plotW/n);g.yfmt=o.yFmt||thousands;
  yGrid(s,g,N);xLabels(s,g,o.labels,o.every||2,o.rotate);
  const slot=g.plotW/n*0.7, bw=slot/k, rects=[];
  o.labels.forEach((lb,i)=>{
    o.series.forEach((se,j)=>{
      const v=se.values[i];if(v==null)return;
      const x=g.x(i)-slot/2+j*bw, y=g.y(v);
      const r=E('rect',{x:x+1,y,width:bw-2,height:g.y0+g.plotH-y,fill:se.color,rx:2,opacity:.9});s.appendChild(r);rects.push(r);
    });
  });
  if(o.tip){
    const overlay=E('rect',{x:g.x0,y:g.y0,width:g.plotW,height:g.plotH,fill:'transparent',style:'cursor:crosshair'});s.appendChild(overlay);
    overlay.addEventListener('mousemove',ev=>{
      const r=s.getBoundingClientRect();const rx=(ev.clientX-r.left)/r.width*s.viewBox.baseVal.width;
      let i=Math.floor((rx-g.x0)/g.plotW*n);i=Math.max(0,Math.min(n-1,i));
      const rows=o.series.map(se=>`<div><i class="tk" style="background:${se.color}"></i>${se.name}: <b>${se.values[i]}</b></div>`).join('');
      window.tipShow(ev.clientX,ev.clientY,`<div class="tt">${o.labels[i]}</div>${rows}`);
    });
    overlay.addEventListener('mouseleave',()=>window.tipHide());
  }
  animateIn(host,()=>{if(window.gsap)window.gsap.from(rects,{scaleY:0,transformOrigin:'50% 100%',duration:.5,stagger:.01,ease:'power2.out'});});
}

/* ---------- scatter (bubble) ---------- */
function scatterChart(host,o){
  const W=o.w||Math.max(340,host.clientWidth||900),H=o.h||330,m={l:58,r:24,t:22,b:46};
  const s=svg(host,W,H,o.aria),pts=o.points;
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),ns=pts.map(p=>p.n);
  const Nx=nice(Math.min(...xs)*0.95,Math.max(...xs)*1.05,4);
  const Ny=nice(0,Math.max(...ys)*1.06,4);
  const g=frame(W,H,m);
  g.x=v=>g.x0+((v-Nx.lo)/(Nx.hi-Nx.lo))*g.plotW; g.y=v=>g.y0+g.plotH-((v-Ny.lo)/(Ny.hi-Ny.lo))*g.plotH;
  Ny.ticks.forEach(t=>{const y=g.y(t);s.appendChild(E('line',{x1:g.x0,y1:y,x2:g.x0+g.plotW,y2:y,stroke:t===Ny.lo?C.axis:C.grid,'stroke-width':1}));
    const tx=T(o.yFmt?o.yFmt(t):thousands(t));tx.setAttribute('x',g.x0-10);tx.setAttribute('y',y+4);tx.setAttribute('text-anchor','end');tx.setAttribute('fill',C.textDim);tx.setAttribute('font-size',10.5);tx.setAttribute('font-family',FONT);s.appendChild(tx);});
  Nx.ticks.forEach(t=>{const x=g.x(t);const tx=T(o.xFmt?o.xFmt(t):thousands(t));tx.setAttribute('x',x);tx.setAttribute('y',g.y0+g.plotH+22);tx.setAttribute('text-anchor','middle');tx.setAttribute('fill',C.textDim);tx.setAttribute('font-size',10.5);tx.setAttribute('font-family',FONT);s.appendChild(tx);});
  // axis titles
  const xt=T(o.xLabel||'');xt.setAttribute('x',g.x0+g.plotW/2);xt.setAttribute('y',H-4);xt.setAttribute('text-anchor','middle');xt.setAttribute('fill',C.textDim);xt.setAttribute('font-size',11);xt.setAttribute('font-family',FONT);s.appendChild(xt);
  const yt=T(o.yLabel||'');yt.setAttribute('transform',`translate(12,${g.y0+g.plotH/2}) rotate(-90)`);yt.setAttribute('text-anchor','middle');yt.setAttribute('fill',C.textDim);yt.setAttribute('font-size',11);yt.setAttribute('font-family',FONT);s.appendChild(yt);
  const maxN=Math.max(...ns),circles=[];
  const order=[...pts].sort((a,b)=>b.y-a.y);
  order.forEach(p=>{
    const r=5+Math.sqrt(p.n/maxN)*17;
    const c=E('circle',{cx:g.x(p.x),cy:g.y(p.y),r,fill:C.blue,opacity:.38,stroke:C.blue,'stroke-width':1.3});s.appendChild(c);circles.push(c);
    c.style.cursor='pointer';
    c.addEventListener('mousemove',ev=>window.tipShow(ev.clientX,ev.clientY,`<div class="tt">${p.name}</div><div>件单价 <b>R$ ${p.x}</b></div><div>GMV <b>R$ ${thousands(p.y)}</b></div><div>订单 ${p.n}</div>`));
    c.addEventListener('mouseleave',()=>window.tipHide());
  });
  animateIn(host,()=>{if(window.gsap)window.gsap.from(circles,{scale:0,transformOrigin:'50% 50%',duration:.5,stagger:.015,ease:'back.out(1.4)'});});
}

/* ---------- waterfall ---------- */
function waterfall(host,o){
  const W=o.w||Math.max(340,host.clientWidth||900),H=o.h||360,m={l:64,r:18,t:26,b:62};
  const s=svg(host,W,H,o.aria);
  let run=0,min=0,max=0;const bars=[];
  o.steps.forEach((st,i)=>{
    if(st.type==='total'){run=st.value;bars.push({...st,from:(o.yMin!=null?o.yMin:0),to:st.value});min=Math.min(min,st.value);max=Math.max(max,run);}
    else{const from=run;run+=st.value;bars.push({...st,from:Math.min(from,run),to:Math.max(from,run),base:from});min=Math.min(min,from,run);max=Math.max(max,from,run);}
  });
  const N=(o.yMin!=null&&o.yMax!=null)?nice(o.yMin,o.yMax,4):nice(min,max,4);const g=frame(W,H,m);
  g.y=v=>g.y0+g.plotH-((v-N.lo)/(N.hi-N.lo))*g.plotH;
  const sw=g.plotW/o.steps.length; g.x=i=>g.x0+i*sw+sw/2;
  g.yfmt=o.yFmt||thousands;
  yGrid(s,g,N);
  const mk=[];
  bars.forEach((b,i)=>{
    const col=b.type==='total'?(i===0?C.blue:C.amber):(b.value>=0?C.green:C.red);
    const y1=g.y(b.to),y2=g.y(b.from),bh=Math.max(2,Math.abs(y2-y1));
    const rect=E('rect',{x:g.x(i)-sw*0.3,y:Math.min(y1,y2),width:sw*0.6,height:bh,fill:col,rx:2,opacity:.92});s.appendChild(rect);mk.push(rect);
    if(i<bars.length-1){const nx=g.x(i+1)-sw*0.3;s.appendChild(E('line',{x1:g.x(i)+sw*0.3,y1:g.y(b.to),x2:nx,y2:g.y(b.to),stroke:C.axis,'stroke-width':1,'stroke-dasharray':'2 3'}));}
    // value labels only for total or large
    if(b.type==='total'||Math.abs(b.value)>Math.abs(max-min)*0.06){
      const lab=b.type==='total'?thousands(b.value):(b.value>=0?'+':'−')+thousands(Math.abs(b.value));
      const t=T(lab);t.setAttribute('x',g.x(i));t.setAttribute('y',Math.min(y1,y2)-6);t.setAttribute('text-anchor','middle');t.setAttribute('fill',col);t.setAttribute('font-size',10.5);t.setAttribute('font-weight','600');t.setAttribute('font-family',FONT);s.appendChild(t);
    }
    const xl=T(b.label);const xx=g.x(i),yy=g.y0+g.plotH+16;
    xl.setAttribute('transform',`translate(${xx},${yy}) rotate(-32)`);xl.setAttribute('text-anchor','end');xl.setAttribute('fill',C.textDim);xl.setAttribute('font-size',9.5);xl.setAttribute('font-family',FONT);s.appendChild(xl);
  });
  animateIn(host,()=>{if(window.gsap)window.gsap.from(mk,{scaleY:0,transformOrigin:'50% 100%',duration:.55,stagger:.05,ease:'back.out(1.2)'});});
}

/* ---------- pareto ---------- */
function pareto(host,o){
  const W=o.w||Math.max(340,host.clientWidth||900),H=o.h||340,m={l:54,r:20,t:22,b:40};
  const s=svg(host,W,H,o.aria),pts=o.curve;
  const N={lo:0,hi:100,ticks:[0,25,50,75,100]};
  const g=frame(W,H,m);g.y=v=>g.y0+g.plotH-(v/100)*g.plotH;g.x=v=>g.x0+(v/100)*g.plotW;g.yfmt=v=>v+'%';
  yGrid(s,g,N);
  [0,20,40,60,80,100].forEach(v=>{const t=T(v+'%');t.setAttribute('x',g.x(v));t.setAttribute('y',g.y0+g.plotH+22);t.setAttribute('text-anchor','middle');t.setAttribute('fill',C.textDim);t.setAttribute('font-size',10.5);t.setAttribute('font-family',FONT);s.appendChild(t);});
  s.appendChild(E('line',{x1:g.x0,y1:g.y(80),x2:g.x0+g.plotW,y2:g.y(80),stroke:C.amber,'stroke-width':1.2,'stroke-dasharray':'4 4'}));
  const t80=T('80% GMV');t80.setAttribute('x',g.x0+8);t80.setAttribute('y',g.y(80)-7);t80.setAttribute('fill',C.amber);t80.setAttribute('font-size',10.5);t80.setAttribute('font-family',FONT);s.appendChild(t80);
  const P=pts.map(p=>[g.x(p.x),g.y(p.y)]);const d=smooth(P);
  const area=d+`L${P[P.length-1][0]},${g.y0+g.plotH}L${P[0][0]},${g.y0+g.plotH}Z`;
  const id='p'+Math.random().toString(36).slice(2,6);const defs=E('defs'),lg=E('linearGradient',{id,x1:0,y1:0,x2:0,y2:1});
  lg.appendChild(E('stop',{offset:'0%','stop-color':C.blue,'stop-opacity':.22}));lg.appendChild(E('stop',{offset:'100%','stop-color':C.blue,'stop-opacity':0}));defs.appendChild(lg);s.appendChild(defs);
  s.appendChild(E('path',{d:area,fill:`url(#${id})`,stroke:'none'}));
  const line=E('path',{d,fill:'none',stroke:C.blue,'stroke-width':2.6,'stroke-linecap':'round'});s.appendChild(line);
  const mx=g.x(o.markX),my=g.y(80);
  s.appendChild(E('circle',{cx:mx,cy:my,r:6,fill:C.bg,stroke:C.amber,'stroke-width':2.4}));
  const mt=T(o.markText||'');mt.setAttribute('x',mx+12);mt.setAttribute('y',my-9);mt.setAttribute('fill',C.amber);mt.setAttribute('font-size',11.5);mt.setAttribute('font-weight','600');mt.setAttribute('font-family',FONT);s.appendChild(mt);
  const len=line.getTotalLength?line.getTotalLength():1000;line.style.strokeDasharray=len;line.style.strokeDashoffset=len;
  animateIn(host,()=>{if(window.gsap)window.gsap.to(line,{strokeDashoffset:0,duration:1.3,ease:'power2.out'});});
}

/* ---------- horizontal bars ---------- */
function hbars(host,o){
  const items=o.items,rowH=o.rowH||28,W=o.w||Math.max(340,host.clientWidth||900),H=items.length*rowH+24,m={l:o.ml||170,r:70,t:10,b:14};
  const s=svg(host,W,H,o.aria);
  const vals=items.map(i=>i.value);const minV=Math.min(0,...vals),maxV=Math.max(0,...vals);
  const plotW=W-m.l-m.r,x0=m.l;const zeroFrac=(0-minV)/((maxV-minV)||1);const xZero=x0+zeroFrac*plotW;
  const sx=v=>(v/((maxV-minV)||1))*plotW;
  s.appendChild(E('line',{x1:xZero,y1:m.t,x2:xZero,y2:H-m.b,stroke:C.axis,'stroke-width':1}));
  const rects=[];
  items.forEach((it,i)=>{
    const y=m.t+i*rowH+rowH*0.16,bh=rowH*0.62;
    const x=it.value>=0?xZero:xZero-sx(-it.value),w=Math.abs(sx(it.value));
    const col=it.color||(it.value>=0?C.green:C.red);
    const r=E('rect',{x,y,width:Math.max(1,w),height:bh,fill:col,rx:2,opacity:.9});s.appendChild(r);rects.push(r);
    const lt=T(it.label);lt.setAttribute('x',x0-10);lt.setAttribute('y',y+bh/2+4);lt.setAttribute('text-anchor','end');lt.setAttribute('fill',C.text);lt.setAttribute('font-size',11);lt.setAttribute('font-family',FONT);s.appendChild(lt);
    const vt=T((o.fmt||thousands)(it.value));
    if(it.value>=0){vt.setAttribute('x',x+w+8);vt.setAttribute('text-anchor','start');vt.setAttribute('fill',col);}
    else{vt.setAttribute('x',xZero+8);vt.setAttribute('text-anchor','start');vt.setAttribute('fill',C.textDim);}
    vt.setAttribute('y',y+bh/2+4);vt.setAttribute('font-size',10.5);vt.setAttribute('font-weight','600');vt.setAttribute('font-family',FONT);s.appendChild(vt);
  });
  animateIn(host,()=>{if(window.gsap)window.gsap.from(rects,{scaleX:0,transformOrigin:'50% 50%',duration:.5,stagger:.03,ease:'power2.out'});});
}

window.CHARTS={lineChart,stackedArea,comboChart,groupedBars,scatterChart,waterfall,pareto,hbars,C,thousands};
})();
