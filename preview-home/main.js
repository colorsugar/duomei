(()=>{
// Motion v2: the page is one native document. Scrolling is never driven by script; sections reveal on
// timed CSS transitions when they enter (IntersectionObserver), and the only scroll-linked motion is CSS
// scroll-driven animation (compositor). Script runs per frame only during the loader/intro and one-shot effects.
const $=id=>document.getElementById(id),Q=(s,r=document)=>[...r.querySelectorAll(s)];
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(u,a,b)=>cl((u-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t;
const io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,oc=t=>1-Math.pow(1-t,3),qo=t=>1-Math.pow(1-t,4);
const MOB=innerWidth<innerHeight,RM=matchMedia('(prefers-reduced-motion: reduce)').matches,FINE=matchMedia('(hover:hover) and (pointer:fine)').matches;
document.documentElement.classList.add('mv');
let W=innerWidth,H=innerHeight,DPR=Math.min(2,devicePixelRatio||1);
window.__VH=()=>innerHeight;
const split=el=>{el.innerHTML=[...el.textContent].map((c,i)=>`<span class="ch" style="--i:${i}">${c===' '?'&nbsp;':c}</span>`).join('');return Q('.ch',el)};
const LOG=window.__loadLog={};const T0=performance.now();
// ---------- on-demand loader ----------
function loadImgs(sec,eager=false){Q(`[data-sec="${sec}"] img[data-src],img[data-sec="${sec}"][data-src]`).forEach(im=>{im.loading=eager?'eager':'lazy';im.decoding='async';im.onload=()=>{im.style.opacity=1;const p=im.closest('.ph');if(p)p.classList.remove('ph')};im.src=im.dataset.src;im.removeAttribute('data-src')})}
function track(sec,promises){LOG[sec]={start:Math.round(performance.now()-T0)};Promise.all(promises).then(()=>LOG[sec].end=Math.round(performance.now()-T0))}
const imgP=src=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r(i);i.src=src});
const imgsOf=sec=>Q(`[data-sec="${sec}"] img,img[data-sec="${sec}"]`).map(i=>new Promise(r=>i.complete&&!i.dataset.src?r():i.addEventListener('load',r)));
Q('.yy-bg img').forEach(i=>i.dataset.src=`img/wander-${MOB?'m':'d'}.webp`);
const SECLOAD={
 zaobao:()=>{loadImgs('zaobao',true);return imgsOf('zaobao')},
 xiaoji:()=>{loadImgs('xiaoji',true);return imgsOf('xiaoji')},
 kuaihuo:()=>{const f=new FontFace('BrushK','url(f/brush-kh.woff)');document.fonts.add(f);return[f.load()]},
 guyu:()=>[],xunji:()=>[],huiben:()=>[],skill:()=>[],
 dalu:()=>{loadImgs('dalu');return imgsOf('dalu')},
 yunyou:()=>{loadImgs('yunyou');return imgsOf('yunyou')},
 color:()=>{loadImgs('color');return imgsOf('color')},
 weiyan:()=>{const f=new FontFace('ZMX','url(f/zmx.woff2)');document.fonts.add(f);return[f.load()]},
 foot:()=>Q('[data-bg]').map(e=>{const s=e.dataset.bg;e.removeAttribute('data-bg');return imgP(s).then(()=>e.style.backgroundImage=`url(${s})`)})
};
const done={};
const demand=k=>{if(SECLOAD[k]&&!done[k]){done[k]=1;track(k,SECLOAD[k]())}};
window.__preloadAll=async()=>{for(const k in SECLOAD)demand(k);await new Promise(r=>{const c=()=>Q('img:not([data-src])').every(i=>i.complete)&&Q('[data-bg]').length==0?r():setTimeout(c,80);c()});await document.fonts.ready};

// ---------- build DOM ----------
const SITE='https://duomei.site';
const NOTE_SLUGS=['tea-town-sunset','window-morning-note','duomei-paper-shadow','old-town-overlook','desk-camera-light','guilin-river-tea','note-1782966727392','guilin-matcha-parfait'];
window.__NOTE_SLUGS=NOTE_SLUGS;
const dmNoteData=window.dmNoteData=[{"slug": "guilin-opening", "title": "锅烧，再切薄一点", "summary": "《沿路吃桂林》的序章发了。开头那碗粉，先看上面几片锅烧。", "paragraphs": ["头一版的锅烧切得厚，看着倒是舍得放肉，可哪有这样吃粉的。还是切薄些好，边上留一圈金黄的脆皮，几片搭在一起，底下的圆粉还看得见。", "到了恭城油茶，毛病又反过来了。米花才放那么几粒，数都数得清。拿勺子舀啊，再加上花生、葱花，铺了满满一碗。", "这里截了个开头，刚好吃到油茶。"], "category": "短片", "image": "img/draft/guilin.webp", "video": true, "alt": "《沿路吃桂林》序章片头，几片脆皮锅烧搭在圆粉上", "credit": "《沿路吃桂林》序章 · AI 动画，开头 14.5 秒静音节选", "status": "序章已发布", "date": "", "w": 1280, "h": 720}, {"slug": "chaotian-dankou", "title": "最前面那条蛋扣", "summary": "一盘码得齐齐整整的潮田蛋扣，偏有一条歪了点。", "paragraphs": ["说到灵川，我最爱吃的还是潮田蛋扣。", "单从上头看过去，金黄金黄的一片。把最前面那条稍稍挪开，肉馅就露出来了。再看裹在外头的那层蛋皮，薄薄的一道边。就这么摆吧，别往回推了。"], "category": "桂林", "image": "img/draft/dankou.webp", "alt": "白瓷盘里切成条的潮田蛋扣，最前一条露出肉馅和薄薄的金黄蛋皮", "credit": "画面取自《沿路吃桂林》序章 · AI 动画", "status": "序章已发布", "date": "", "w": 1280, "h": 720}, {"category": "江南古镇", "date": "2026.07.05", "title": "古镇夕照里的一杯茶", "summary": "太阳落到屋檐后面，茶杯、木桌和空白本子忽然都有了慢下来的理由。", "paragraphs": ["太阳落到屋檐后面，茶杯、木桌和空白本子忽然都有了慢下来的理由。"], "image": "img/note0.webp", "w": 560, "h": 420, "alt": "古镇夕照里的一杯茶", "originalSlug": "tea-town-sunset"}, {"category": "房间窗前", "date": "2026.07.04", "title": "窗前的今日小记", "summary": "一扇窗、一页纸、一杯温水，足够把普通的一天重新打开。", "paragraphs": ["一扇窗、一页纸、一杯温水，足够把普通的一天重新打开。"], "image": "img/note1.webp", "w": 560, "h": 420, "alt": "窗前的今日小记", "originalSlug": "window-morning-note"}, {"category": "纸页之间", "date": "2026.07.03", "title": "纸上的多美小记", "summary": "有些日子不需要远行，只要把光影和心事安静地放在一张纸上。", "paragraphs": ["有些日子不需要远行，只要把光影和心事安静地放在一张纸上。"], "image": "img/note2.webp", "w": 560, "h": 420, "alt": "纸上的多美小记", "originalSlug": "duomei-paper-shadow"}, {"category": "老城高处", "date": "2026.07.02", "title": "在城上看见远处", "summary": "近处是瓦檐和木栏，远处是雾里的城市，黄昏把两种生活轻轻放在一起。", "paragraphs": ["近处是瓦檐和木栏，远处是雾里的城市，黄昏把两种生活轻轻放在一起。"], "image": "img/note3.webp", "w": 560, "h": 420, "alt": "在城上看见远处", "originalSlug": "old-town-overlook"}, {"category": "木桌旁", "date": "2026.07.01", "title": "桌边光影和相机", "summary": "相机放在桌角，笔记本摊开，墙上的影子把一个安静午后拉得很长。", "paragraphs": ["相机放在桌角，笔记本摊开，墙上的影子把一个安静午后拉得很长。"], "image": "img/note4.webp", "w": 560, "h": 420, "alt": "桌边光影和相机", "originalSlug": "desk-camera-light"}, {"category": "桂林漓江", "date": "2026.06.30", "title": "漓江边的茶光", "summary": "太阳落在水面上，小船慢慢经过，山影像一封从故乡寄来的信。", "paragraphs": ["太阳落在水面上，小船慢慢经过，山影像一封从故乡寄来的信。"], "image": "img/note5.webp", "w": 560, "h": 420, "alt": "漓江边的茶光", "originalSlug": "guilin-river-tea"}, {"category": "小记", "date": "2026.06.29", "title": "夏日秋荷", "summary": "", "paragraphs": [], "image": "img/note6.webp", "w": 512, "h": 512, "alt": "夏日秋荷", "originalSlug": "note-1782966727392"}, {"category": "桂林河岸", "date": "2026.06.29", "title": "山水边的一口甜", "summary": "抹茶冰淇淋举到山水前，旅行忽然从宏大的风景变成一口具体的甜。", "paragraphs": ["抹茶冰淇淋举到山水前，旅行忽然从宏大的风景变成一口具体的甜。"], "image": "img/note7.webp", "w": 256, "h": 256, "alt": "山水边的一口甜", "originalSlug": "guilin-matcha-parfait"}];
const NOTES=dmNoteData.map(d=>[d.category,d.date||'新稿',d.title,d.summary]);
const cards=NOTES.map((n,i)=>{const d=document.createElement('div');d.className='card';d.style.setProperty('--i',i);d.dataset.cur='阅读';d.innerHTML=`<div class="im ph" data-sec="xiaoji"><img data-src="${dmNoteData[i].image}" alt=""></div><small><span>${n[0]}</span><span>${n[1]}</span></small><h4>${n[2]}</h4><p>${n[3]}</p><a class="card-go" role="button" tabindex="0">阅读全文 →</a>`;const a=d.querySelector('.card-go');a.addEventListener('click',e=>{if(window.__xjDragged){e.preventDefault();e.stopPropagation();return}e.stopPropagation()});$('cards').appendChild(d);return d});
// 小记: a native horizontal scroller with scroll-snap; script only mirrors the position into the dots.
(function setupXJ(){
 const rail=$('cards'),dots=$('cdots'),dotEls=[];let centers=[],cur=-1,raf=0;
 cards.forEach((_,i)=>{const b=document.createElement('b');b.dataset.i=i;dots.appendChild(b);dotEls.push(b)});
 const measure=()=>{centers=cards.map(c=>c.offsetLeft+c.offsetWidth/2)};
 const startOffset=()=>innerWidth>700&&innerHeight>480?centers[0]:rail.clientWidth/2;const nearest=()=>{const c=rail.scrollLeft+startOffset();let best=0,bd=1e9;centers.forEach((x,i)=>{const d=Math.abs(x-c);if(d<bd){bd=d;best=i}});return best};
 const sync=()=>{raf=0;const i=nearest();if(i!==cur){cur=i;dotEls.forEach((b,k)=>b.classList.toggle('on',k===i))}};
 const go=(i,now=false)=>{rail.dataset.pxUser='1';if(!centers.length)measure();i=cl(i,0,cards.length-1);rail.scrollTo({left:centers[i]-startOffset(),behavior:RM||now?'instant':'smooth'})};
 rail.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(sync)},{passive:true});
 addEventListener('resize',()=>{measure();sync()});requestAnimationFrame(()=>{measure();sync()});
 window.__xjGo=go;window.__xjState=()=>({i:cur,x:Math.round(rail.scrollLeft)});
 $('cprev').onclick=()=>go((cur-1+cards.length)%cards.length);$('cnext').onclick=()=>go((cur+1)%cards.length);
 dots.addEventListener('click',e=>{const b=e.target.closest('b');if(b)go(+b.dataset.i)});
 addEventListener('keydown',e=>{if(window.__curSec!=='xiaoji'||document.querySelector('dialog[open]'))return;if(e.key==='ArrowLeft')go(cur-1);if(e.key==='ArrowRight')go(cur+1)});
 // mouse drag-to-scroll; touch and trackpads scroll the rail natively
 let d=null;
 rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button||e.target.closest('button'))return;d={x:e.clientX,s:rail.scrollLeft,m:0,id:e.pointerId}});
 rail.addEventListener('pointermove',e=>{if(!d)return;const dx=e.clientX-d.x;if(!d.m&&Math.abs(dx)>5){d.m=1;rail.classList.add('drag');try{rail.setPointerCapture(d.id)}catch(_){}}if(d.m)rail.scrollLeft=d.s-dx});
 const up=()=>{if(!d)return;window.__xjDragged=!!d.m;if(d.m){rail.classList.remove('drag');go(nearest())}d=null;setTimeout(()=>window.__xjDragged=0,120)};
 rail.addEventListener('pointerup',up);rail.addEventListener('pointercancel',up);
})();
$('tick').textContent=('每日一纸，把世界摊在早餐桌上 ◆ 国际 ◆ 科技 ◆ AI ◆ 日常小事 ◆ 堺与大阪本周值得去的展和祭 ◆ 2026年12月11日 星期五 ◆ ').repeat(4);
['mq0','mq1','mq2'].forEach(id=>$(id).textContent='反正有大把时光 · 来啊，快活啊 · '.repeat(6));
Q('#ovtag .tg').forEach(l=>{l.innerHTML=[...l.textContent].map(c=>`<i>${c}</i>`).join('')});const TAGC=Q('#ovtag i');
const WMS=[];Q('#ovwm span').forEach((s,ci)=>{const tip=s.querySelector('.tip');const sk=[...s.querySelectorAll('.sk')];sk.forEach((el,k)=>{el.style.strokeDasharray='1 1';el.style.strokeDashoffset='1';WMS.push({el,tip,len:el.getTotalLength(),t0:.06+WMS.length*.085+ci*.08,last:k===sk.length-1})})});
const GMS=Q('#ovwm .gm');GMS.forEach(g=>{g.style.opacity='0';g.style.visibility='hidden'});
$('ovwm').classList.remove('ink-live');
const TPET=[0,1,2,3,4].map(k=>{const p=document.createElement('i');p.className='tpet';p.style.setProperty('--k',k);$('ov').querySelector('.sx').append(p);return p});
split($('masth'));split($('hl'));split($('kside'));split($('dh'));Q('.head h2').forEach(split);
{const b=document.createElement('i');b.id='hlbar';$('hl').prepend(b)}
// ---------- 01 早报 · 同源 /zaobao-src 每日自动同步 ----------
(function syncLiveZaobao(){
 const localHost=/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(location.hostname);
 const forceLive=new URLSearchParams(location.search).get('liveZaobao')==='1';
 if(localHost&&!forceLive)return;
 const EN_DAYS=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
 const EN_MONTHS=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
 const fmtDate=raw=>{
  const m=String(raw||'').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  if(!m)return null;
  const y=+m[1],mo=+m[2],d=+m[3],dt=new Date(y,mo-1,d);
  if(Number.isNaN(dt.getTime()))return null;
  return{ov:`${y} · ${String(mo).padStart(2,'0')} · ${String(d).padStart(2,'0')}`,en:`${EN_DAYS[dt.getDay()]}, ${EN_MONTHS[mo-1]} ${d}, ${y}`};
 };
 const trimLede=s=>{
  const t=String(s||'').replace(/\s+/g,' ').trim();
  if(t.length<=88)return t;
  const cut=t.slice(0,88);
  const p=Math.max(cut.lastIndexOf('。'),cut.lastIndexOf('；'));
  return p>=28?cut.slice(0,p+1):cut.replace(/[，、；：,\s]+$/,'')+'…';
 };
 const ac=typeof AbortController!=='undefined'?new AbortController():null;
 const timer=ac?setTimeout(()=>ac.abort(),6000):0;
 fetch('/zaobao-src',ac?{signal:ac.signal}:{credentials:'same-origin'})
  .then(r=>r.ok?r.text():'')
  .then(html=>{
   if(!html)return;
   const doc=new DOMParser().parseFromString(html,'text/html');
   const h1=(doc.querySelector('.page h1,h1')?.textContent||'').replace(/\s+/g,' ').trim();
   const dateStr=(doc.querySelector('.page .date,.date')?.textContent||'').replace(/\s+/g,' ').trim();
   const lede=(doc.querySelector('.page .lede,.lede')?.textContent||'').replace(/\s+/g,' ').trim();
   const items=[...doc.querySelectorAll('article[data-title]')].slice(0,4).map(a=>a.getAttribute('data-title')?.trim()).filter(Boolean);
   if(!h1||!dateStr)return;
   const df=fmtDate(dateStr);
   const ovDate=document.querySelector('#ovk span:first-child');
   if(ovDate&&df)ovDate.textContent=df.ov;
   const dlMid=document.querySelector('#zaobao .dateline span:nth-child(2)');
   if(dlMid)dlMid.textContent=df?`${dateStr} · ${df.en}`:dateStr;
   const hlEl=$('hl');
   if(hlEl){
    hlEl.textContent=h1;
    split(hlEl);
    const bar=document.createElement('i');bar.id='hlbar';hlEl.prepend(bar);
   }
   const leadP=document.querySelector('#zaobao .c2 p');
   if(leadP&&lede)leadP.textContent=trimLede(lede);
   const tk=$('tick');
   if(tk){
    const segs=[dateStr,...items,'每天早上，换一版'];
    tk.textContent=(segs.join(' ◆ ')+' ◆ ').repeat(3);
   }
  })
  .catch(()=>{})
  .finally(()=>{if(timer)clearTimeout(timer)});
})();
Q('.head p').forEach(p=>{p.innerHTML=`<span class="lmi">${p.innerHTML}</span>`;p.classList.add('lm')});
Q('#W span').forEach((s,i)=>{s.style.setProperty('--i',i);s.style.setProperty('--dx',[-1.2,.8,-.4,1.1,-.9,.5][i]);s.style.setProperty('--dy',[.9,-1,1.2,-.8,.6,-1.1][i])});
Q('#dm-menu a').forEach((a,i)=>a.style.setProperty('--i',i));
// reveal targets: elements that rise + fade in, with a stagger, when their section enters
const RV=[['#zaobao','.dateline,.mast .l,.mast .r',.35,.05],['#zaobao','.cols>div',.85,.14],['#xiaoji','#cnav',.7,0],['#kuaihuo','#ksig',1,0],
 ['#xunji','#xbig',.3,0],['#xunji','#xlist .xi',.45,.07],['#xunji','#xfeat',.5,0],['#xunji','#xmore',.8,0],
 ['#huiben','#hbpost .copy,#hbpost .hb-actions',.15,.14],['#color','#cme,.stk',.15,.14],['#color','#cstkh',.6,0],
 ['#weiyan','#whd',.05,0],['#weiyan','#wnav',.5,0],['#skill','#khd',.05,0],['#skill','#kcount',.25,0],['#skill','#klist .kr',.25,.06],
 ['#foot','#FC,#FT,#FL,#FCP',.6,.1],['#guyu','.head .kick',.05,0],['#xiaoji','.head .kick',.05,0],['#xunji','.head .kick',.05,0],['#dalu','.kick,#dp',.25,.1]];
