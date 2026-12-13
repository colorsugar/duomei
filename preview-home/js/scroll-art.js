// Art direction layer for the existing native scroll timeline. No separate
// scroll listener, playback clock or input capture. Every pose can be reversed.
;(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const by=id=>document.getElementById(id)
  const root=by('px-fx-layer')
  if(!root)return
  const surface=document.createElement('canvas')
  const g=surface.getContext('2d')
  if(!g)return
  surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  root.append(surface)
  const wipe=by('px-fx-wipe')
  const doors=[...root.querySelectorAll('.px-fx-doorL,.px-fx-doorR')]
  const pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin
  const clamp=x=>Math.min(1,Math.max(0,x))
  const s=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
  const mix=(a,b,t)=>a+(b-a)*t
  const images=new Map()
  function art(name){
    if(!images.has(name)){
      const img=new Image()
      img.decoding='async'
      img.src='img/'+name+'.webp'
      images.set(name,img)
      if(name==='parallax/wipe-desk-camera')img.addEventListener('load',()=>{
        if(by('zaobao').querySelector('.px-pin'))window.dispatchEvent(new Event('scroll'))
      },{once:true})
    }
    const img=images.get(name)
    return img.naturalWidth?img:null
  }
  // Decode images ahead of a fast fling, without forcing the entire site to load.
  const preload=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      for(const name of e.target.dataset.art.split(','))art(name)
      if(e.target.id==='xunji'){
        setupWeather()
        for(const name of e.target.dataset.art.split(',')){
          const source=images.get(name)
          if(source?.decode)source.decode().catch(()=>{})
        }
      }
      preload.unobserve(e.target)
    }
  },{rootMargin:'220% 0px'})
  for(const [id,names] of [['zaobao','parallax/wipe-desk-camera'],['xunji','parallax/wipe-mountain-clouds,parallax/dalu-ridge-fg'],['huiben','t/jn']]){
    by(id).dataset.art=names;preload.observe(by(id))
  }
  let W,H,D,R
  function begin(photo){
    W=innerWidth;H=innerHeight;D=Math.hypot(W,H);R=Math.min(devicePixelRatio||1,1.75,1550/Math.max(W,H))
    if(W<760||W<H)R=Math.min(R,photo?1.12:1.4,1240/Math.max(W,H))
    const width=Math.round(W*R),height=Math.round(H*R)
    if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height}
    g.setTransform(R,0,0,R,0,0)
    g.clearRect(0,0,W,H)
    surface.style.visibility='visible'
  }
  function reset(){
    cleanWeather()
    book=null
    holdShelf(false)
    leaf.parentElement.classList.remove('ink-reading')
    foot.parentElement.classList.remove('ink-ending')
    titleLeaf.hidden=true
    shelf.inert=false
    restore()
    surface.style.visibility='hidden'
    for(const el of doors)el.style.transformOrigin=''
    wipe.style.opacity=''
  }
  function disk(x,y,r,fill){
    g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=fill;g.fill()
  }
  function glow(x,y,r,rgb,strength){
    const grad=g.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,'rgba('+rgb+','+strength+')')
    grad.addColorStop(1,'rgba('+rgb+',0)')
    disk(x,y,r,grad)
  }
  function line(x,y,u,v,w,c){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  function scatter(t,n){
    for(let i=0;i<n;i++){
      const z=.25+.75*(.5+.5*sin(i*43.37))
      const angle=i*2.4+t*5*z
      const x=W*((i*.61803)%1)+cos(angle)*W*.16
      const y=H*(1.25+(i*.371%1)*.86-t*(1.6+z*.95))
      const r=2*z*(.6+t)
      if(y<0||y>H)continue
      g.save();g.translate(x,y);g.rotate(angle*2)
      disk(0,0,r,'#ffe0a4')
      g.restore()
    }
  }
  // The optical axis of the original camera is (351,240) at 900px wide.
  function lens(p,from,to){
    const img=art('parallax/wipe-desk-camera')
    wipe.style.visibility='hidden'
    const rise=s(.225,.435,p),zoom=s(.404,.713,p),open=s(.593,.798,p)
    const cx=W*(.43+.07*rise),cy=H*mix(1.55,.5,rise)
    const width=Math.max(W*1.32,H*1.46)*Math.pow(10,zoom)
    const r=width*.025
    const hole=open*D*.525
    const shade=s(.22,.392,p)
    for(const el of from){
      el.style.visibility=shade>=1?'hidden':'visible'
      el.inert=p>.236
      el.style.transform='translate3d(0,'+(-rise*6)+'%,0)'
    }
    for(const el of to){
      el.style.clipPath='none'
      el.style.visibility=open>0?'visible':'hidden'
      el.style.transform='none'
      el.inert=open<1
    }
    if(!rise||open>=1)return
    // The background is opaque before the desk stops, not just at the iris.
    const desk=g.createLinearGradient(0,0,0,H)
    desk.addColorStop(0,'#422e21');desk.addColorStop(.55,'#241910');desk.addColorStop(1,'#170f0c')
    g.globalAlpha=shade;g.fillStyle=desk;g.fillRect(0,0,W,H);g.globalAlpha=1
    if(img)g.drawImage(img,cx-width*.39,cy-width*.26667,width,width*.5625)
    g.save();g.translate(cx,cy);g.rotate(-.85*zoom+open*.6)
    g.globalAlpha=s(.02,.46,zoom)
    const rim=Math.max(r,hole*1.07)
    const metal=g.createRadialGradient(0,0,0,0,0,rim*1.3)
    ;['#12252a','#111421','#292623','#101213','#ae9062','#141012','#c79a57'].forEach((c,i)=>metal.addColorStop([0,.54,.70,.82,.84,.98,1][i],c))
    disk(0,0,rim*1.3,metal)
    for(let i=0;i<90;i++){
      const a=tau*i/90,k=i%5?1.15:1.09
      line(cos(a)*rim*k,sin(a)*rim*k,cos(a)*rim*1.22,sin(a)*rim*1.22,rim*.006,'#edcf91')
    }
    g.save();g.beginPath();g.arc(0,0,rim,0,tau);g.clip()
    const aperture=Math.max(hole,r*.64*(1-s(.28,.74,zoom)))
    for(let j=0;j<9;j++){
      g.rotate(tau/9)
      const b=g.createLinearGradient(aperture,0,aperture+rim*.6,rim*.2)
      b.addColorStop(0,'#73716b');b.addColorStop(.035,'#373c40');b.addColorStop(1,'#0a1014')
      g.fillStyle=b;g.beginPath();g.moveTo(aperture,-aperture*.365);g.lineTo(rim*1.7,-rim*.62)
      g.lineTo(rim*1.7,rim*2);g.lineTo(aperture,rim*2);g.closePath();g.fill()
    }
    g.restore()
    glow(-r*.25,-r*.2,r*.6,'72,189,198',.28*(1-open))
    glow(r*.21,r*.4,r*.5,'255,174,88',.35*(1-open))
    g.restore()
    if(hole>0){
      g.globalCompositeOperation='destination-out'
      disk(cx,cy,hole,'black')
      g.globalCompositeOperation='source-over'
    }
    glow(cx,cy,D*.78,'255,235,184',.67*Math.exp(-Math.pow((p-.593)/.028,2)))
  }
  function hinges(p,from,to){
    const shut=s(.12,.45,p),open=s(.485,.954,p)
    const angle=(1-shut)*89.9-open*89.9
    doors.forEach((el,i)=>{
      const edge=i?'100%':'0%'
      el.style.transformOrigin=edge+' 50%'
      el.style.transform='perspective('+Math.max(650,W*1.15)+'px) rotateY('+(i?-angle:angle)+'deg)'
      el.style.opacity=String(s(.12,.22,p)*(1-s(.82,1,open)))
    })
    for(const el of to)el.style.transform='scale('+(1+.19*(1-open))+')'
    const light=s(.4,.53,p)*(1-s(.55,.85,p))
    g.globalAlpha=light
    g.save();g.translate(W/2,H/2);g.scale(.018+.46*open,1)
    glow(0,0,H*.83,'255,218,123',.94)
    g.restore()
    scatter(s(.36,.96,p),92)
  }
  function page(p,to){
    const t=s(.145,.95,p)
    if(!t)return
    const a=sin(pi*t),width=Math.min(W*.41,H*.37)*a
    const x=(1-t)*W
    const crease=y=>x+a*(.13*W*(.5-y/H)+.034*W*sin(pi*y/H))
    const edge=y=>crease(y)-width*(.7+.34*y/H)
    const pts=[]
    for(let i=0;i<=22;i++)pts.push(crease(i*H/22)+'px '+i/22*100+'%')
    for(const el of to)el.style.clipPath='polygon('+pts.join(',')+',100% 100%,100% 0%)'
    by('px-fx-pshad').style.visibility='hidden'
    if(width<1)return
    // One pre-shaded ribbon, rather than 282 gradients and 2538 colour
    // stops for every frame on a 390x844 phone. The same bezier edge
    // drives both the paper shadow and the page behind it.
    if(!curl){
      curl=document.createElement('canvas');curl.width=768;curl.height=2
      const ctx=curl.getContext('2d')
      const grad=ctx.createLinearGradient(0,0,768,0)
      ;['#2f190000','#28180766','#c4a979','#fff9e7','#fffdf4','#e1cda9','#ae9068','#40280988','#381d0200'].forEach((c,j)=>grad.addColorStop([0,.195,.197,.31,.475,.69,.743,.745,1][j],c))
      ctx.fillStyle=grad;ctx.fillRect(0,0,768,2)
    }
    const rows=72
    for(let j=0;j<rows;j++){
      const y=H*j/rows,l=edge(y),r=crease(y),w=r-l
      const x0=l-w*.36,x1=edge(y+H/rows)*1.36-crease(y+H/rows)*.36
      g.setTransform(R,0,R*(x1-x0)*rows/H,R,x0*R,y*R)
      g.drawImage(curl,0,0,w*1.83,H/rows+.36)
    }
  }
  let curl
  // A continuous painted surface split into alternating light and dark ribs.
  // It covers the viewport during the swap, then leaves over the top edge.
  function fan(p,from,to){
    const print=art('t/jn')
    if(!print)return
    wipe.style.visibility='hidden'
    const swap=p>.655
    from.forEach(el=>{el.style.visibility=swap?'hidden':'visible';el.style.transform='none'})
    to.forEach(el=>{
      el.style.visibility=swap?'visible':'hidden'
      el.style.clipPath='none'
      el.style.maskImage='none';el.style.webkitMaskImage='none'
      el.style.transform='scale('+(1+.13*(1-s(.66,.93,p)))+')'
    })
    const rise=s(.11,.34,p),spread=s(.20,.495,p),fly=s(.42,.743,p),leave=s(.66,.985,p)
    if(!rise||leave===1)return
    const x=W*(.49+.05*sin(fly*pi)),y=H*(1.85-rise*.97+fly*.42-2.65*leave)
    const radius=Math.min(H*.78,W*.52)*(1-fly)+Math.max(D*1.61,H*2.03)*fly
    const half=.07+1.345*spread
    const base=.39*radius*(1-.94*sin(pi*s(.46,.82,p)))
    const angle=(1-spread)*-.66+.12*(1-fly)
    g.fillStyle='rgba(36,20,7,'+(.46*rise*(1-leave))+')';g.fillRect(0,0,W,H)
    g.translate(x,y);g.rotate(angle)
    const point=(a,r)=>[sin(a)*r,-cos(a)*r]
    const N=36
    for(let j=0;j<=N;j+=2){
      const a=-half+2*half*j/N
      line(0,0,...point(a,base*1.07),radius*(j===0||j===N?.026:.011),'#572c1a')
      line(0,0,...point(a,base*1.07),radius*.005,'#e2a451')
    }
    function sector(a,b){
      g.beginPath();g.moveTo(...point(a,base));g.lineTo(...point(a,radius))
      g.lineTo(...point(b,radius));g.lineTo(...point(b,base));g.closePath()
    }
    g.save()
    g.beginPath()
    for(let j=0;j<=N;j++)g.lineTo(...point(-half+2*half*j/N,radius))
    for(let j=N;j>=0;j--)g.lineTo(...point(-half+2*half*j/N,base))
    g.closePath();g.clip()
    g.fillStyle='#efcb83';g.fillRect(-radius,-radius,2*radius,radius)
    g.globalAlpha=.87
    g.drawImage(print,-radius,-radius,2*radius,1.125*radius)
    g.restore()
    for(let j=0;j<N;j++){
      const a=-half+2*half*j/N,b=a+2*half/N
      sector(a,b)
      const grad=g.createLinearGradient(...point(a,.76*radius),...point(b,.76*radius))
      grad.addColorStop(0,j%2?'#ffdf9866':'#38150778')
      grad.addColorStop(1,j%2?'#6338184a':'#fff7de24')
      g.fillStyle=grad;g.fill()
      for(const k of [.395,.412,.956,.984,1]){
        line(...point(a,radius*k),...point(b,radius*k),radius*(k===1?.01:.003),k===1?'#793722':'#ffe0a0')
      }
    }
    for(const a of [-half,half]){
      line(...point(a,-radius*.075),...point(a,radius),radius*.022,'#662113')
      line(...point(a,-radius*.06),...point(a,radius),radius*.006,'#dca765')
    }
    disk(0,0,radius*.045,'#7e2a15');disk(0,0,radius*.03,'#f5bd59');disk(0,0,radius*.013,'#6c311b')
  }
  // These three original cloud bands share one decoded source. Keep the image
  // inside a static, cropped box. Only translation and opacity change per frame;
  // the original full-screen canvas is never painted for this join.
  const weather=document.createElement('div')
  weather.setAttribute('aria-hidden','true')
  weather.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none'
  root.append(weather)
  const layers=Array.from({length:4},(_,i)=>{
    const box=document.createElement('div'),img=new Image()
    img.alt='';img.decoding='async';img.draggable=false
    box.style.cssText='position:absolute;left:0;top:0;overflow:hidden;contain:strict'
    img.style.cssText='position:absolute;max-width:none;max-height:none;inset:auto;display:block'
    box.append(img);weather.append(box)
    return {box,img,name:'parallax/'+(i===3?'dalu-ridge-fg':'wipe-mountain-clouds')}
  })
  const birds=Array.from({length:3},()=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('width','60');svg.setAttribute('height','60')
    svg.style.cssText='position:absolute;left:0;top:0;overflow:visible'
    const path=document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('stroke','#2d3536');path.setAttribute('stroke-width','2');path.setAttribute('fill','none')
    svg.append(path);weather.append(svg)
    return {svg,path}
  })
  let activeWeather=false,sceneWidth=0,sceneHeight=0
  function setupWeather(){
    for(const {img,name} of layers){
      art(name)
      if(!img.hasAttribute('src'))img.src=images.get(name).src
    }
  }
  function fitWeather(){
    if(sceneWidth===W&&sceneHeight===H)return
    sceneWidth=W;sceneHeight=H
    layers.forEach((a,i)=>{
      const ridge=i===3,w=ridge?Math.max(W,H*1.5)*1.25:Math.max(W*1.44,H*1.74)*(1+i*.16)
      const h=w*.5625
      const x=ridge?(W-w)*.4:(W-w)*.5
      // Cover every source pixel reachable across the entire reversible movement,
      // with two pixels of bleed. Omit only offscreen and transparent pixels.
      const left=Math.max(0,Math.floor(-x-(ridge?0:W*.12))-2)
      const right=Math.min(w,Math.ceil(W-x+W*.14)+2)
      const top=Math.floor((ridge?.51:.25)*h),bottom=Math.ceil((ridge?1:.76)*h)
      a.x=x+left;a.w=w;a.top=top;a.bottom=bottom
      Object.assign(a.box.style,{width:(right-left)+'px',height:(bottom-top)+'px'})
      Object.assign(a.img.style,{left:-left+'px',top:-top+'px',width:w+'px',height:h+'px'})
    })
  }
  function cleanWeather(){
    if(!activeWeather)return
    activeWeather=false;weather.hidden=true
    for(const {box} of layers)box.style.willChange=''
  }
  weather.hidden=true
  function landscape(p,from,to){
    W=innerWidth;H=innerHeight
    if(!activeWeather){
      activeWeather=true;setupWeather()
      surface.style.visibility='hidden';root.style.visibility='visible'
      weather.hidden=false
      for(const {box} of layers)box.style.willChange='transform,opacity'
    }
    fitWeather()
    const t=s(.15,.94,p),wave=sin(pi*t),cut=H*(1.27-1.65*t)
    const u=s(.18,.94,p),v=2*u-1
    const m=.52*u+.48*(.5+.5*Math.sign(v)*Math.pow(Math.abs(v),1.85))
    for(const el of from){
      el.style.visibility=m>=.999?'hidden':'visible'
      el.style.pointerEvents=m>=.999?'none':''
      el.style.transform='scale('+(1-.04*m).toFixed(4)+')'
    }
    for(const el of to){
      el.style.pointerEvents=m>.01?'auto':'none'
      el.style.visibility=t>0?'visible':'hidden'
      el.style.clipPath='inset('+clamp((cut-H*.025)/H)*100+'% 0 0)'
      el.style.transform='scale('+(1.16-.16*t)+')'
    }
    layers.forEach(({box,x,w,top,bottom},i)=>{
      const ridge=i===3
      const X=x+(ridge?-t*.1:wave*(i===1?-.14:.12))*W
      const Y=cut+(ridge?H*.54-w*.5625:(i-1)*H*.138*wave-w*.292)
      const k=ridge?s(.18,.5,t)*(1-s(.67,.91,t)):[.55,1,.95][i]*s(0,.12,t)*(1-s(.84,1,t))
      box.style.transform='translate3d('+X+'px,'+(Y+top)+'px,0)'
      box.style.opacity=(Y+bottom<=0||Y+top>=H)?'0':String(k)
    })
    birds.forEach(({svg,path},j)=>{
      const x=W*(1.3-t*1.6+j*.085),y=cut-H*.16+H*.045*j
      const size=(11+12*t)*(1-j*.14),lift=sin(30*t+j)*size*.58
      svg.style.transform='translate3d('+(x-30)+'px,'+(y-30)+'px,0)'
      path.setAttribute('d','M'+(30-size)+' '+(30-lift)+' Q'+(30-size*.24)+' '+(27-lift)+' 30 30 Q'+(30+size*.35)+' '+(26-lift)+' '+(30+size)+' '+(30-lift))
    })
  }

  // Keep quieter joins in the document's reading direction. Restore only
  // properties owned by this transition when a jump skips the last frame.
  const changed=new Map()
  function style(el,key,value){
    if(!el)return
    if(!changed.has(el))changed.set(el,new Map())
    const saved=changed.get(el)
    const prop=key.startsWith('--')
    if(!saved.has(key))saved.set(key,prop?el.style.getPropertyValue(key):el.style[key])
    if(prop)el.style.setProperty(key,value)
    else el.style[key]=value
  }
  function restore(){
    for(const [el,props] of changed)for(const [key,value] of props){
      if(key.startsWith('--'))el.style.setProperty(key,value)
      else el.style[key]=value
    }
    changed.clear()
  }
  const flows=new Set(['xiaoji-kuaihuo','guyu-xunji','yunyou-huiben','weiyan-skill','skill-foot'])
  const post=document.querySelector('#hbpost .cover')
  const postCopy=document.querySelector('#hbpost .copy')
  const postActions=document.querySelector('#hbpost .hb-actions')
  const leaf = by('xunji').querySelector('.sx')
  const foot = by('foot').querySelector('.sx')
  const word = by('W')
  const decal = (host, name) => {
    const el=document.createElement('div')
    el.className='ink-'+name
    el.setAttribute('aria-hidden','true')
    host.prepend(el)
    return el
  }
  const dusk = decal(foot,'dusk')
  const glint = decal(dusk,'glint')
  const shadow = word.cloneNode(true)
  const mirror = decal(word,'reflection')
  shadow.removeAttribute('id')
  for(const span of shadow.querySelectorAll('span'))span.removeAttribute('data-bg')
  mirror.append(shadow)
  const lettering=[...word.querySelectorAll(':scope > .row > span')]
  // The title leaf belongs to the selected volume. Public catalogue metadata
  // only: the reader and any access checks stay on the original route.
  const shelf=by('ifD')
  const titleLeaf=document.createElement('article')
  titleLeaf.className='ink-edition'
  titleLeaf.hidden=true
  titleLeaf.innerHTML=`<div class="ink-sheet"><div class="ink-tape" aria-hidden="true"></div>
    <small></small><h3></h3><i aria-hidden="true"></i><p></p>
    <a class="ink-enter" target="_top" rel="noopener"></a><span></span></div>
    <div class="ink-binding" aria-hidden="true"><img alt=""><div class="ink-liner"><b>故语</b></div></div>`
  by('guyu').querySelector('.sx').append(titleLeaf)
  const entry=titleLeaf.querySelector('a')
  const cover=titleLeaf.querySelector('.ink-binding')
  const front=cover.querySelector('img')
  const px=n=>n.toFixed(2)+'px'
  const move=(el,x,y)=>style(el,'transform','translate3d('+px(x)+','+px(y)+',0)')
  let book=null,focusEntry=false
  function holdShelf(value){
    try{const w=shelf.contentWindow;if(w&&w.__dmBinding!==value)w.__dmBinding=value}catch{}
  }
  function readSpine(){
    try{
      const panel=shelf.contentDocument
      const slot=Number(panel?.querySelector('.vD .cnt b')?.textContent)-1
      const img=panel?.querySelectorAll('.vD .uc img')[slot]
      const d=shelf.contentWindow.__selectedVolume
      if(!d||d.slot!==slot||!img?.naturalWidth)return null
      const link=new URL(d.url)
      if(link.origin!=='https://duomei.site'||!/^\/(?:guyu\/[a-z0-9-]+|dalu)$/.test(link.pathname))return null
      const box=img.getBoundingClientRect(),frame=shelf.getBoundingClientRect()
      if(box.height<30)return null
      const isClass=link.pathname==='/guyu/meiyou-yujian'
      front.src=img.currentSrc||img.src
      titleLeaf.querySelector('small').textContent=d.kicker
      const heading=titleLeaf.querySelector('h3')
      heading.replaceChildren()
      for(const t of isClass?d.title.split(' '):[d.title]){
        const line=document.createElement('span')
        line.textContent=t
        heading.append(line)
      }
      titleLeaf.querySelector('p').textContent=d.desc
      titleLeaf.querySelector('.ink-sheet > span').textContent=isClass?'仅限同学 · 原站验证':'故语 · 多美'
      entry.textContent=isClass?'进入同学录 →':'继续阅读 →'
      entry.setAttribute('aria-label',entry.textContent+'《'+d.title+'》')
      entry.href=link.origin+link.pathname
      const width=titleLeaf.offsetWidth,height=titleLeaf.offsetHeight
      return {width,height,x:frame.x+box.x,y:frame.y+box.y,sx:box.width/width,sy:box.height/height}
    }catch{return null}
  }
  window.__openGuyuVolume=(keyboard=false)=>{
    if(!shelf.contentWindow?.__selectedVolume||!window.__pxScrollTo)return false
    window.__stopEmbFling?.()
    focusEntry=keyboard
    const tr=window.__guyuRun?.()
    if(!tr){holdShelf(false);return false}
    window.__smoothTo(Math.round(mix(tr.startY,tr.endY,.53)))
    return true
  }
  function openBook(p,a,b,w,h){
    const show=p>.105&&p<.883
    holdShelf(p>.093)
    if(p<=.093)book=null
    if(show&&!book){
      titleLeaf.hidden=false
      book=readSpine()
    }
    const rise=s(.118,.375,p),fold=s(.211,.449,p)
    const exit=s(.655,.919,p),next=s(.666,.939,p)
    const enabled=!!book&&p>.41&&p<.694
    titleLeaf.hidden=!(show&&book)
    if(titleLeaf.inert===enabled)titleLeaf.inert=!enabled
    if(enabled&&focusEntry){focusEntry=false;entry.focus({preventScroll:true})}
    const freeze=!!book&&p>.15
    if(shelf.inert!==freeze)shelf.inert=freeze
    style(shelf,'opacity',String(book?1-s(.13,.313,p):1-exit))
    style(a.querySelector('.head'),'opacity',String(book?1-s(.147,.323,p):1-exit))
    a.style.visibility=next===1?'hidden':'visible'
    a.style.pointerEvents=p<.69?'auto':'none'
    b.parentElement.classList.add('ink-reading')
    b.style.visibility=next>0?'visible':'hidden'
    b.style.pointerEvents=next>.9?'auto':'none'
    move(b,0,(1-next)*h)
    if(!show||!book)return
    // The right page is a real, focusable link, and the next section enters
    // only once this physical volume has started to leave the viewport.
    const {width,height,x,y,sx,sy}=book
    const spine=w<width*2.1?(w-width)*.52:w*.5
    const pxX=mix(x,spine,rise)+sin(pi*rise)*w*.033
    const pxY=mix(y,(h-height)*.5,rise)-sin(pi*rise)*h*.03-exit*h
    titleLeaf.style.transform='translate3d('+px(pxX)+','+px(pxY)+',0) rotate('+(-3*sin(pi*rise))+'deg) scale('+mix(sx,1,rise)+','+mix(sy,1,rise)+')'
    titleLeaf.style.opacity=String(s(.105,.134,p))
    cover.style.transform='rotateY('+(-177*fold)+'deg)'
  }

  // Ink goes dark before the river catches the letters. Their light mirror
  // folds back into the same six, image-filled footer glyphs.
  function river(p,a,b,w,h){
    // #stage > .sec is an isolated stacking context: moving its child alone
    // would let the entire footer cover Skill on the very first pixel.
    const lift=s(.115,.565,p),fill=s(.36,.672,p)
    const dry=s(.586,.823,p),letters=s(.303,.576,p)
    const show=s(.733,.875,p)
    const night=1-dry
    const q=1-lift
    a.style.visibility=q>.0001?'visible':'hidden'
    a.style.transform='translate3d(0,'+px(-h*.12*lift)+',0)'
    a.style.pointerEvents=p<.21?'auto':'none'
    b.parentElement.classList.add('ink-ending')
    b.style.visibility=p>.109?'visible':'hidden'
    b.style.pointerEvents=p>.8?'auto':'none'
    // Reveal the distant water first, then the bank. Keep this entirely
    // behind the actual footer controls, which remain selectable at rest.
    const swell=sin(pi*lift)
    const seam=100*q
    b.style.clipPath=lift===1?'none':'polygon(0 '+(seam+swell*4)+'%, 25% '+(seam+swell*1.7)+'%, 62% '+(seam-swell*2.5)+'%, 100% '+(seam-swell*4)+'%, 100% 100%,0 100%)'
    style(b,'--ink-copy',String(show))
    style(b,'--ink-light',String(1-s(.62,.835,p)))
    style(b,'--ink-solid',String(letters))
    style(b,'--ink-water',String(night))
    if(!dusk.style.backgroundImage)dusk.style.backgroundImage='url("img/parallax/yunyou-dusk-bg.webp")'
    style(b,'--ink-reflect',String(.62*s(.345,.55,p)*(1-s(.58,.835,p))))
    const dy=(1-fill)*h*.14
    move(dusk,0,dy*.41)
    move(word,0,dy)
    mirror.style.transform='translate3d('+px(13*sin(pi*fill))+',0,0) scaleY(-.53)'
    glint.style.transform='scaleX('+sin(pi*s(.34,.82,p))+')'
    glint.style.opacity=String(1-s(.56,.74,p))
    for(let i=0;i<lettering.length;i++){
      const arrive=s(.328+i*.026,.54+i*.026,p)
      style(lettering[i],'translate','0 '+px(48*(1-arrive)))
    }
  }


  function flow(id,p,from,to){
    const w=innerWidth,h=innerHeight
    surface.style.visibility='hidden'
    root.style.visibility='hidden'

    const a=from[0],b=to[0]
    const t=s(.15,.91,p)
    for(const el of [a,b]){
      el.style.transform='none';el.style.clipPath='none'
      el.style.maskImage='none';el.style.webkitMaskImage='none'
      el.style.visibility='visible'
    }
    a.style.pointerEvents=t>.4?'none':''
    b.style.pointerEvents=t<.6?'none':'auto'
    if(id==='skill-foot')return river(p,a,b,w,h)
    if(id==='guyu-xunji')return openBook(p,a,b,w,h)
    if(id==='xiaoji-kuaihuo'){
      // Hold the whole print for a deliberate reading interval. Then tint as
      // one sheet before letting the brush text land. Never shear a photograph.
      const fold=s(.413,.68,p),wash=s(.68,.797,p),arrive=s(.648,.883,p)
      a.inert=p>.413;b.inert=arrive<.99
      a.style.visibility=fold===1?'hidden':'visible'
      b.style.visibility=wash===0?'hidden':'visible'
      style(a,'opacity','1')
      for(const el of a.children)style(el,el.id==='cnav'?'--rail-show':'opacity',String(1-s(.50,.669,p)))
      style(a,'transform','none')
      style(a,'backgroundColor','#34251b')
      for(const el of a.children)style(el,'scale',String(1-.06*fold))
      style(a,'transformOrigin','50% 50%')
      style(b,'opacity','1')
      style(b,'backgroundColor','#34251b')
      for(const el of b.children)style(el,'opacity',String(wash))
      b.style.visibility=fold===1?'visible':'hidden'
      for(const [key,delay] of [['k1',0],['k2',.054]]){
        const u=s(.636+delay,.823+delay,p)
        style(by(key),'translate','0 '+(1-u)*7+'vh')
        style(by(key),'filter','opacity('+u+')')
      }
      style(by('ksig'),'filter','opacity('+arrive+')')
      return
    }else if(id==='yunyou-huiben'){
      // The actual cover is transparent above the skyline. Move that layer
      // separately while the gallery recedes and the sky brightens.
      const sky=s(.38,.73,p),hills=s(.095,.81,p),title=s(.62,.87,p)
      const cover='linear-gradient(180deg,rgba(248,242,230,'+sky+'),rgba(228,216,190,'+sky+'))'
      style(b,'background',cover)
      style(by('hbpost').querySelector('.veil'),'opacity',sky)
      style(post,'translate','0 '+(1-hills)*91+'vh')
      style(postCopy,'filter','opacity('+title+')')
      style(postCopy,'transform','translateY('+(1-title)*5+'vh)')
      style(postActions,'filter','opacity('+s(.68,.9,p)+')')
      style(a,'translate','0 '+(-9*t)+'vh')
      a.style.transform='none'
      if(t===1)style(b,'background','')
    }else{
      move(a,0,-t*h)
      move(b,0,(1-t)*h)
    }
    if(t===0)b.style.visibility='hidden'
    if(t===1)a.style.visibility='hidden'
  }
  function render(tr,p,from,to){
    if(flows.has(tr.id))return flow(tr.id,p,from,to)
    if(tr.id==='xunji-dalu')return landscape(p,from,to)
    begin(false)
    g.save()
    try{
      if(tr.type==='doors')hinges(p,from,to)
      else if(tr.type==='page-turn')page(p,to)
      else if(tr.id==='zaobao-xiaoji')lens(p,from,to)
      else if(tr.id==='huiben-color')fan(p,from,to)
    }finally{g.restore()}
  }
  window.dmScrollArt={render,reset,owns:id=>id==='xunji-dalu'||flows.has(id)}
})()
