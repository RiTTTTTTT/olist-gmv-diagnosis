/* =========================================================
   app.js — page orchestration (pbix-aligned charts)
   ========================================================= */
(function(){
const S=window.OLIST, C=window.CHARTS, g=window.gsap;
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const STATIC=/[?&]static\b/.test(location.search);
window.__STATIC=STATIC;
const fmt=C.thousands;
const P=C.C.palette;

if(g && window.ScrollTrigger) g.registerPlugin(window.ScrollTrigger);

const tip=document.getElementById('tip');
window.tipShow=(x,y,html)=>{tip.innerHTML=html;tip.style.left=x+'px';tip.style.top=y+'px';tip.style.opacity=1;};
window.tipHide=()=>{tip.style.opacity=0;};
window.addEventListener('error',()=>{document.querySelectorAll('.reveal').forEach(e=>e.style.opacity=1);});

/* SQL highlight */
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
const KW=/(--[^\n]*)|('(?:[^']|'')*')|\b(SELECT|FROM|WHERE|GROUP|ORDER|BY|HAVING|LIMIT|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AS|AND|OR|NOT|IN|IS|NULL|WITH|CASE|WHEN|THEN|ELSE|END|OVER|PARTITION|ROWS|BETWEEN|UNBOUNDED|PRECEDING|CURRENT|ROW|DISTINCT|DESC|ASC|CAST|DECIMAL|UNION|ALL|DISTINCT)\b|\b(SUM|COUNT|AVG|MIN|MAX|ROUND|DATE_FORMAT|STR_TO_DATE|DATEDIFF|ROW_NUMBER|PERCENT_RANK|LAG|LEAD|SUBSTRING_INDEX|GROUP_CONCAT|CONCAT|COALESCE|IFNULL)\b(?=\s*\()|\b(\d+(?:\.\d+)?)\b/g;
document.querySelectorAll('pre.sql').forEach(pre=>{
  const raw=pre.textContent;let out='',last=0,m;KW.lastIndex=0;
  while((m=KW.exec(raw))){out+=esc(raw.slice(last,m.index));const t=m[0];let cls='';
    if(m[1])cls='k-com';else if(m[2])cls='k-str';else if(m[3])cls='k-sql';else if(m[4])cls='k-fn';else if(m[5])cls='k-num';
    out+=cls?`<span class="${cls}">${esc(t)}</span>`:esc(t);last=m.index+t.length;}
  out+=esc(raw.slice(last));pre.innerHTML=out;
});

/* copy */
document.querySelectorAll('.code').forEach(box=>{const btn=box.querySelector('.copy-btn');if(!btn)return;
  btn.addEventListener('click',()=>{const t=box.querySelector('pre').innerText;
    navigator.clipboard?.writeText(t).then(()=>{btn.textContent='已复制';setTimeout(()=>btn.textContent='复制',1400);}).catch(()=>{});});});

/* progress + nav */
const prog=document.querySelector('.progress');const links=[...document.querySelectorAll('.nav-links a')];
const secs=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
function onScroll(){const h=document.documentElement;const p=h.scrollTop/(h.scrollHeight-h.clientHeight||1);if(prog)prog.style.width=(p*100)+'%';}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){links.forEach(l=>l.classList.toggle('active',l.getAttribute('href')==='#'+e.target.id));}});},{rootMargin:'-45% 0px -50% 0px'});secs.forEach(s=>io.observe(s));}

function reveal(){const els=[...document.querySelectorAll('.reveal')];
  if(reduce||STATIC||!g){els.forEach(e=>e.style.opacity=1);return;}
  if(window.ScrollTrigger){window.ScrollTrigger.batch('.reveal',{start:'top 88%',once:true,onEnter:b=>g.to(b,{opacity:1,y:0,duration:.6,stagger:.06,ease:'power2.out',overwrite:true})});g.set(els,{y:18});}
  else els.forEach(e=>e.style.opacity=1);}
function counter(el,to,dec,suffix){if(reduce||STATIC||!g){el.textContent=to.toLocaleString('en-US',{maximumFractionDigits:dec||0})+(suffix||'');return;}
  const o={v:0};const st=window.ScrollTrigger?{scrollTrigger:{trigger:el,start:'top 92%',once:true}}:{};
  g.to(o,{v:to,duration:1.3,ease:'power2.out',...st,onUpdate(){el.textContent=o.v.toLocaleString('en-US',{maximumFractionDigits:dec||0})+(suffix||'');}});}