RV.forEach(([s,sel,d0,st])=>Q(sel,$(s.slice(1))).forEach((el,i)=>{el.classList.add('rv');el.style.setProperty('--rd',(d0+i*st).toFixed(2)+'s')}));
Q('#xbar .xs').forEach((x,i)=>x.style.setProperty('--i',i));Q('.xf').forEach(f=>Q('.xr',f).forEach((r,i)=>r.style.setProperty('--i',i)));
Q('.ws').forEach(w=>Q('.wc span',w).forEach((c,j)=>c.style.setProperty('--j',j)));

// ---------- sections: reveal, visibility, active chapter ----------
const ORDER=['ov','zaobao','xiaoji','kuaihuo','guyu','xunji','dalu','yunyou','huiben','color','weiyan','skill','foot'];
const NAME={ov:'总览',zaobao:'早报',xiaoji:'小记',kuaihuo:'快活',guyu:'故语',xunji:'寻迹',dalu:'大陆',yunyou:'云游',huiben:'绘本',color:'Color',weiyan:'微言',skill:'Skill',foot:'多美'};
const DARK={ov:0,zaobao:0,xiaoji:1,kuaihuo:1,guyu:1,xunji:0,dalu:1,yunyou:1,huiben:0,color:0,weiyan:0,skill:1,foot:0};
const KEY=id=>id==='ov'?'hero':id;
const onIn={},onVis={};
const ioIn=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('in');ioIn.unobserve(e.target);const f=onIn[e.target.id||e.target.dataset.in];f&&f()}),{rootMargin:'0px 0px -20% 0px'});
const ioVis=new IntersectionObserver(es=>es.forEach(e=>{e.target.classList.toggle('vis',e.isIntersecting);const f=onVis[e.target.id];f&&f(e.isIntersecting)}),{rootMargin:'8% 0px'});
const ioNear=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){demand(e.target.id);ioNear.unobserve(e.target)}}),{rootMargin:'150% 0px'});
const HN=$('HN'),HC=$('HC'),HUD=$('HUD'),UI=$('UI'),menuLinks=Q('#dm-menu a[data-sec]');let act=null,actDk=null;
const roll=el=>{if(!RM&&el.animate)el.animate([{transform:'translateY(70%)',opacity:0},{transform:'none',opacity:1}],{duration:460,easing:'cubic-bezier(.22,1,.36,1)'})};
function setActive(el){
 const id=el.dataset.k||el.id;const dk=el.dataset.dk!=null?+el.dataset.dk:DARK[id];
 if(id!==act){
  act=id;window.__curSec=KEY(id);HC.toggleAttribute('data-wander',id==='yunyou');
  HN.textContent=String(ORDER.indexOf(id)).padStart(2,'0');HC.textContent=NAME[id];roll(HN);roll(HC);
  menuLinks.forEach(a=>a.classList.toggle('on',a.dataset.sec===(id==='foot'||id==='ov'?'hero':id)));
  HUD.classList.toggle('on',id!=='ov');HUD.classList.toggle('at-foot',id==='foot');HUD.classList.toggle('zb',id==='zaobao');
 }
 if(dk!==actDk){actDk=dk;const col=dk?'#f3ead9':'#2a211b';UI.style.color=col;HUD.style.color=col;HUD.classList.toggle('dk',!!dk)}
}
// During a pinned join, the centre can fall entirely inside an empty runway.
let pinnedChapter=null
window.__pxChapter=(id,throughLens=false)=>{
 if(HUD.classList.contains('through-lens')!==throughLens)HUD.classList.toggle('through-lens',throughLens)

 if(id===pinnedChapter)return
 pinnedChapter=id
 if(id)setActive($(id))
}
const ioAct=new IntersectionObserver(es=>es.forEach(e=>{if(!pinnedChapter&&e.isIntersecting)setActive(e.target)}),{rootMargin:'-50% 0px -50% 0px'});
ORDER.forEach(id=>{const s=$(id);ioVis.observe(s);ioNear.observe(s);if(s.classList.contains('tall'))Q('.pnl',s).forEach(p=>{ioIn.observe(p);ioAct.observe(p)});else{ioIn.observe(s);ioAct.observe(s)}});
ioIn.observe($('dalu'));Q('.dl-p2').forEach(p=>p.dataset.in='dalu-p2');

