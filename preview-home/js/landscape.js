(() => {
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
    <button id="atlasOpen" aria-haspopup="dialog"><svg viewBox="0 0 24 22" aria-hidden="true"><path d="M1 3Q7 1 12 5Q17 1 23 3V19Q17 17 12 21Q7 17 1 19Z M12 5V21"/></svg>全卷目录</button>
    <div class="land-tools"><strong aria-live="polite"></strong>
    <button aria-label="上一景">←</button><button aria-label="下一景">→</button></div>`)
  const label = $('.land-tools strong')
  let current=0,busy=false,dir=0,preview,origin,progress=0
  const clamp=x=>Math.min(1,Math.max(0,x))
  const slides=views.map((v,i)=>{
    const im=new Image()
    im.alt=''
    im.src='img/'+(i===1&&innerWidth<innerHeight?'gl2-bg-m':v[1])+'.webp'
    return im
  })
  function caption(){
    label.innerHTML='<small>0'+(current+1)+' / 03</small>'+views[current][0]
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
    try{await preview.decode()}catch{commit=false}
    const from=progress,target=commit?1:0,t0=performance.now()
    function step(t){
      const u=reduced.matches?1:clamp((t-t0)/(240+540*Math.abs(from-target)))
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
  scene.onpointerdown=e=>{
    if(!e.isPrimary||e.button||busy||e.target.closest('button,a,nav'))return
    origin=e;scene.setPointerCapture(e.pointerId)
  }
  scene.addEventListener('pointermove',e=>{
    if(e.type==='lostpointercapture'&&e.target!==scene)return
    if(!origin||!e.isPrimary)return
    const dx=e.clientX-origin.clientX
    if(!dir&&Math.abs(e.clientY-origin.clientY)>Math.abs(dx)+5){origin=null;return}
    if(Math.abs(dx)>6||dir)reveal(dx<0?1:-1,clamp(Math.abs(dx)/innerWidth))
  })
  scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{
    if(e.type==='lostpointercapture'&&e.target!==scene)return
    if(!origin||!e.isPrimary)return
    const dist=Math.abs(e.clientX-origin.clientX)
    if(dir)finish(e.type==='pointerup'&&(progress>.29||dist>34&&dist/(e.timeStamp-origin.timeStamp)>.32))
    else if(e.type==='pointerup'&&!reduced.matches){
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
    }
    origin=null
  }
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
    ['Notes','note0','沿着旅途，重读那一天'],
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
  index.textContent='目录'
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
    if(!dialog.open && scrollY<innerHeight*.4 && !$('#dm-menu-btn').matches('[aria-expanded=true]')){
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
  launch.innerHTML='<i>✧</i> 入画漫游 <span>↗</span>'
  document.querySelector('.dl-p1').append(launch)
  const panel=document.createElement('dialog')
  panel.id='realm'
  panel.setAttribute('aria-label','艾维诺尔 · 入画漫游')
  panel.setAttribute('data-lenis-prevent','')
  panel.innerHTML=`<div class="realm-world"><img draggable="false" src="img/dalu.webp" loading="lazy" alt="艾维诺尔王城与粮河"></div>
    <div class="realm-top">艾维诺尔　／　河畔漫游<button aria-label="退出漫游">×</button></div>
    <div class="realm-zoom"><button aria-label="放大">＋</button><button aria-label="缩小">−</button></div>
    <div class="realm-bottom"><div aria-live="polite"></div><nav><button aria-label="上一个地标">←</button><button aria-label="全景">全景</button><button aria-label="下一个地标">→</button></nav></div>`
  document.body.append(panel)
  const world=panel.firstElementChild,copy=panel.querySelector('[aria-live]')
  const stops=[
    [.458,.607,'粮河','帆船顺流而下，穿过桥拱投在水上的阴影。'],
    [.273,.70,'石桥','越过这座桥，麦田便让位给了城墙。'],
    [.755,.324,'下城','沿着红瓦铺成的斜坡，一路上到王城。'],
    [.797,.133,'王城','云影掠过尖塔，山口的积雪还亮着。'],
    [.315,.17,'雪岭','从山口回望，整条河都在脚下。']
  ]
  let w,h,W,H,x=.5,y=.5,z=1,active=-1,raf=0,touch=null
  const rm=matchMedia('(prefers-reduced-motion: reduce)')
  const limit=(n,l,r)=>Math.max(l,Math.min(r,n))
  const pins=stops.map(([u,v,name],i)=>{
    const pin=document.createElement('button')
    pin.style.left=u*100+'%'
    pin.style.top=v*100+'%'
    pin.setAttribute('aria-label',name)
    pin.innerHTML='<i></i><span>'+name+'</span>'
    pin.onclick=()=>visit(i)
    world.append(pin)
    return pin
  })
  function paint(){
    x=limit(x,w/(2*W*z),1-w/(2*W*z))
    y=limit(y,h/(2*H*z),1-h/(2*H*z))
    world.style.transform='translate3d('+(w/2-W*z*x)+'px,'+(h/2-H*z*y)+'px,0) scale('+z+')'
    world.style.setProperty('--inv',1/z)
  }
  function size(){
    w=panel.clientWidth;h=panel.clientHeight
    W=Math.max(w,h*1.5);H=W/1.5
    world.style.width=W+'px';world.style.height=H+'px'
    paint()
  }
  function fly(a,b,c){
    cancelAnimationFrame(raf)
    const X=x,Y=y,Z=z,t0=performance.now()
    const zoomOut=Math.min(.44,Math.abs(a-x)+Math.abs(b-y))
    function step(t){
      const u=rm.matches?1:limit((t-t0)/(520+zoomOut*1700),0,1)
      const k=u*u*(3-2*u)
      x=X+(a-X)*k;y=Y+(b-Y)*k;z=Math.max(1,Z+(c-Z)*k-Math.sin(k*Math.PI)*zoomOut)
      paint()
      if(u<1)raf=requestAnimationFrame(step)
    }
    raf=requestAnimationFrame(step)
  }
  function visit(i){
    active=i
    const [a,b,name,desc]=stops[i]||[.5,.5,'沿粮河入城','拖动画面，或轻点地标，沿河去往王城。']
    pins.forEach((p,j)=>p.classList.toggle('focus',i===j))
    copy.innerHTML='<small>'+(i<0?'A I V E R N O R':'0'+(i+1)+'　/　05')+'</small><h2>'+name+'</h2><p>'+desc+'</p>'
    if(!rm.matches)copy.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:500})
    fly(a,b,i<0?1:w<h?1.65:2.35)
  }
  function next(d){visit(active===-1?(d>0?0:4):(active+d+5)%5)}
  launch.onclick=()=>{
    panel.showModal();x=.5;y=.5;z=1;size();visit(-1)
    if(w>=h)fly(.5,.5,1.32)
    if(!rm.matches)panel.animate([{clipPath:'circle(1% at 50% 74%)'},{clipPath:'circle(125% at 50% 74%)'}],{duration:770,easing:'cubic-bezier(.3,0,.2,1)'})
  }
  panel.onclose=()=>{cancelAnimationFrame(raf);touch=null}
  addEventListener('resize',()=>{if(panel.open)size()})
  const [close,plus,minus,prev,reset,forward]=panel.querySelectorAll(':scope>div:not(.realm-world) button')
  close.onclick=()=>panel.close()
  plus.onclick=()=>fly(x,y,Math.min(3.2,z*1.35))
  minus.onclick=()=>fly(x,y,Math.max(1,z/1.35))
  prev.onclick=()=>next(-1);forward.onclick=()=>next(1);reset.onclick=()=>visit(-1)
  panel.onkeydown=e=>{if(e.key==='ArrowLeft')next(-1);if(e.key==='ArrowRight')next(1)}
  panel.onpointerdown=e=>{
    if(e.target.closest('button')||!e.isPrimary)return
    cancelAnimationFrame(raf)
    touch=[e.clientX,e.clientY,x,y]
    panel.setPointerCapture(e.pointerId)
  }
  panel.onpointermove=e=>{
    if(!touch||!e.isPrimary)return
    x=touch[2]-(e.clientX-touch[0])/(W*z)
    y=touch[3]-(e.clientY-touch[1])/(H*z)
    paint()
  }
  panel.onlostpointercapture=()=>touch=null
  panel.onwheel=e=>{
    e.preventDefault()
    cancelAnimationFrame(raf)
    const old=z
    z=limit(z*Math.exp(-e.deltaY*.0015),1,3.2)
    x+=(e.clientX-w/2)/W*(1/old-1/z)
    y+=(e.clientY-h/2)/H*(1/old-1/z)
    paint()
  }
})()
