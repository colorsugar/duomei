
// Bound only to one surface. Touch Events handle touch on WebKit; Pointer
// Events handle mouse/pen. Do not cancel the browser's vertical gesture.
window.dmHorizontal=function(el,onMove,onEnd,skip=()=>false,touchOnly=false){
 let hand=null,block=0
 const track=(id,x,y,t)=>{hand={id,x,y,t,dx:0,axis:0};block=0}
 function update(x,y,e){
   if(!hand)return
   const dx=x-hand.x,dy=y-hand.y,a=Math.abs(dx),b=Math.abs(dy)
   if(!hand.axis){
     if(Math.max(a,b)<7)return
     if(a<=b*1.18){hand=null;return}
     hand.axis=1
   }
   if(e&&e.cancelable)e.preventDefault()
   hand.dx=dx;onMove(dx)
 }
 function finish(cancel,t){
   const h=hand;hand=null
   if(!h?.axis)return
   block=performance.now()+400
   const dist=Math.abs(h.dx),velocity=dist/Math.max(1,t-h.t)
   onEnd(h.dx,!cancel&&(dist>=Math.min(58,Math.max(36,el.clientWidth*.15))||dist>24&&velocity>.31))
 }
 const opts={passive:true}
 el.addEventListener('touchstart',e=>{
   if(e.touches.length!==1||skip(e.target)){finish(true,e.timeStamp);return}
   const a=e.touches[0];track(a.identifier,a.clientX,a.clientY,e.timeStamp)
 },opts)
 el.addEventListener('touchmove',e=>{
   if(!hand)return
   const a=e.touches[0]
   if(e.touches.length!==1||a.identifier!==hand.id){finish(true,e.timeStamp);return}
   update(a.clientX,a.clientY,e)
 },{passive:false})
 el.addEventListener('touchend',e=>{
   if(!hand)return
   const a=e.changedTouches[0];if(!a||a.identifier!==hand.id)return
   if(!hand.axis&&Math.abs(a.clientX-hand.x)>23)update(a.clientX,a.clientY,null)
   finish(false,e.timeStamp)
 },opts)
 el.addEventListener('touchcancel',e=>finish(true,e.timeStamp),opts)
 el.addEventListener('pointerdown',e=>{
   if(touchOnly&&e.pointerType!=='touch'||e.pointerType==='touch'&&'ontouchstart' in window||e.button||!e.isPrimary||skip(e.target))return
   track(e.pointerId,e.clientX,e.clientY,e.timeStamp)
 })
 el.addEventListener('pointermove',e=>{
   if(!hand||e.pointerType==='touch'&&'ontouchstart'in window||hand.id!==e.pointerId)return
   update(e.clientX,e.clientY,e)
   if(hand?.axis&&!el.hasPointerCapture(e.pointerId))try{el.setPointerCapture(e.pointerId)}catch{}
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{
   if(!hand||e.pointerType==='touch'&&'ontouchstart'in window||hand.id!==e.pointerId||type==='lostpointercapture'&&e.target!==el)return
   finish(type!=='pointerup',e.timeStamp)
 })
 el.addEventListener('click',e=>{
   if(e.detail>0&&performance.now()<block){e.stopImmediatePropagation();e.preventDefault()}
   block=0
 },true)
}


;(() => {
  const $ = s => document.querySelector(s)
  const scene = $('.px-ov-scene'), frame = $('#ovimg')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const views = [
    ['江南 · 园林一隅','t/jn'],
    ['桂林 · 日月双塔','gl2-bg-d'],
    ['弦海 · 艾维诺尔','car/aivernor-panorama']
  ]
  scene.insertAdjacentHTML('beforeend', `
    <canvas class="land-air" aria-hidden="true"></canvas>
    <button id="atlasOpen" aria-label="打开全卷目录" aria-haspopup="dialog"><svg viewBox="0 0 24 22" aria-hidden="true"><path d="M1 3Q7 1 12 5Q17 1 23 3V19Q17 17 12 21Q7 17 1 19Z M12 5V21"/></svg><span><span class="folio-all">全卷</span>目录</span></button>
    <div class="land-tools"><strong aria-live="polite"></strong>
    <button aria-label="上一景"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button><button aria-label="下一景"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12H20M13 5l7 7-7 7"/></svg></button></div>`)
  const label = $('.land-tools strong')
  let current=0,busy=false,dir=0,preview,origin,progress=0
  const clamp=x=>Math.min(1,Math.max(0,x))
  const slides=views.map((v,i)=>{
    const im=new Image()
    im.alt=''
    im.dataset.view=String(i)
    im.src='img/'+(i===1&&innerWidth<innerHeight?'gl2-bg-m':v[1])+'.webp'
    return im
  })
  function caption(){
    const stops=views.map((_,i)=>'<i class="'+(i===current?'seen':'')+'"></i>').join('')
    label.innerHTML='<small aria-hidden="true">'+stops+'</small>'+views[current][0]
    label.setAttribute('aria-label','第'+(current+1)+'景，共三景。'+views[current][0])
    for(const [i,button] of [...document.querySelectorAll('.land-tools button')].entries()){
      const target=views[(current+(i?1:2))%3][0]
      button.setAttribute('aria-label',(i?'下一景，':'上一景，')+target)
      button.title=target
    }
  }
  caption()
  function reveal(d,p){
    const n=(current+3+d)%3
    if(d!==dir){
      preview?.remove()
      dir=d
      preview=slides[n]
      frame.append(preview)
    }
    progress=p
    const edge=(d>0?1-p:p)*100
    const tilt=5*Math.sin(p*Math.PI)
    const side=d>0?100:0
    preview.style.clipPath='polygon('+side+'% 0,'+(edge+tilt)+'% 0,'+(edge-tilt)+'% 100%,'+side+'% 100%)'
    preview.style.transform='scale('+(1+.14*(1-p))+')'
    const night=current===1?1-p:n===1?p:0
    $('#ov').style.setProperty('--moon',night)
    $('#ov').classList.toggle('night',night>.5)
    $('#ovwm').style.transform='translateX('+(-d*tilt*5)+'px)'
  }
  async function finish(commit){
    if(!dir||busy)return
    busy=true
    if(!preview.naturalWidth){try{await preview.decode()}catch{if(!preview?.naturalWidth)commit=false}}
    const from=progress,target=commit?1:0,t0=performance.now()
    function step(t){
      const u=reduced.matches?1:clamp((t-t0)/(160+196*Math.abs(from-target)))
      reveal(dir,from+(target-from)*(1-(1-u)**3))
      if(u<1)return requestAnimationFrame(step)
      preview.removeAttribute('style')
      if(commit){
        current=(current+dir+3)%3
        frame.replaceChildren(preview)
        caption()
      }else preview.remove()
      preview=null;dir=0;busy=false
    }
    requestAnimationFrame(step)
  }
  function change(d){
    if(!busy&&!dir&&!origin){reveal(d,0);finish(true)}
  }
  $('.land-tools button').onclick=()=>change(-1)
  $('.land-tools button:last-child').onclick=()=>change(1)

  const canDrag=t=>busy||!!t.closest('button,a,input,dialog,video,[data-go]')
  dmHorizontal(scene,dx=>{
    if(!busy&&!reduced.matches)reveal(dx<0?1:-1,clamp(Math.abs(dx)/Math.max(210,innerWidth*.73)))
  },(dx,commit)=>{
    if(busy)return
    if(dir)finish(commit)
    else if(commit)change(dx<0?1:-1)
  },canDrag)
  scene.addEventListener('dragstart',e=>e.preventDefault())
  scene.addEventListener('click',e=>{
    if(canDrag(e.target)||reduced.matches||dir)return
    wind=80
    const box=scene.getBoundingClientRect()
    for(let j=0;j<3;j++){
      const ring=document.createElement('i')
      ring.className='ripple'
      ring.style.left=(e.clientX-box.left)+'px'
      ring.style.top=(e.clientY-box.top)+'px'
      scene.append(ring)
      ring.animate([{transform:'translate(-50%,-50%) scale(.04)',opacity:1},{transform:'translate(-50%,-50%) scale(1)',opacity:0}],{duration:1360,delay:j*170,fill:'both',easing:'ease-out'}).finished.then(()=>ring.remove())
    }
  })

  const lake=document.createElement('canvas')
  lake.className='lake'
  function reflect(t){
    const im=slides[1]
    if(current!==1||dir||!im.naturalWidth){lake.remove();return}
    const w=frame.clientWidth,h=frame.clientHeight
    const k=Math.max(w/im.naturalWidth,h/im.naturalHeight)
    const ox=(w-im.naturalWidth*k)*.68,oy=(h-im.naturalHeight*k)/2
    const top=Math.max(0,oy+im.naturalHeight*k*.695)
    if(top>=h){lake.remove();return}
    if(!lake.isConnected)frame.append(lake)
    lake.style.top=top+'px'
    lake.style.height=h-top+'px'
    const width=Math.min(900,w),height=Math.ceil((h-top)*width/w)
    if(lake.width!==width||lake.height!==height){lake.width=width;lake.height=height}
    const paint=lake.getContext('2d'),u=w/width/k
    for(let y=0;y<height;y+=2){
      const shift=(Math.sin(y*.28+t*.0026)+Math.cos(y*.139-t*.0017)*1.5)*(1+y/height*2)
      paint.drawImage(im,-ox/k+shift,(top-oy)/k+y*u,width*u,2*u,0,y,width,2)
    }
  }
  const chapters = [
    ['Morning','zb','大阪与堺，和今天的世界'],
    ['Notes','draft/guilin','沿着旅途，重读那一天'],
    ['Joy','L-xiaoyuan','来啊，快活啊'],
    ['Books','book1','旧日书页里的六段故事'],
    ['Traces','t/xiaoji','把日常琐事写进西幻世界'],
    ['Realms','car/aivernor-panorama','走进弦海大陆与七国'],
    ['Wander','L-guilin','从桂林出发，沿水而行'],
    ['Stories','bd-xiangbi','翻开画里的故事'],
    ['Colors','note2','关于我与多美'],
    ['Words','note4','读几句微言'],
    ['Skill','t/zaobao','走过的流程与方法']
  ]
  const dialog=document.createElement('dialog')
  dialog.id='volumes'
  dialog.setAttribute('aria-label','全卷目录')
  dialog.setAttribute('data-lenis-prevent','')
  dialog.innerHTML='<figure><img alt=""><figcaption></figcaption></figure><article><header>全卷目录<button aria-label="关闭目录">×</button></header><nav></nav></article>'
  document.body.append(dialog)
  const cover=$('#volumes img'), summary=$('#volumes figcaption')
  let selected=-1
  const links=[...document.querySelectorAll('#ovix .ix')]
  const rail=$('#HUD .bar')
  const reel=document.createElement('div')
  reel.id='dm-reel'
  reel.hidden=true
  reel.innerHTML='<div></div><strong></strong>'
  document.body.append(reel)
  links.forEach((link,i)=>{
    const tile=new Image()
    tile.alt=''
    tile.loading='lazy'
    tile.src=(i===7?'huiben/img/':'img/')+chapters[i][1]+'.webp'
    reel.firstChild.append(tile)
  })
  let scrubbing=null,choice=-1
  function scan(e){
    if(e.pointerId!==scrubbing)return
    const rect=rail.getBoundingClientRect()
    const i=Math.min(10,Math.floor(clamp((e.clientX-rect.left)/rect.width)*11))
    reel.hidden=Math.abs(e.clientY-rect.top)>100
    if(reel.hidden){choice=-1;return}
    if(i===choice)return
    choice=i
    reel.firstChild.style.transform='translateX('+(-i*78)+'px)'
    ;[...reel.firstChild.children].forEach((tile,j)=>tile.classList.toggle('picked',i===j))
    reel.lastChild.textContent=links[i].firstChild.textContent+'　'+links[i].lastChild.textContent
  }
  rail.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||!e.isPrimary)return
    scrubbing=e.pointerId
    rail.setPointerCapture(e.pointerId)
    scan(e)
  })
  rail.addEventListener('pointermove',scan)
  function finishReel(e){
    if(e.type==='lostpointercapture'&&e.target!==rail)return
    if(e.pointerId!==scrubbing)return
    if(e.type==='pointerup'&&choice>=0)jump(choice)
    scrubbing=null;choice=-1;reel.hidden=true
  }
  ;['pointercancel','pointerup','lostpointercapture'].forEach(type=>rail.addEventListener(type,finishReel))
  function show(i){
    if(selected===i)return
    selected=i
    const rows=$('#volumes nav').children
    for (const row of rows) row.toggleAttribute('data-preview',row===rows[i])
    cover.src=(i===7?'huiben/img/':'img/')+chapters[i][1]+'.webp'
    summary.innerHTML='<b>'+links[i].lastChild.textContent+'</b>'+chapters[i][2]
    if(!reduced.matches)cover.animate([{opacity:.5,transform:'scale(1.07)'},{opacity:1,transform:'none'}],{duration:700,easing:'ease-out'})
  }
  links.forEach((link,i)=>{
    const row=document.createElement('button')
    row.innerHTML=link.innerHTML+'<small>'+chapters[i][0]+'</small>'
    row.onpointerenter=row.onfocus=()=>show(i)
    row.onclick=()=>{dialog.close();jump(i)}
    $('#volumes nav').append(row)
    link.tabIndex=0
    link.setAttribute('role','button')
    link.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();link.click()}}
  })
  // Move between distant chapters behind a brief paper wipe.
  let turning=false
  async function jump(i){
    if(turning)return
    const target=links[i].dataset.go
    const go=()=>window.__scrollToSec(target,'instant')
    if(reduced.matches || !Element.prototype.animate)return go()
    turning=true
    const leaf=document.createElement('div')
    leaf.className='land-turn'
    leaf.setAttribute('aria-hidden','true')
    leaf.innerHTML='<small>'+links[i].firstElementChild.textContent+' / '+chapters[i][0]+'</small>'+links[i].lastChild.textContent
    document.body.append(leaf)
    try{
      const ease='cubic-bezier(.64,0,.24,1)'
      await leaf.animate([{clipPath:'inset(100% 0 0)'},{clipPath:'inset(0)'}],{duration:310,easing:ease}).finished
      go()
      await leaf.animate([{clipPath:'inset(0)'},{clipPath:'inset(0 0 100%)'}],{duration:430,delay:240,easing:ease,fill:'both'}).finished
    } finally {leaf.remove();turning=false}
  }
  const index=document.createElement('button')
  index.className='volume-index'
  index.innerHTML=$('#atlasOpen svg').outerHTML+'目录'
  const hint=$('#ovix .m-hint')
  if(hint)hint.innerHTML='<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12H20M15 7l5 5-5 5M9 7l-5 5 5 5"/></svg>左右换景</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg>上滑翻阅</span>'
  const scrollLabel=$('#ovix .sc')
  if(scrollLabel)scrollLabel.textContent='往下翻阅 ↓'
  $('#totop .ar').setAttribute('d','M20 32V11M10 21L20 11L30 21M10 5H30')
  index.setAttribute('aria-haspopup','dialog')
  $('#HN').after(index)
  index.onclick=$('#atlasOpen').onclick=()=>{
    const pos=links.findIndex(link=>link.dataset.go===window.__curSec)
    const rows=$('#volumes nav').children
    for(const row of rows)row.setAttribute('aria-current',String(rows[pos]===row))
    show(Math.max(0,pos))
    dialog.showModal()
    rows[Math.max(0,pos)].scrollIntoView({block:'nearest'})
    if(!reduced.matches)dialog.animate([{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
  }
  $('#volumes header button').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return
    if(!document.querySelector("dialog[open]") && scrollY<innerHeight*.4 && !$('#dm-menu-btn').matches('[aria-expanded=true]')){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')change(e.key==='ArrowLeft'?-1:1)
    }
  })

  // Low-density foreground. Run only while the opening scene is visible.
  const air=$('.land-air'), ctx=air.getContext('2d')
  const motes=Array.from({length:30},()=>({x:Math.random(),y:Math.random(),z:.35+Math.random()*.65,a:Math.random()*6}))
  let visible=false, raf=0, last=0, wind=0
  function size(){
    air.width=air.clientWidth
    air.height=air.clientHeight
  }
  size()
  addEventListener('resize',size)
  scene.addEventListener('pointermove',e=>{wind=Math.max(-90,Math.min(90,wind+e.movementX*.45))},{passive:true})
  function draw(t){
    raf=requestAnimationFrame(draw)
    if(t-last<32)return
    const dt=Math.min(.07,(t-last)/1000), w=air.width,h=air.height
    last=t
    reflect(t)
    wind*=.93
    ctx.clearRect(0,0,w,h)
    for(const p of motes){
      p.a+=dt*p.z*2
      p.y=(p.y+dt*p.z*(current===1?-.04:.055)+1)%1
      p.x=(p.x+dt*p.z*(wind-22+15*Math.sin(p.a))/w+1)%1
      const night=current===1
      ctx.fillStyle=night?'#ffda84':current===2?'#fff8df':'#e69d8b'
      ctx.globalAlpha=p.z*(.57+.32*Math.sin(p.a))
      ctx.beginPath()
      ctx.ellipse(p.x*w,p.y*h,(night?2:6)*p.z,(night?2:1.9+Math.cos(p.a))*p.z,p.a,0,Math.PI*2)
      ctx.fill()
    }
  }
  function sync(){
    cancelAnimationFrame(raf)
    lake.remove()
    if(visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(draw)
    else ctx.clearRect(0,0,air.width,air.height)
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(scene)
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',sync)
})()

;(()=>{
 const section=document.querySelector('#kuaihuo'),letters=[]
 section.querySelectorAll('.kbig').forEach(title=>{
   const word=title.textContent
   title.setAttribute('aria-label',word)
   title.replaceChildren()
   for(const c of word){
     const span=document.createElement('span')
     span.className='joy-letter';span.textContent=c
     title.append(span);letters.push(span)
   }
 })
 let last=0
 function play(e){
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
   if(e.type==='pointermove'&&performance.now()-last<120)return
   last=performance.now()
   const box=section.getBoundingClientRect()
   const centers=letters.map(l=>l.getBoundingClientRect())
   letters.forEach((l,i)=>{
     const b=centers[i],dx=b.left+b.width/2-e.clientX,dy=b.top+b.height/2-e.clientY
     const r=Math.hypot(dx,dy)
     const a=Math.max(.1,1-r/Math.max(380,box.width*.55))
     const spin=Math.sign(dx||1)*a*19
     l.getAnimations().forEach(anim=>anim.cancel())
     l.animate([{transform:'none'},{transform:'translate('+spin+'px,'+(-a*57)+'px) rotate('+spin+'deg) scale('+(1+a*.23)+')',offset:.25},{transform:'translateY(12px) scale(1.07,.87)',offset:.54},{transform:'translateY(-7px)',offset:.78},{transform:'none'}],{duration:740,delay:Math.min(200,r*.36),easing:'ease-out'})
   })
   for(let j=0;j<(e.type==='pointerdown'?21:4);j++){
     const s=document.createElement('i')
     s.className='joy-burst'
     s.textContent='快活春野✦·'[j%6]
     s.style.left=e.clientX-box.left+'px';s.style.top=e.clientY-box.top+'px'
     section.append(s)
     const angle=j*2.4,r=60+Math.random()*Math.min(240,box.width*.38)
     s.animate([{transform:'scale(.2)'},{transform:'translate('+Math.cos(angle)*r+'px,'+Math.sin(angle)*r+'px) rotate('+(j*33)+'deg)',opacity:1,offset:.6},{transform:'translate('+Math.cos(angle)*r*1.2+'px,'+(Math.sin(angle)*r+80)+'px) scale(.2)',opacity:0}],{duration:800+j*14,easing:'ease-out'}).finished.then(()=>s.remove())
   }
 }
 section.addEventListener('pointerdown',play)
 section.addEventListener('pointermove',play)
})()

;(()=>{
  const launch=document.createElement('button')
  launch.className='realm-launch'
  launch.type='button'
  launch.innerHTML='<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="m2 7 8-4 5 3 7-2v13l-7 3-5-3-8 4ZM10 3v14m5-11v14"/></svg> 山河漫游'
  launch.setAttribute('aria-haspopup','dialog')
  const panel=document.createElement('dialog')
  panel.id='realm'
  panel.setAttribute('aria-label','超级大陆 · 山河漫游')
  panel.setAttribute('data-lenis-prevent','')
  document.querySelector('.dl-p1').append(launch)
  document.body.append(panel)
  let frame=null
  function onMessage(e){
    if(!frame||e.source!==frame.contentWindow||e.origin!==new URL(frame.src).origin)return
    if(e.data?.type==='dm-realm-close'&&panel.open)panel.close()
  }
  launch.onclick=()=>{
    if(panel.open||frame)return
    window.__stopEmbFling?.()
    const close=document.createElement('button')
    close.textContent='返回大陆'
    close.onclick=()=>panel.close()
    frame=document.createElement('iframe')
    frame.title='超级大陆地形漫游'
    frame.referrerPolicy='no-referrer'
    frame.src=new URL('realm/index.html',document.baseURI).href
    const current=frame
    current.onload=()=>{
      if(!panel.open||frame!==current)return
      try{
        const back=current.contentDocument.getElementById('back')
        if(back&&back.dataset.ready==='yes'){close.hidden=true;back.focus({preventScroll:true})}
      }catch{}
    }
    panel.replaceChildren(close,current)
    addEventListener('message',onMessage)
    panel.showModal()
    window.__lenis?.stop()
  }
  panel.onclose=()=>{
    removeEventListener('message',onMessage)
    frame=null
    panel.replaceChildren()
    window.__lenis?.start()
    launch.focus({preventScroll:true})
  }
})()

// V7 uses the homepage's own public copy. No new feeds, private reader pages
// or global gesture handlers. None of the three controls owns vertical pans.
;(()=>{
 const one=(s,el=document)=>el.querySelector(s), all=(s,el=document)=>[...el.querySelectorAll(s)]
 const rm=matchMedia('(prefers-reduced-motion:reduce)')
 const limit=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
 const two=i=>String(i).padStart(2,'0')
 function keyButton(b){
  b.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' ')e.stopPropagation()
  })
 }
 function dragX(el,start,move,end){
  let hand=null,block=false
  el.addEventListener('pointerdown',e=>{
   if(e.button||!e.isPrimary)return
   hand={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false}
   block=false
   e.stopPropagation()
   if(e.target===el)el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove',e=>{
   if(!hand||hand.id!==e.pointerId)return
   const dx=e.clientX-hand.x,dy=e.clientY-hand.y
   if(!hand.drag){
    if(Math.abs(dy)>Math.abs(dx)+5){hand=null;return}
    if(Math.abs(dx)<5)return
    start(hand.x);hand.drag=true;el.setPointerCapture(e.pointerId)
   }
   move(dx,e.clientX)
  })
  const finish=e=>{
   if(e.type==='lostpointercapture'&&e.target!==el)return
   if(!hand||hand.id!==e.pointerId)return
   const moved=hand.drag
   hand=null
   if(moved){block=true;end(e.type!=='pointerup')}
  }
  for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,finish)
  el.addEventListener('click',e=>{
   if(block&&e.detail>0){block=false;e.preventDefault();e.stopImmediatePropagation()}
  },true)
 }
 // 02. Lift a corner to turn a print. Leave the rest of the rail native.
 const prints=all('#cards .card')
 prints.forEach((card,i)=>{
  const place=one('small span',card).textContent,date=one('small span:last-child',card).textContent
  const title=one('h4',card).textContent,text=one('p',card).textContent
  const front=document.createElement('div'),grip=document.createElement('button')
  front.className='print-leaf'
  front.innerHTML='<div class="print-front"></div><div class="print-reverse" aria-hidden="true"><header><b></b><span></span></header><div></div><em></em></div>'
  const recto=one('.print-front',front),verso=one('.print-reverse',front)
  one('b',verso).textContent=place
  one('span',verso).textContent=two(i+1)+' / '+two(prints.length)
  one('div',verso).textContent=text||title
  one('em',verso).textContent=date
  recto.append(...card.childNodes)
  grip.className='turn-print';grip.type='button'
  card.append(front,grip)
  let turned=false,amount=0,width=0,initial=0
  function pose(t){
   amount=t
   front.style.transform='perspective(1150px) rotateY('+(-180*t)+'deg) rotateZ('+(-2.4*Math.sin(Math.PI*t))+'deg)'
  }
  function settle(next){
   turned=next
   card.classList.remove('turning')
   card.classList.toggle('verso',next)
   grip.innerHTML='<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path d="M8 6H4V2M4 6c4-5 16-4 16 6M16 18h4v4M20 18c-4 5-16 4-16-6"/></svg>'+(next?'看正面':'看背面')
   grip.setAttribute('aria-pressed',String(next))
   grip.setAttribute('aria-label',(next?'看正面':'看背面')+'：'+title)
   recto.inert=next
   verso.setAttribute('aria-hidden',String(!next))
   pose(+next)
  }
  keyButton(grip)
  let hingeEnd
  grip.addEventListener('click',e=>{
   e.stopPropagation()
   clearTimeout(hingeEnd)
   if(!rm.matches)card.classList.add('print-turning')
   settle(!turned)
   hingeEnd=setTimeout(()=>card.classList.remove('print-turning'),430)
  })
  settle(false)
 })
 // 05. An index on the existing story examples, not a geographical route.
 const feat=one('#xfeat'),storyBtn=document.createElement('button')
 storyBtn.className='story-toggle'
 storyBtn.textContent='拆解故事 ↗'
 storyBtn.type='button'
 storyBtn.setAttribute('aria-expanded','false')
 feat.append(storyBtn)
 const reading=document.createElement('div')
 reading.className='story-rail';reading.hidden=true
 reading.innerHTML='<small></small><h3></h3><div class="story-thread" role="group" aria-label="故事节点"><i></i></div><div class="story-fragment" aria-live="polite"><b></b><p></p></div><footer><button type="button">← 上一段</button><span></span><button type="button">下一段 →</button></footer>'
 feat.append(reading)
 const thread=one('.story-thread',reading),fragment=one('.story-fragment',reading)
 const [prev,next]=all('footer button',reading),stem=one('i',thread)
 const stories=all('.xf',feat)
 let stage=-1,nodes=[],copy=[],current=null
 const paint=t=>stem.style.transform='scaleX('+t+')'
 function mark(i){
  i=limit(Math.round(i),0,nodes.length-1)
  paint(i/(nodes.length-1))
  if(i===stage)return
  const previous=stage;stage=i
  for(const [j,n] of nodes.entries()){
   n.setAttribute('aria-pressed',String(j===i))
   n.classList.toggle('passed',j<i)
  }
  one('b',fragment).textContent=two(i+1)+'　'+copy[i][0]
  one('p',fragment).textContent=copy[i][1]
  one('footer span',reading).textContent=two(i+1)+' / '+two(nodes.length)
  prev.disabled=i===0;next.disabled=i===nodes.length-1
  fragment.scrollTop=0
  fragment.getAnimations().forEach(a=>a.cancel())
  if(!rm.matches)fragment.animate([{clipPath:i>previous?'inset(0 100% 0 0)':'inset(0 0 0 100%)'},{clipPath:'inset(0)'}],{duration:310,easing:'ease-out'})
 }
 function bindStory(){
  const which=one('.xf.cur',feat)||stories[0]
  if(which===current)return
  current=which
  one('small',reading).textContent=one('header span',which).textContent+'　/　故事骨架'
  one('h3',reading).textContent=one('h3',which).textContent
  copy=all('dl .xr',which).map(r=>[one('dt',r).textContent,one('dd',r).textContent])
  thread.replaceChildren(stem)
  nodes=copy.map(([label],i)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label
   b.onclick=()=>mark(i)
   thread.append(b);return b
  })
  stage=-1;mark(0)
 }
 const storyVisible=()=>!reading.hidden
 function toggleStory(open){
  feat.classList.toggle('tracing',open)
  storyBtn.textContent=open?'收起 ×':'拆解故事 ↗'
  storyBtn.setAttribute('aria-expanded',String(open))
  reading.hidden=!open
  for(const item of stories)item.inert=open
  if(open){bindStory();one('button',thread).focus({preventScroll:true})}
  else{storyBtn.focus({preventScroll:true});current=null}
 }
 storyBtn.onclick=()=>toggleStory(reading.hidden)
 prev.onclick=()=>mark(stage-1);next.onclick=()=>mark(stage+1)
 feat.addEventListener('keydown',e=>{
  if(reading.hidden)return
  if(e.key==='Escape'){toggleStory(false);return}
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
   e.preventDefault();mark(e.key==='Home'?0:e.key==='End'?nodes.length-1:stage+(e.key==='ArrowLeft'?-1:1))
   nodes[stage].focus({preventScroll:true})
  }
 })
 // The existing horizontal feature scroller remains available outside the index.
 reading.addEventListener('pointerdown',e=>e.stopPropagation())
 let r,from
 dragX(thread,()=>{r=thread.getBoundingClientRect();from=stage},
  (d,x)=>{const n=limit((x-r.left)/r.width)*nodes.length-.5;mark(n);paint(limit(n/(nodes.length-1)))},
  cancel=>mark(cancel?from:stage))
 const watch=new MutationObserver(()=>{if(storyVisible())bindStory()})
 for(const item of stories)watch.observe(item,{attributes:true,attributeFilter:['class']})
 // 07. Use the six labelled points in the original atlas. Lighting follows
 // the dial; no asserted route, walking duration, or live geography.
 const stageEl=one('#px-theater .px-stage'),launch=document.createElement('button')
 launch.className='open-shan';launch.type='button'
 launch.innerHTML='<span>沿水看桂林</span>　点亮六景 ↗'
 stageEl.append(launch)
 const map=document.createElement('aside')
 map.className='shan-gallery';map.hidden=true
 map.setAttribute('aria-label','沿水看桂林 · 六景图')
 map.innerHTML=`<header><div><small>07　/　两江四湖</small><h2>沿水看桂林</h2></div><button type="button">返回云游 ×</button></header>
  <div class="shan-view"><div class="shan-field"><img alt="桂林两江四湖示意图" draggable="false"><div class="shan-light"></div></div></div>
  <div class="shan-info"><div aria-live="polite"><h3></h3><p></p></div>
  <div class="shan-dial"><label>拖动灯笼，点亮六景<input type="range" min="0" max="5" value="0" step="1" aria-label="沿水看桂林，选择地点"></label><div></div></div></div>`
 const close=one('header button',map),field=one('.shan-field',map),beam=one('.shan-light',map),pic=one('img',map)
 const dial=one('input',map),labels=one('.shan-dial>div',map)
 const points=all('#apins .pin').map((node,i)=>{
  const name=node.dataset.n
  const info=all('#acards li').find(item=>one('b',item)?.textContent===name)
  if(!info)return null
  const pin=document.createElement('button')
  pin.type='button';pin.setAttribute('aria-label',name)
  pin.style.left=node.style.left;pin.style.top=node.style.top
  pin.textContent=two(i+1);pin.onclick=()=>light(i)
  field.append(pin)
  const option=document.createElement('button')
  option.type='button';option.textContent=name;option.onclick=()=>light(i)
  labels.append(option)
  return {name,body:one('p',info).textContent,x:node.style.left,y:node.style.top,pin,option}
 })
 if(points.some(p=>!p)||points.length!==6){launch.remove();return}
 stageEl.append(map)
 let active=-1
 function light(i){
  if(active===i)return
  const {name,body,x,y}=points[i];active=i
  dial.value=String(i);dial.setAttribute('aria-valuetext',name)
  beam.style.left=x;beam.style.top=y
  points.forEach(({pin,option},j)=>{
   pin.setAttribute('aria-pressed',String(i===j))
   option.setAttribute('aria-pressed',String(i===j))
  })
  one('h3',map).textContent=two(i+1)+'　'+name
  one('p',map).textContent=body
  if(!rm.matches)beam.animate([{opacity:.4},{opacity:1}],{duration:320})
 }
 const nativeScenes=all(':scope > :not(.shan-gallery)',stageEl)
 function showMap(open){
  map.hidden=!open
  for(const el of nativeScenes)el.inert=open
  if(open){
   if(!pic.hasAttribute('src')){pic.src='img/map-guilin.webp';field.parentElement.style.backgroundImage='linear-gradient(#132837cc,#132837dd),url("'+pic.src+'")'}
   light(active<0?0:active);dial.focus({preventScroll:true})
   if(!rm.matches)map.animate([{clipPath:'inset(0 0 97% 0)'},{clipPath:'inset(0)'}],{duration:510,easing:'cubic-bezier(.3,.7,.1,1)'})
  }
 }
 launch.onclick=()=>showMap(true)
 close.onclick=()=>{showMap(false);launch.focus({preventScroll:true})}
 map.addEventListener('keydown',e=>{if(e.key==='Escape')close.click()})
 dial.oninput=()=>light(+dial.value)
 // Release the overlay as soon as the underlying sequence starts to move.
 // This is a passive observation of normal scrolling, never a scroll lock.
 const switchAt=p=>{
  const hide=p>.212
  if(hide&&!map.hidden)showMap(false)
  if(launch.hidden!==hide)launch.hidden=hide
 }
 window.dmLakeCue=switchAt
 const bounds=window.__getTheaterBounds?.()
 if(bounds)switchAt((scrollY-bounds.top)/bounds.range)
})()