// guyu / dalu / yunyou carousels live in js/home-embed.js
const daluP2=new IntersectionObserver(es=>es.forEach(e=>$('dalu').classList.toggle('p2on',e.isIntersecting)),{rootMargin:'-35% 0px 0px 0px'});daluP2.observe(Q('.dl-p2')[0]);

// count-ups (one-shot, text only)
const count=(el,to,ms=1100)=>{if(RM||el.closest(".px-settled")){el.textContent=String(to).padStart(el.id==='kcount'?2:1,'0');return}const t0=performance.now();const f=t=>{const k=cl((t-t0)/ms);el.textContent=String(Math.round(to*io(k))).padStart(el.id==='kcount'?2:1,'0');if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
// auto-advancing steppers that only run while their section is on screen; a manual pick holds for two beats
function stepper(n,ms,set,paused=()=>false){let i=-1,t=0,hold=0;const tick=()=>{if(performance.now()>hold&&!paused())set(i=(i+1)%n)};return{start(){if(!t&&!RM)t=setInterval(tick,ms)},stop(){clearInterval(t);t=0},go(k){hold=performance.now()+ms*1.6;set(i=((k%n)+n)%n)},get i(){return i}}}

// 寻迹: five story skeletons
const XI=Q('#xlist .xi'),XS=Q('#xbar .xs'),XF=Q('#xfeat .xf');
const XUN=stepper(5,4600,i=>{XI.forEach((x,k)=>x.classList.toggle('on',k===i));XS.forEach((x,k)=>x.classList.toggle('on',k===i));XF.forEach((x,k)=>x.classList.toggle('cur',k===i))},()=>$('xfeat').classList.contains('tracing'));
onIn.xunji=()=>{count($('xnum'),30);XUN.go(0);XUN.start()};onVis.xunji=v=>v&&$('xunji').classList.contains('in')?XUN.start():XUN.stop();
XI.forEach((x,i)=>x.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!$('xfeat').classList.contains('tracing'))XUN.go(i)}));
XS.forEach((x,i)=>x.addEventListener('click',()=>XUN.go(i)));