function legend(id,items){const host=document.getElementById(id);if(!host)return;const d=document.createElement('div');d.className='legend';
  d.innerHTML=items.map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('');host.insertAdjacentElement('afterend',d);}
const $=id=>document.getElementById(id);

/* ================= BUILD ================= */
try{
const M=S.monthly;
const B=S.bands;
const D=S.diag;

/* ---- 4.1 ---- */
C.lineChart($('chart-gmv'),{labels:M.labels,h:320,every:2,tip:true,tipFmt:fmt,yFmt:fmt,
  series:[{name:'GMV (R$)',color:C.C.blue,values:M.gmv,area:true}],
  bands:[{from:M.labels.indexOf('2018-07'),to:M.labels.indexOf('2018-08'),color:C.C.amber,opacity:.12,label:'2018·7–8'}],
  aria:'月度GMV折线图'});
C.comboChart($('chart-aov-orders'),{labels:M.labels,h:320,every:2,tip:true,yFmtL:fmt,yFmtR:v=>v.toFixed(0),
  bars:{name:'订单量',color:C.C.blue,values:M.orders},line:{name:'客单价(R$)',color:C.C.amber,values:M.aov},
  aria:'客单价与订单量组合图'});
legend('chart-aov-orders',[[C.C.blue,'订单量（柱）'],[C.C.amber,'客单价（线）']]);

/* ---- 4.2 ---- */
C.lineChart($('chart-unit'),{labels:M.labels,h:290,every:3,tip:true,tipFmt:v=>'R$ '+v.toFixed(1),yFmt:v=>'R$'+v,
  series:[{name:'件单价',color:C.C.amber,values:M.unit,area:true}],
  bands:[{from:M.labels.indexOf('2018-07'),to:M.labels.indexOf('2018-08'),color:C.C.amber,opacity:.12}],
  aria:'件单价走势'});
C.stackedArea($('chart-band-stack'),{labels:B.labels,h:290,every:3,tip:true,
  series:[{name:'高价 ≥R$120',color:C.C.violet,values:B.high},{name:'中价 R$49–120',color:C.C.blue,values:B.mid},{name:'低价 ≤R$49',color:C.C.cyan,values:B.low}],
  aria:'价格带销量结构'});
legend('chart-band-stack',[[C.C.violet,'高价 ≥R$120'],[C.C.blue,'中价 R$49–120'],[C.C.cyan,'低价 ≤R$49']]);

const bs=S.bandStreams;
function ribbon(id,data,colors,name){C.stackedArea($(id),{labels:data.labels,h:210,every:2,tip:true,series:data.series.map((s,i)=>({name:s.name,color:colors[i%colors.length],values:s.values})),aria:name});}
ribbon('ribbon-high',bs.high,['#1e3a8a','#2563eb','#60a5fa','#bfdbfe'],'高价品产品销量');
ribbon('ribbon-mid',bs.mid,['#9a5b00','#d97706','#fbbf24'],'中价品产品销量');
ribbon('ribbon-low',bs.low,['#0e7490','#0891b2','#67e8f9'],'低价品产品销量');
legend('ribbon-high',bs.high.series.map((s,i)=>[['#1e3a8a','#2563eb','#60a5fa','#bfdbfe'][i],'R$'+s.name]));
legend('ribbon-mid',bs.mid.series.map((s,i)=>[['#9a5b00','#d97706','#fbbf24'][i],'R$'+s.name]));
legend('ribbon-low',bs.low.series.map((s,i)=>[['#0e7490','#0891b2','#67e8f9'][i],'R$'+s.name]));

/* ---- 4.3 ---- */
C.stackedArea($('chart-top10cat'),{labels:S.cat_monthly.labels,h:300,every:1,tip:true,
  series:S.cat_monthly.series.map((s,i)=>({name:s.name.replace(/_/g,' '),color:P[i%P.length],values:s.values})),
  aria:'Top10品类GMV'});
legend('chart-top10cat',S.cat_monthly.series.map((s,i)=>[P[i%P.length],s.name.replace(/_/g,' ')]));

C.scatterChart($('scatter-jul'),{points:S.scatter.jul,h:330,xLabel:'件单价（R$）',yLabel:'GMV（R$）',
  xFmt:v=>'R$'+v,yFmt:v=>fmt(v),aria:'7月品类 件单价 vs GMV'});
C.scatterChart($('scatter-aug'),{points:S.scatter.aug,h:330,xLabel:'件单价（R$）',yLabel:'GMV（R$）',
  xFmt:v=>'R$'+v,yFmt:v=>fmt(v),aria:'8月品类 件单价 vs GMV'});

(function(){
  const st=S.cat_waterfall.steps,startV=st[0].value,endV=st[st.length-1].value;
  let run=startV,lo=Math.min(startV,endV),hi=Math.max(startV,endV);
  st.slice(1,-1).forEach(s=>{run+=s.value;lo=Math.min(lo,run);hi=Math.max(hi,run);});
  C.waterfall($('chart-catwaterfall'),{steps:st,h:360,yMin:Math.round(lo-12000),yMax:Math.round(hi+12000),aria:'品类GMV变化瀑布图'});
})();

/* ---- 4.4 ---- */
C.groupedBars($('chart-avgprice'),{labels:D.rel.labels,h:280,every:2,tip:true,yFmt:v=>'R$'+v,
  series:[{name:'rel 均价',color:C.C.blue,values:D.rel.price},{name:'fer 均价',color:C.C.amber,values:D.fer.price}],
  aria:'rel/fer 平均售价'});
legend('chart-avgprice',[[C.C.blue,'rel 均价'],[C.C.amber,'fer 均价']]);
C.lineChart($('chart-orders'),{labels:D.rel.labels,h:280,every:2,tip:true,yFmt:fmt,
  series:[{name:'rel 订单',color:C.C.blue,values:D.rel.orders},{name:'fer 订单',color:C.C.amber,values:D.fer.orders}],
  aria:'rel/fer 订单量'});
legend('chart-orders',[[C.C.blue,'rel 订单'],[C.C.amber,'fer 订单']]);
C.lineChart($('chart-freight'),{labels:D.rel.labels,h:280,every:2,tip:true,tipFmt:v=>'R$ '+v.toFixed(2),yFmt:v=>'R$'+v,
  series:[{name:'rel 运费',color:C.C.blue,values:D.rel.freight},{name:'fer 运费',color:C.C.amber,values:D.fer.freight}],
  aria:'rel/fer 平均运费'});
legend('chart-freight',[[C.C.blue,'rel 运费'],[C.C.amber,'fer 运费']]);
function streamSeries(data){
  const ss=[...data.series].sort((a,b)=>(a.name==='其他单品'?-1:b.name==='其他单品'?1:0));
  return ss.map((s,i)=>({name:s.name,color:s.name==='其他单品'?'#c7d2e5':P[i%P.length],values:s.values}));
}
function prodStream(id,data,name){C.stackedArea($(id),{labels:data.labels,h:250,every:2,tip:true,series:streamSeries(data),aria:name});}
prodStream('ribbon-rel',S.relfer_products.rel,'rel订单量变化');
prodStream('ribbon-fer',S.relfer_products.fer,'fer订单量变化');
legend('ribbon-rel',streamSeries(S.relfer_products.rel).map(s=>[s.color,s.name]));
legend('ribbon-fer',streamSeries(S.relfer_products.fer).map(s=>[s.color,s.name]));

const skuBody=$('sku-body');
if(skuBody){const rows=[];['rel','fer'].forEach(k=>{S.sku[k].forEach(s=>{const pct=s.jul?Math.round((s.aug-s.jul)/s.jul*100):0;
  rows.push(`<tr><td><span class="pill ${k==='rel'?'blue':'amber'}">${k}</span></td><td class="mono">${s.id.slice(0,10)}…</td><td class="mono">${s.jul}</td><td class="mono">${s.aug}</td><td class="mono ${s.aug<=1?'neg':'neg'}">${s.jul?((pct>0?'+':'')+pct+'%'):'—'}</td></tr>`);});});
  skuBody.innerHTML=rows.join('');}

/* ---- 4.6 ---- */
const U=S.user_type;
C.stackedArea($('chart-usertype'),{labels:U.labels,h:290,every:3,tip:true,
  series:[{name:'新用户',color:C.C.blue,values:U.new},{name:'老用户',color:C.C.amber,values:U.old},{name:'回流用户',color:C.C.green,values:U.return}],
  aria:'用户类型结构'});
legend('chart-usertype',[[C.C.blue,'新用户'],[C.C.amber,'老用户'],[C.C.green,'回流用户']]);
C.lineChart($('chart-repurchase'),{labels:S.repurchase.dist.map(d=>String(d.times)),h:290,every:1,tip:true,yLog:true,yFmt:fmt,tipFmt:fmt,
  series:[{name:'用户数',color:C.C.blue,values:S.repurchase.dist.map(d=>d.users)}],aria:'复购下单次数分布'});
C.stackedArea($('chart-states'),{labels:S.state_month.labels,h:290,every:1,tip:true,
  series:S.state_month.series.map((s,i)=>({name:s.name,color:P[i%P.length],values:s.values})),aria:'各州GMV结构'});
legend('chart-states',S.state_month.series.map((s,i)=>[P[i%P.length],s.name]));

/* ---- 4.7 ---- */
C.lineChart($('chart-seller-count'),{labels:S.seller_type.labels,h:280,every:3,tip:true,yMin:0,yFmt:fmt,
  series:[{name:'新卖家',color:C.C.amber,values:S.seller_type.count.new},{name:'不活跃卖家',color:C.C.muted,values:S.seller_type.count.inactive}],
  aria:'商家数(按活跃度)'});
legend('chart-seller-count',[[C.C.amber,'新卖家'],[C.C.muted,'不活跃卖家']]);
C.stackedArea($('chart-seller-gmv'),{labels:S.seller_type.labels,h:290,every:3,tip:true,
  series:[{name:'不活跃卖家',color:C.C.muted,values:S.seller_type.gmv.inactive},{name:'新卖家',color:C.C.amber,values:S.seller_type.gmv.new}],
  aria:'商家GMV(按活跃度)'});
legend('chart-seller-gmv',[[C.C.muted,'不活跃卖家'],[C.C.amber,'新卖家']]);
C.lineChart($('chart-top-sellers'),{labels:S.top_sellers.labels,h:300,every:3,tip:true,yMin:0,yFmt:fmt,
  series:S.top_sellers.series.map((s,i)=>({name:s.name,color:P[i%P.length],values:s.values,dots:false,width:1.7,opacity:.85})),
  aria:'Top10商家GMV'});
legend('chart-top-sellers',S.top_sellers.series.map((s,i)=>[P[i%P.length],s.name]));
C.pareto($('chart-pareto'),{curve:S.pareto.curve,markX:S.pareto.share_for_80,markText:`前 ${S.pareto.share_for_80}% 商家 → 80% GMV`,aria:'商家GMV帕累托'});

/* ---- 4.8 ---- */
C.lineChart($('chart-delivery'),{labels:S.delivery.labels,h:290,every:3,tip:true,tipFmt:v=>v+' 天',yFmt:v=>v+'d',
  series:[{name:'预期送达',color:C.C.amber,values:S.delivery.expected,dash:true,dots:false},{name:'实际送达',color:C.C.blue,values:S.delivery.actual,area:true}],
  aria:'预期vs实际送达耗时'});
legend('chart-delivery',[[C.C.blue,'实际送达'],[C.C.amber,'预期送达']]);
C.lineChart($('chart-scorelate'),{labels:S.score_late_month.labels,h:290,every:2,tip:true,tipFmt:v=>v+'%',yMin:0,yFmt:v=>v+'%',
  series:S.score_late_month.series.map((s,i)=>({name:s.name,color:['#dc2626','#f97316','#d97706','#0d9488','#059669'][i],values:s.values})),
  aria:'评论分数vs超时率'});
legend('chart-scorelate',S.score_late_month.series.map((s,i)=>[['#dc2626','#f97316','#d97706','#0d9488','#059669'][i],s.name]));

}catch(e){console.error('chart build failed',e);}

document.querySelectorAll('[data-count]').forEach(el=>{const to=+el.getAttribute('data-count'),dec=+(el.getAttribute('data-dec')||0),suf=el.getAttribute('data-suffix')||'';counter(el,to,dec,suf);});
reveal();
if(window.ScrollTrigger)setTimeout(()=>window.ScrollTrigger.refresh(),600);
window.addEventListener('load',()=>{if(window.ScrollTrigger)window.ScrollTrigger.refresh();});
})();