;(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const cards=all('#cards .card'),rail=$('#cards'),rm=matchMedia('(prefers-reduced-motion: reduce)')
const items=window.dmNoteData
const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const left=svg('M20 12H4m7-7-7 7 7 7'),right=svg('M4 12H20M13 5l7 7-7 7')
const large=svg('M14 4h6v6 M20 4l-6 6 M10 20H4v-6 M4 20l6-6')
const down=svg('M5 9l7 7 7-7')
const two=n=>String(n).padStart(2,'0')
const dialog=document.createElement('dialog')
dialog.id='noteBook';dialog.setAttribute('aria-label','小记阅读');dialog.setAttribute('data-lenis-prevent','')
dialog.innerHTML='<header><button class="nb-back" type="button">'+left+'返回</button><span>多美 · 小记</span><button class="nb-catalog" type="button">篇目'+down+'</button></header><section class="nb-main" tabindex="0" aria-label="图文详情"></section><footer class="nb-tools"><button class="nb-prev" aria-label="上一篇">'+left+'</button><button class="nb-count" type="button" aria-label="查看所有篇目"><strong aria-live="polite"></strong><span>左右滑动换篇</span></button><button class="nb-next" aria-label="下一篇">'+right+'</button><button class="nb-close" aria-label="收起并返回小记">'+down+'收起</button></footer><div class="nb-list" hidden></div>'
document.body.append(dialog)
const back=$('.nb-back'),main=$('.nb-main'),bot=$('.nb-tools'),list=$('.nb-list'),catalog=$('.nb-catalog')
const gallery=document.createElement('dialog')
gallery.id='noteZoom';gallery.setAttribute('aria-label','查看完整画面');gallery.setAttribute('data-lenis-prevent','')
gallery.innerHTML='<button class="nb-top">'+left+'返回</button><button type="button" class="nb-picture" aria-label="轻点关闭大图"><img draggable="false" alt=""></button><button type="button" class="nb-exit">'+down+'收起</button>'
document.body.append(gallery)
function expand(){
 const first=main.querySelector('img')
 if(!first)return
 const img=gallery.querySelector('img');img.src=first.src;img.alt=first.alt
 gallery.showModal()

}
for(const btn of gallery.querySelectorAll('button'))btn.onclick=()=>gallery.close()

let pos=0,origin=null,last=0,opening=false
const textNode=(p,tag,v,cl='')=>{const el=document.createElement(tag);el.textContent=v;el.className=cl;p.append(el);return el}
function hideList(){
 list.hidden=true;catalog.setAttribute('aria-expanded','false')
 main.inert=false;bot.inert=false
}
function toggle(){
 if(!list.hidden){hideList();catalog.focus({preventScroll:true});return}
 list.hidden=false;catalog.setAttribute('aria-expanded','true')
 main.inert=true;bot.inert=true
 list.querySelector('[aria-current="true"]').focus({preventScroll:true})
 list.querySelector('[aria-current="true"]').scrollIntoView({block:'nearest'})
}
function videoStop(){let v=main.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}}
function draw(i,d=0){
  pos=(i+items.length)%items.length
  const item=items[pos]
  for(const x of list.children)x.setAttribute('aria-current',String(+x.dataset.n===pos))
  main.getAnimations().forEach(a=>a.cancel())
  main.style.transform='';main.style.opacity=''
  videoStop();hideList()
  main.replaceChildren()
  const page=document.createElement('article');page.className='nb-page'
  const figure=document.createElement('figure')
  const full=textNode(figure,'button','','nb-full')
  full.type='button';full.setAttribute('aria-label','放大查看完整画面，'+item.title)
  const img=new Image()
  img.draggable=false;img.alt=item.alt||item.title;img.src=item.image
  img.width=item.w;img.height=item.h
  full.append(img)
  const enlarge=textNode(full,'span','','nb-size')
  enlarge.innerHTML=large+'看大图'
  full.onclick=expand
  page.append(figure)
  const copy=textNode(page,'div','','nb-copy')
  textNode(copy,'small',[item.category,item.date||'新稿'].filter(Boolean).join('　/　'),'nb-meta')
  textNode(copy,'h2',item.title)
  if(item.video){
    const play=textNode(copy,'button','播放片段 · 14.5 秒','nb-play')
    play.onclick=()=>{
       const v=document.createElement('video')
       v.poster=img.src;v.controls=true;v.muted=true;v.defaultMuted=true;v.playsInline=true
       v.setAttribute('aria-label','沿路吃桂林 · 无声片段')
       v.src='img/draft/guilin-opening.mp4'
       v.onerror=()=>{if(v.hasAttribute('src')&&v.isConnected){v.remove();full.hidden=false;play.disabled=true;play.textContent='当前浏览器无法播放，已保留画面'}}
       figure.append(v);full.hidden=true;play.hidden=true
       v.addEventListener('error',()=>{play.hidden=false},{once:true})
       main.scrollTop=0;v.play().catch(()=>{if(v.hasAttribute('src')&&v.isConnected&&v.error){v.remove();full.hidden=false;play.hidden=false;play.disabled=true;play.textContent='当前设备无法播放，已保留画面'}})
    }
  }
  for(const p of item.paragraphs)textNode(copy,'p',p)
  if(item.credit)textNode(copy,'small',item.credit,'nb-credit')
  if(item.originalSlug){
    const link=textNode(copy,'a','阅读全文 →','nb-route')
    link.href='https://duomei.site/note/'+encodeURIComponent(item.originalSlug)
  }
  main.append(page);main.scrollTop=0
  dialog.setAttribute('aria-label','小记 · '+item.title)
  $('.nb-count strong').textContent=two(pos+1)+' / '+two(items.length)
  if(d&&!rm.matches){
    const off=d*Math.min(116,Math.round(main.clientWidth*.25))
    main.animate([{opacity:.45,transform:'translate3d('+off+'px,0,0)'},{opacity:1,transform:'none'}],{duration:235,easing:'cubic-bezier(.2,.65,.2,1)'})
  }
}
function open(i){
 if(dialog.open)return
 origin=document.activeElement
 window.__lenis?.stop();document.documentElement.classList.add('reading-note')
 dialog.showModal();draw(i)
 back.focus({preventScroll:true})
}
function close(){
 if(!list.hidden){hideList();return}
 if(dialog.open){videoStop();dialog.close()}
}
dialog.onclose=()=>{
 document.documentElement.classList.remove('reading-note');window.__lenis?.start()
 rail.dataset.pxUser='1';window.__xjGo?.(pos,true)
 const selected=cards[pos]
 selected?.focus({preventScroll:true})
}
window.dismissNotes=()=>{if(gallery.open)gallery.close();hideList();if(dialog.open)close()}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
back.onclick=close;$('.nb-close').onclick=close
catalog.onclick=$('.nb-count').onclick=toggle
const turn=d=>draw(pos+d,d)
$('.nb-prev').onclick=()=>turn(-1)
$('.nb-next').onclick=()=>turn(1)
dialog.addEventListener('keydown',e=>{
 e.stopPropagation()
 if(!list.hidden||e.target.closest('video')||e.metaKey||e.ctrlKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
})
function swipe(el,cb,follow){
 dmHorizontal(el,dx=>{
   if(!follow||rm.matches)return
   main.getAnimations().forEach(a=>a.cancel())
   main.style.transform='translate3d('+Math.max(-92,Math.min(92,dx*.5))+'px,0,0)'
 },(dx,commit)=>{
   const t=main.style.transform;main.style.transform=''
   if(commit){cb(dx<0?1:-1);return}
   if(follow&&t&&!rm.matches)main.animate([{transform:t},{transform:'none'}],{duration:160,easing:'ease-out'})
 },target=>!!target.closest('video,.nb-play'))
}
swipe(bot,turn,true);swipe(main,turn,true)
swipe($('#cnav'),d=>{
 const cur=window.__xjState().i
 window.__xjGo((cur+d+cards.length)%cards.length)
},false)
for(const [i,card] of cards.entries()){
 const item=items[i]
 if(item.image==='img/note6.webp')card.classList.add('lotus-entry')
 const choose=textNode(list,'button','','nb-select')
 choose.dataset.n=i
 textNode(choose,'i',two(i+1));textNode(choose,'span',item.title);textNode(choose,'em',item.date||item.category)
 choose.onclick=()=>{draw(i,i<pos?-1:1);back.focus({preventScroll:true})}
 card.setAttribute('aria-label','阅读：'+item.title)
 const link=card.querySelector('.card-go')
 link.setAttribute('aria-label','查看图文：'+item.title)
 link.textContent='查看图文'
 link.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.stopPropagation();e.preventDefault();open(i)}})
 const grip=card.querySelector('.turn-print')
 grip.addEventListener('click',e=>e.stopPropagation())
 if(item.date==='')card.classList.add('is-new')
}
rail.addEventListener('click',e=>{
 if(e.target.closest('.turn-print'))return
 const card=e.target.closest('.card');if(!card)return
 e.preventDefault();e.stopPropagation()
 if(!window.__xjDragged)open(cards.indexOf(card))
},true)
window.readDmNote=open
const latest=document.createElement('button')
latest.className='nb-index';latest.innerHTML='全部 '+items.length+' 篇'+down
latest.onclick=()=>{open(window.__xjState().i);toggle()}
$('#xiaoji .sx').append(latest)
$('.nb-list').setAttribute('data-lenis-prevent','')
// The native rail formerly snapped back on gestures shorter than half a card.
let railStart=null
dmHorizontal(rail,dx=>{
  if(!railStart){
    railStart=window.__xjState()
    rail.dataset.pxUser='1'
    rail.classList.add('drag')
  }
  if(!rm.matches)rail.scrollLeft=railStart.x-dx
},(dx,ok)=>{
  if(!railStart)return
  const dest=Math.max(0,Math.min(items.length-1,railStart.i+(ok?(dx<0?1:-1):0)))
  rail.classList.remove('drag')
  window.__xjGo(dest)
  railStart=null
},target=>!!target.closest('.turn-print'),true)
const nav=$('#cnav')
nav.querySelector('#cprev').innerHTML=left;nav.querySelector('#cnext').innerHTML=right


})()

;(()=>{
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const next=document.getElementById('px-yy-down')
 next.onclick=()=>document.querySelector('#yunyou .yy-p2').scrollIntoView({block:'start'})
})()