// 微言: four pages of a book
const WS=Q('#weiyan .ws'),WD=Q('#wdots i');
function fitPoems(){const bh=$('wbook').offsetHeight,bw=$('wbook').offsetWidth;WS.forEach(w=>{const n=+w.dataset.n,c=+w.dataset.c;const byH=(bh-(MOB?H*.088:H*.14))/(n*1.08);const byW=(bw-(MOB?H*.16:H*.3))/(c*1.42+1.2);w.style.setProperty('--fs',Math.min(byH,byW,H*(MOB?.07:.088))+'px')})}
const WEI=stepper(4,6500,i=>{WS.forEach((w,k)=>{w.style.zIndex=10-k;w.classList.toggle('flip',k<i);w.classList.toggle('cur',k===i)});$('wpg').textContent=`0${i+1} / 04`;WD.forEach((d,k)=>d.classList.toggle('on',k===i))});
onIn.weiyan=()=>{setTimeout(()=>{WEI.go(0);WEI.start()},350)};onVis.weiyan=v=>v&&WEI.i>=0?WEI.start():WEI.stop();
WD.forEach((d,i)=>d.addEventListener('click',()=>WEI.go(i)));
$('wbook').addEventListener('click',e=>{if(!e.target.closest('a'))WEI.go(WEI.i+1)});
// Capture only deliberate horizontal drags. The document owns vertical pans.
function scrub(el,controller,render,finish){
 let start,dx,drag,block
 el.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button||e.target.closest('button,a'))return
  start=e;drag=false;block=false;dx=0
 })
 el.addEventListener('pointermove',e=>{
  if(!start||!e.isPrimary)return
  dx=e.clientX-start.clientX
  if(!drag){
   if(Math.abs(e.clientY-start.clientY)>Math.abs(dx)+6){start=null;return}
   if(Math.abs(dx)<8)return
   el.setPointerCapture(e.pointerId)
   drag=true;controller.stop()
  }
  if(!RM)render(cl(dx/Math.max(1,el.offsetWidth),-1,1))
 })
 function end(e){
  if(e.type==='lostpointercapture'&&e.target!==el)return
  if(!start||!e.isPrimary)return
  if(drag){
   block=true
   const accept=e.type==='pointerup'&&(Math.abs(dx)>el.offsetWidth*.22||Math.abs(dx)>32&&Math.abs(dx)/(e.timeStamp-start.timeStamp)>.4)
   finish(accept?(dx<0?1:-1):0)
   controller.start()
  }
  drag=false;start=null
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,end)
 el.addEventListener('pointerleave',e=>{if(!drag&&e.pointerType==='mouse')start=null})
 el.addEventListener('click',e=>{if(block){block=false;e.preventDefault();e.stopImmediatePropagation()}},true)
}
const book=$('wbook')
let turningPage
scrub(book,WEI,f=>{
 turningPage?.cancel()
 const sheet=WS[Math.max(0,WEI.i)]
 sheet.classList.add('bending')
 sheet.style.transformOrigin=f<0?'0 50%':'100% 50%'
 sheet.style.transform='rotateY('+(-f*138)+'deg)'
 sheet.style.setProperty('--bend',Math.sin(Math.abs(f)*Math.PI)*.45)
 const next=(Math.max(0,WEI.i)+(f<0?1:3))%4
 WS.forEach((w,i)=>w.classList.toggle('underleaf',i===next))
},d=>{
 const sheet=book.querySelector('.bending')
 if(!sheet){WEI.go(Math.max(0,WEI.i)+d);return}
 const end=d?'rotateY('+(d*165)+'deg)':'rotateY(0deg)'
 const anim=turningPage=sheet.animate([{transform:sheet.style.transform},{transform:end}],{duration:320,easing:'ease-out'})
 anim.onfinish=()=>{
  if(turningPage!==anim)return
  book.classList.add('manual')
  sheet.style.transform=sheet.style.transformOrigin=''
  sheet.classList.remove('bending')
  WS.forEach(w=>w.classList.remove('underleaf'))
  WEI.go(Math.max(0,WEI.i)+d)
  void book.offsetWidth
  book.classList.remove('manual')
 }
})
const feature=$('xfeat')
scrub(feature,XUN,f=>{
 feature.style.translate=f*46+'% 0'
 feature.style.rotate=f*9+'deg'
},d=>{
 const before={translate:feature.style.translate||'0 0',rotate:feature.style.rotate||'0deg'}
 feature.style.translate=feature.style.rotate=''
 XUN.go(Math.max(XUN.i,0)+d)
 if(!RM)feature.animate([d?{translate:(-d*30)+'% 0',rotate:(-d*6)+'deg',opacity:.3}:before,{translate:'0 0',rotate:'0deg',opacity:1}],{duration:440,easing:'cubic-bezier(.15,.8,.2,1)'})
})


// Skill: seven processes
const KR=Q('#klist .kr');
const SKL=stepper(7,2600,i=>KR.forEach((r,k)=>r.classList.toggle('on',k===i)));
onIn.skill=()=>{count($('kcount'),7);setTimeout(()=>{SKL.go(0);SKL.start()},600)};onVis.skill=v=>v&&SKL.i>=0?SKL.start():SKL.stop();
KR.forEach((r,i)=>r.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')SKL.go(i)}));

// Color: one ink-and-plum flourish when the page opens
const pcv=$('pcv'),pcx=pcv.getContext('2d'),BLO=Q('#color .blo');
const rnd=s=>{const x=Math.sin(s*127.1)*43758.5453;return x-Math.floor(x)};
const WASH=[[179,38,30],[214,120,118],[236,180,170],[179,38,30],[226,150,140]];
function cx2blob(c,x,y,R,seed){c.beginPath();for(let a=0;a<=72;a++){const th=a/72*Math.PI*2;let n=0;for(let o=1;o<=4;o++)n+=Math.sin(th*(o*2+1)+seed*o*1.3+rnd(seed+o)*6)*(.13/o);const r=R*(1+n);a?c.lineTo(x+Math.cos(th)*r,y+Math.sin(th)*r):c.moveTo(x+Math.cos(th)*r,y+Math.sin(th)*r)}c.closePath()}
function plum(u,bm){const c=pcx;c.setTransform(DPR,0,0,DPR,0,0);c.clearRect(0,0,W,H);
 const tg=bm.map((r,k)=>[r.l+r.w*(k?.5:.3),r.t+r.h*(k?.42:.4),Math.hypot(r.w,r.h)]);
 tg.push([W*(MOB?.78:.52),H*(MOB?.5:.78),H*.5],[W*(MOB?.2:.9),H*(MOB?.62:.2),H*.4]);
 tg.forEach(([x,y,S],k)=>{const L=34.95+k*.16,f=seg(u,L-.55,L),b=seg(u,L,L+1.1);
  if(b>0){const e=oc(b);const fadeK=1-seg(u,L+.55,L+1.25);for(let j=0;j<3;j++){const col=WASH[(k*2+j)%WASH.length];const R=S*(k<3?.5:.32)*e*(.55+j*.17);
    cx2blob(c,x+Math.sin(k*3+j)*S*.05,y+Math.cos(k*2+j)*S*.04,R,k*7.3+j*1.9+b*.6);const al=(k<3?.05:.035)*(1-j*.22)*fadeK;c.fillStyle=`rgba(${col},${al})`;c.fill();c.strokeStyle=`rgba(${col},${al*3})`;c.lineWidth=.8;c.stroke()}}
  if(f>0&&b<.15){const sw=Math.sin(f*7+k)*40*(1-f);const px=x+sw+(1-f)*(k%2?60:-50),py=lerp(-60,y,io(f));const sc=(MOB?.8:1)*(14+k*2)*(1-seg(b,0,.15));c.save();c.translate(px,py);c.rotate(f*5+k);
   for(let p=0;p<5;p++){c.rotate(Math.PI*2/5);c.beginPath();c.ellipse(0,-sc*.55,sc*.42,sc*.5,0,0,7);c.fillStyle=k%2?'rgba(179,38,30,.92)':'rgba(196,52,44,.88)';c.fill()}
   c.beginPath();c.arc(0,0,sc*.18,0,7);c.fillStyle='rgba(243,238,230,.9)';c.fill();c.restore()}})}
onIn.color=()=>{if(RM)return;const sr=$('color').getBoundingClientRect(),bm=BLO.map(b=>{const r=b.getBoundingClientRect();return{w:r.width,h:r.height,l:r.left-sr.left,t:r.top-sr.top}});
 pcv.width=W*DPR;pcv.height=H*DPR;const t0=performance.now();const f=t=>{const s=(t-t0)/1000;plum(34.4+s,bm);if(s<2.7)requestAnimationFrame(f);else{pcx.setTransform(1,0,0,1,0,0);pcx.clearRect(0,0,pcv.width,pcv.height)}};requestAnimationFrame(f)};

// ---------- navigation ----------
let lenis=null;
const yOf=key=>{if(!key||key==='hero')return 0;const el=$(key==='notes'?'xiaoji':key);return el?Math.round(el.getBoundingClientRect().top+scrollY):null};
window.__smoothTo=(y,instant)=>{if(lenis&&!instant)lenis.scrollTo(y,{duration:Math.min(2.2,.9+Math.abs(y-scrollY)/innerHeight*.06)});else{if(lenis)lenis.scrollTo(y,{immediate:true});scrollTo({top:y,behavior:instant||RM?'instant':'smooth'})}};
window.__scrollToSec=(key,behavior='smooth')=>{const y=yOf(key);if(y==null)return;if(window.__onSecJump)window.__onSecJump(key);window.__smoothTo(y,behavior==='instant'||behavior==='auto')};
try{history.scrollRestoration='manual'}catch(_){}
(function bootHash(){
  const raw=location.hash.slice(1);const k=raw?decodeURIComponent(raw):'';
  if(k&&yOf(k)!=null){
    const land=()=>window.__scrollToSec(k,'instant');
    const clear=()=>{if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}};
    requestAnimationFrame(land);
    addEventListener('load',()=>requestAnimationFrame(()=>{land();clear()}),{once:true});
  }else{
    const top=()=>{if(scrollY)scrollTo(0,0)};
    top();
    addEventListener('load',top,{once:true});
    addEventListener('pageshow',e=>{if(e.persisted||!location.hash)top()});
  }
})()
Q('#ovix .ix').forEach(t=>t.addEventListener('click',()=>window.__scrollToSec(t.dataset.go)));
// page transition: an ink curtain rises before leaving for an inner page
const PT=document.createElement('div');PT.id='pt';PT.innerHTML='<b>多美</b>';document.body.appendChild(PT);
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest&&e.target.closest('a[href]');if(!a||(a.target&&a.target!=='_self')||a.hasAttribute('download'))return;
 const u=new URL(a.href,location.href);if(!/^https?:$/.test(u.protocol)||(u.origin!==location.origin&&u.hostname!=='duomei.site'))return;if(u.pathname==='/'||(u.pathname===location.pathname&&u.hash))return;
 e.preventDefault();PT.classList.add('go');setTimeout(()=>location.assign(a.href),RM?0:420)});
addEventListener('pageshow',()=>PT.classList.remove('go'));
// desktop wheel gets inertia; touch scrolling is always the browser's own
if(FINE&&!RM){const s=document.createElement('script');s.src='js/lenis.min.js';s.onload=()=>{if(!window.Lenis)return;lenis=window.__lenis=new window.Lenis({lerp:.1,smoothWheel:true,syncTouch:false,autoRaf:true,prevent:n=>!!(n.closest&&n.closest('[data-lenis-prevent],#modal,#hbfs,#dm-menu,#dm-music-card'))})};document.head.appendChild(s)}
window.__wheelBy=dy=>{if(lenis)lenis.scrollTo(lenis.targetScroll+dy);else scrollBy(0,dy)};
// iframe carousels (故语/大陆/云游): vertical pans forward to the page; horizontal stays with the embed
const embFling={vy:0,y:0,t:0,on:false};let embRaf=0;
function stepEmbFling(now){
 if(!embFling.on){embRaf=0;return}
 if(Math.abs(scrollY-embFling.y)>12){embFling.on=false;embFling.vy=0;embRaf=0;return}
 const dt=Math.min(.05,Math.max(.001,(now-embFling.t)/1000));embFling.t=now;
 const maxS=Math.max(0,document.documentElement.scrollHeight-innerHeight);
 embFling.y+=embFling.vy*dt;embFling.vy*=Math.exp(-2.15*dt);
 if(embFling.y<=0||embFling.y>=maxS||Math.abs(embFling.vy)<12){embFling.y=Math.min(maxS,Math.max(0,embFling.y));embFling.on=false;embFling.vy=0}
 scrollTo(0,Math.round(embFling.y));
 if(embFling.on)embRaf=requestAnimationFrame(stepEmbFling);else embRaf=0;
}
window.__startEmbFling=vy=>{embFling.vy=vy;embFling.y=scrollY;embFling.t=performance.now();embFling.on=true;if(!embRaf)embRaf=requestAnimationFrame(stepEmbFling)};
window.__stopEmbFling=()=>{embFling.on=false;embFling.vy=0;embRaf=0};
addEventListener('touchstart',()=>window.__stopEmbFling(),{passive:true});
addEventListener('wheel',()=>window.__stopEmbFling(),{passive:true});

// ---------- 08 纸上绘本 · fullscreen pop-up book ----------
const HB={f:$('ifH'),ld:0,ready:0,fs:0,savedY:0};
const hbMsg=m=>{const w=HB.f.contentWindow;if(w&&HB.f.src)w.postMessage(m,'*')};
function markHbReady(){HB.ready=1;$('huiben').classList.add('ready');const fs=$('hbfs');fs&&fs.classList.add('ready');const ld=$('hbload');if(ld){ld.style.opacity='0';ld.style.pointerEvents='none';ld.hidden=true}}
addEventListener('message',e=>{const d=e.data||{};if(e.source!==HB.f.contentWindow)return;if(d.sb==='progress'){const ld=$('hbload');if(ld)ld.style.setProperty('--p',(d.v*100).toFixed(0)+'%');if(d.v>=1&&!HB.ready)markHbReady()}});
HB.f.addEventListener('load',()=>{if(HB.f.getAttribute('src'))markHbReady()});
function openHuiben(){if(HB.fs)return;HB.fs=1;HB.savedY=scrollY;const fs=$('hbfs');fs.hidden=false;document.body.classList.add('hb-open');document.body.style.overflow='hidden';lenis&&lenis.stop();
 if(!HB.ld){HB.ld=1;HB.ready=0;fs.classList.remove('ready');const ld=$('hbload');if(ld){ld.hidden=false;ld.style.opacity='';ld.style.pointerEvents=''}HB.f.src='huiben/index.html'+(window.__clock!=null?'?capture':'')}else{if(HB.ready)markHbReady();hbMsg({sb:'pause',v:false})}
 requestAnimationFrame(()=>fs.classList.add('on'))}
function closeHuiben(){if(!HB.fs)return;HB.fs=0;const fs=$('hbfs');fs.classList.remove('on');hbMsg({sb:'pause',v:true});document.body.classList.remove('hb-open');document.body.style.overflow='';lenis&&lenis.start();setTimeout(()=>{if(!HB.fs)fs.hidden=true},320);scrollTo(0,HB.savedY)}
$('hbopen').addEventListener('click',openHuiben);$('hbback').addEventListener('click',closeHuiben);
{const fs=$('hbfs');let sy=null;fs.addEventListener('pointerdown',e=>{if(e.target.closest('#hbback,iframe'))return;sy=e.clientY});fs.addEventListener('pointermove',e=>{if(sy!=null&&e.clientY-sy>72){closeHuiben();sy=null}});fs.addEventListener('pointerup',()=>sy=null);addEventListener('keydown',e=>{if(e.key==='Escape'&&HB.fs)closeHuiben()})}

// ---------- HUD progress + back-to-top (scroll position only; no layout work) ----------
const PG=$('PG'),TT=$('totop'),RING=$('ttp'),SDA=CSS.supports&&CSS.supports('animation-timeline: scroll()');let maxY=1,hudRaf=0,ttOn=null;
const measureMax=()=>{maxY=Math.max(1,document.documentElement.scrollHeight-innerHeight)};
function hudTick(){hudRaf=0;const y=scrollY,p=cl(y/maxY);if(!SDA)PG.style.transform=`scaleX(${p.toFixed(4)})`;RING.style.strokeDashoffset=(113.1*(1-p)).toFixed(1);const on=y>innerHeight*.9;if(on!==ttOn){ttOn=on;TT.classList.toggle('show',on)}}
addEventListener('scroll',()=>{if(!hudRaf)hudRaf=requestAnimationFrame(hudTick)},{passive:true});
TT.addEventListener('click',()=>{window.__stopEmbFling&&window.__stopEmbFling();window.__smoothTo(0)});
{const bar=Q('#HUD .bar')[0];let dn=false;const go=(e,instant)=>{const r=bar.getBoundingClientRect();window.__smoothTo(cl((e.clientX-r.left)/r.width)*maxY,instant)};
 bar.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dn=true;bar.setPointerCapture(e.pointerId);go(e)});
 bar.addEventListener('pointermove',e=>{if(dn)go(e,true)});bar.addEventListener('pointerup',()=>dn=false);bar.addEventListener('pointercancel',()=>dn=false)}

// ---------- desktop cursor + magnetic buttons (event-driven; idle costs nothing) ----------
if(FINE){const C=document.createElement('div');C.id='cur';C.innerHTML='<i></i>';document.body.appendChild(C);let mx=-99,my=-99,x=-99,y=-99,run=0;
 const step=()=>{x+=(mx-x)*.22;y+=(my-y)*.22;C.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;if(Math.abs(mx-x)+Math.abs(my-y)>.3)requestAnimationFrame(step);else run=0};
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;mx=e.clientX;my=e.clientY;if(!run){run=1;requestAnimationFrame(step)}},{passive:true});
 addEventListener('pointerover',e=>{const el=e.target.closest?e.target:null;const tt=el&&el.closest('#totop'),tg=!tt&&el&&el.closest('a,button,.card,.mag,[data-cur],.xi,.kr');C.style.opacity=tt?'0':'';C.classList.toggle('big',!!tg)},{passive:true});
 Q('#ovix .ix,.flinks a,.sk-go,.wy-go,.xj-acts a,.c2 .go,#hbopen,#lcwalk,#totop').forEach(m=>{let r=null;
  m.addEventListener('pointerenter',()=>{r=m.getBoundingClientRect();m.classList.add('magon')});
  m.addEventListener('pointermove',e=>{if(!r)return;m.style.translate=`${((e.clientX-r.left-r.width/2)*.25).toFixed(1)}px ${((e.clientY-r.top-r.height/2)*.3).toFixed(1)}px`});
  m.addEventListener('pointerleave',()=>{r=null;m.classList.remove('magon');m.style.translate=''})})}

// ---------- first-load loader + opening ink intro (time-based, then the loop stops) ----------
const SEEN=(()=>{try{const v=sessionStorage.getItem('dm-seen');sessionStorage.setItem('dm-seen','1');return!!v}catch(_){return false}})();
const LS=SEEN?.45:1;
const HERO=Q('[data-ovbg]').map(e=>e.dataset.ovbg);let prog=0,shown=0,ready=false;const LT=performance.now();
async function heroLoad(){LOG.hero={start:Math.round(performance.now()-T0)};const tot={};let total=0;
 await Promise.all(HERO.map(async src=>{const r=await fetch(src);const len=+r.headers.get('content-length')||40000;total+=len;const rd=r.body.getReader();const parts=[];for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);tot[src]=(tot[src]||0)+value.length;prog=Object.values(tot).reduce((a,b)=>a+b,0)/total*.9}
  const url=URL.createObjectURL(new Blob(parts,{type:'image/webp'}));await imgP(url);Q(`[data-ovbg="${src}"]`).forEach(e=>e.style.backgroundImage=`url(${url})`)}));
 await document.fonts.load('100px BrushH');await document.fonts.load('15px FrL');prog=1;ready=true;LOG.hero.end=Math.round(performance.now()-T0)}
heroLoad();
let loaderDone=false,exitT0=0,OVS=null,introDone=false;
const LTX=$('ltx'),LMETA=$('lmeta'),LBAR=Q('#lbar i')[0],LPCT=$('lpct'),LSPANS=Q('#lmeta .w span'),LOADER=$('loader'),LHALF=Q('#loader .half'),LSVG=LOADER.querySelector('svg');
function loader(now){if(loaderDone)return;const el=(now-LT)/1000/LS;
 shown+=(Math.min(prog,el/1.4)-shown)*(SEEN?.3:.12);const draw=cl(el/1.6);
 LTX.style.strokeDashoffset=3000*(1-io(draw));LTX.style.fill=`rgba(42,33,27,${seg(el,1.1,1.7)})`;
 LSPANS.forEach((s,i)=>{const t=qo(seg(el,.2+i*.08,.7+i*.08));s.style.opacity=t;s.style.transform=`translateY(${(1-t)*14}px)`});
 LBAR.style.width=(shown*100)+'%';LPCT.textContent='LOADING '+Math.round(shown*100)+'%';
 if(ready&&shown>.985&&el>1.7&&!exitT0){exitT0=now;OVS=now+420*LS}
 if(exitT0){const k=(now-exitT0)/LS,tx=io(cl(k/380)),t=io(cl((k-260)/640));LTX.style.fill=`rgba(42,33,27,${1-tx})`;LTX.style.stroke=`rgba(42,33,27,${1-tx})`;LMETA.style.opacity=1-tx;LSVG.style.transform=`translateY(${-tx*18}px)`;
  LOADER.style.background=`rgba(239,231,218,${1-t})`;LHALF.forEach(h=>h.style.opacity=1-t);
  if(t>=1){loaderDone=true;LOADER.style.display='none'}}}
const ovSpans=Q('#ovwm span').map(s=>({el:s,gf:s.querySelector('.gf'),bl:s.querySelector('.bl')}));
const OVI=Q('#ovix .ix'),ovixSc=Q('#ovix .sc')[0],ovixHint=Q('#ovix .m-hint')[0],ovixEl=$('ovix');
const WT=WMS.length?WMS[WMS.length-1].t0+.3:0,INTRO_END=WT+2.6;
if(RM){$('ovwm').classList.add('ink-live');GMS.forEach(g=>{g.style.visibility='visible';g.style.opacity='1'});WMS.forEach(m=>{m.el.style.strokeDashoffset='0';m.tip.style.opacity=0});ovSpans.forEach(s=>{s.gf.style.opacity=1;s.bl.style.opacity=.17});$('ov').classList.add('alive');introDone=true}
function intro(now){
 const rt=OVS==null?0:(window.__clock!=null?+window.__clock:(now-OVS)/1000);
 if(rt>0.01)$('ovwm').classList.add('ink-live');
 WMS.forEach(m=>{const t=cl((rt-m.t0)/.3);if(t>0){const g=m.el.closest('svg')&&m.el.closest('svg').querySelector('.gm');if(g){g.style.visibility='visible';g.style.opacity='1'}}m.el.style.strokeDashoffset=(1-qo(t)).toFixed(4);if(t>0&&t<1){const L=m.len*qo(t),p=m.el.getPointAtLength(L);m.tip.setAttribute('cx',p.x.toFixed(1));m.tip.setAttribute('cy',p.y.toFixed(1));m.tip.style.opacity=(.9*Math.sin(Math.PI*t)).toFixed(3);m.tip.setAttribute('r',(52-26*t).toFixed(1))}else if(t>=1)m.tip.style.opacity=0});
 const fill=oc(cl((rt-WT+.15)/.5));
 ovSpans.forEach(s=>{s.gf.style.opacity=fill.toFixed(3);s.bl.style.opacity=(fill*.17).toFixed(3)});
 const sr=cl((rt-WT-.1)/.42),ssc=sr<.62?lerp(2.6,.9,io(sr/.62)):lerp(.9,1,oc((sr-.62)/.38));
 $('ovseal').style.opacity=cl(sr*4);$('ovseal').style.transform=`scale(${ssc}) rotate(${-4-(1-sr)*10}deg)`;
 const rg=cl((rt-WT-.37)/.8);$('ovring').style.opacity=rg>0&&rg<1?(1-rg)*.6:0;$('ovring').style.transform=`scale(${1+oc(rg)*1.3}) rotate(-4deg)`;
 const ir=oc(cl(rt/1.6));$('ovimg').style.opacity=ir;$('ovimg').style.transform=`scale(${1.07-.07*ir})`;
 TAGC.forEach((c,i)=>{const t=cl((rt-WT-.15-i*.12)/.55),e=oc(t);c.style.opacity=cl(t*2.5);c.style.transform=t<1?`translate3d(0,${((1-e)*-10).toFixed(2)}px,0) scale(${(1+(1-e)*.35).toFixed(3)})`:'none'});
 [['ovk',.55],['ovtag',.75],['ovcap',.9]].forEach(([id,d])=>{const r=oc(cl((rt-d)/.8));$(id).style.opacity=r;$(id).style.transform=r<1?`translate3d(0,${(1-r)*12}px,0)`:'none'});
 OVI.forEach((x,i)=>{const r=oc(cl((rt-1.0-i*.05)/.7));x.style.opacity=r;x.style.transform=r<1?`translate3d(0,${(1-r)*10}px,0)`:'none'});
 if(ovixSc)ovixSc.style.opacity=cl((rt-1.6)/.6);if(ovixHint)ovixHint.style.opacity=cl((rt-1.1)/.6);
 if(ovixEl)ovixEl.style.borderTopColor=`rgba(28,25,22,${.16*cl((rt-.9)/.6)})`;
 if(rt>=INTRO_END){introDone=true;$('ov').classList.add('alive')}
}
function layout(){W=innerWidth;H=innerHeight;DPR=Math.min(2,devicePixelRatio||1);fitPoems();measureMax();hudTick()}
let lastW=innerWidth;addEventListener('resize',()=>{if(Math.abs(innerWidth-lastW)<2&&MOB){measureMax();return}lastW=innerWidth;layout()});
layout();addEventListener('load',measureMax);
function loop(now){loader(now);if(!introDone)intro(now);if(!loaderDone||!introDone)requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__render=()=>{intro(performance.now())};window.__loaderIsDone=()=>loaderDone;
})();
