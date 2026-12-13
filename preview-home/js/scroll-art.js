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
    }
    const img=images.get(name)
    return img.naturalWidth?img:null
  }
  // Decode images ahead of a fast fling, without forcing the entire site to load.
  const preload=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      for(const name of e.target.dataset.art.split(','))art(name)
      preload.unobserve(e.target)
    }
  },{rootMargin:'220% 0px'})
  for(const [id,names] of [['zaobao','parallax/wipe-desk-camera'],['xunji','parallax/wipe-mountain-clouds,parallax/dalu-ridge-fg'],['huiben','t/jn']]){
    by(id).dataset.art=names;preload.observe(by(id))
  }
  let W,H,D,R
  function begin(){
    W=innerWidth;H=innerHeight;D=Math.hypot(W,H);R=Math.min(devicePixelRatio||1,1.75,1550/Math.max(W,H))
    const width=Math.round(W*R),height=Math.round(H*R)
    if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height}
    g.setTransform(R,0,0,R,0,0)
    g.clearRect(0,0,W,H)
    surface.style.visibility='visible'
  }
  function reset(){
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
    if(!img)return
    wipe.style.visibility='hidden'
    const rise=s(.125,.43,p),zoom=s(.38,.83,p),open=s(.62,.947,p)
    const cx=W*(.43+.07*rise),cy=H*mix(1.55,.5,rise)
    const width=Math.max(W*1.32,H*1.46)*Math.pow(10,zoom)
    const r=width*.025
    const hole=open*D*.525
    for(const el of from){
      el.style.visibility=open>=1?'hidden':'visible'
      el.style.transform='perspective(1400px) translateY('+(-rise*5)+'%) rotateX('+rise*12+'deg) scale('+(1-rise*.12)+')'
    }
    for(const el of to){
      el.style.clipPath='none'
      el.style.visibility=open>0?'visible':'hidden'
      el.style.transform='scale('+(1.23-.23*open)+')'
      el.style.pointerEvents=open>.85?'auto':'none'
    }
    if(!rise||open>=1)return
    if(open>0){g.fillStyle='#1b1510';g.fillRect(0,0,W,H)}
    const shade=g.createLinearGradient(0,0,0,H)
    shade.addColorStop(0,'rgba(26,18,16,'+(.12*rise+.88*zoom)+')')
    shade.addColorStop(1,'rgba(34,19,10,'+rise+')')
    g.fillStyle=shade;g.fillRect(0,0,W,H)
    g.drawImage(img,cx-width*.39,cy-width*.26667,width,width*.5625)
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
    glow(cx,cy,D*.78,'255,235,184',.67*Math.exp(-Math.pow((p-.622)/.035,2)))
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
    for(let i=0;i<H;i+=3){
      const l=edge(i),r=crease(i),w=r-l
      const b=g.createLinearGradient(l-w*.36,0,r+w*.47,0)
      ;['#2f190000','#28180766','#c4a979','#fff9e7','#fffdf4','#e1cda9','#ae9068','#40280988','#381d0200'].forEach((c,j)=>b.addColorStop([0,.195,.197,.31,.475,.69,.743,.745,1][j],c))
      g.fillStyle=b;g.fillRect(l-w*.36,i,w*1.83,3.2)
    }
  }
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
  function landscape(p,from,to){
    const cloud=art('parallax/wipe-mountain-clouds'),ridge=art('parallax/dalu-ridge-fg')
    if(!cloud)return
    const t=s(.15,.94,p),wave=sin(pi*t)
    wipe.style.visibility='hidden'
    const cut=H*(1.27-1.65*t)
    to.forEach(el=>{
      el.style.visibility=t>0?'visible':'hidden'
      el.style.clipPath='inset('+clamp((cut-H*.025)/H)*100+'% 0 0)'
      el.style.transform='scale('+(1.16-.16*t)+')'
    })
    if(!wave)return
    for(let i=0;i<3;i++){
      const w=Math.max(W*1.44,H*1.74)*(1+i*.16)
      const x=(W-w)*.5+wave*(i===1?-.14:.12)*W
      const y=cut+(i-1)*H*.138*wave
      g.globalAlpha=[.55,1,.95][i]*s(0,.12,t)*(1-s(.84,1,t))
      g.drawImage(cloud,x,y-w*.292,w,w*.5625)
    }
    if(ridge){
      const w=Math.max(W,H*1.5)*1.25
      g.globalAlpha=s(.18,.5,t)*(1-s(.67,.91,t))
      g.drawImage(ridge,(W-w)*.4-t*.1*W,cut+H*.54-w*.5625,w,w*.5625)
    }
    g.globalAlpha=1
    // Three birds follow different arcs through the gap in the clouds.
    for(let j=0;j<3;j++){
      const x=W*(1.3-t*1.6+j*.085),y=cut-H*.16+H*.045*j
      const size=(11+12*t)*(1-j*.14)
      const lift=sin(30*t+j)*size*.58
      g.beginPath();g.moveTo(x-size,y-lift)
      g.quadraticCurveTo(x-size*.24,y-lift-3,x,y)
      g.quadraticCurveTo(x+size*.35,y-lift-4,x+size,y-lift)
      g.lineWidth=2;g.strokeStyle='#2d3536';g.stroke()
    }
  }
  // Keep quieter joins in the document's reading direction. Restore only
  // properties owned by this transition when a jump skips the last frame.
  const changed=new Map()
  function style(el,key,value){
    if(!el)return
    if(!changed.has(el))changed.set(el,new Map())
    const saved=changed.get(el)
    if(!saved.has(key))saved.set(key,el.style[key])
    el.style[key]=value
  }
  function restore(){
    for(const [el,props] of changed)for(const [key,value] of props)el.style[key]=value
    changed.clear()
  }
  const flows=new Set(['xiaoji-kuaihuo','guyu-xunji','yunyou-huiben','weiyan-skill','skill-foot'])
  const post=document.querySelector('#hbpost .cover')
  const postCopy=document.querySelector('#hbpost .copy')
  const postActions=document.querySelector('#hbpost .hb-actions')
  function flow(id,p,from,to){
    surface.style.visibility='hidden'
    root.style.visibility='hidden'
    for(const el of root.children)el.style.visibility='hidden'
    const a=from[0],b=to[0]
    const t=s(.15,.91,p)
    for(const el of [a,b]){
      el.style.transform='none';el.style.clipPath='none'
      el.style.maskImage='none';el.style.webkitMaskImage='none'
      el.style.visibility='visible'
    }
    a.style.pointerEvents=t>.4?'none':''
    b.style.pointerEvents=t<.6?'none':'auto'
    if(id==='xiaoji-kuaihuo'){
      // Let the photographs carry their horizontal momentum into the
      // running text. The two words travel independently of the backdrop.
      const out=s(.16,.67,p),slide=s(.26,.76,p)
      style(by('cards'),'transform','translate3d('+(-104*out)+'vw,'+(-5*out)+'vh,0) rotate('+(-4*sin(out*pi))+'deg)')
      style(by('cnav'),'filter','opacity('+(1-s(.16,.37,p))+')')
      style(a.querySelector('.head'),'translate',(-18*out)+'vw 0')
      const edge=(1-slide)*100,tilt=sin(slide*pi)*14
      b.style.clipPath='polygon('+(edge+tilt)+'% 0,100% 0,100% 100%,'+(edge-tilt)+'% 100%)'
      for(const [key,delay] of [['k1',0],['k2',.085]]){
        const u=s(.34+delay,.77+delay,p)
        style(by(key),'translate',(1-u)*98+'vw 0')
      }
      style(by('ksig'),'transform','translateY('+(1-s(.57,.86,p))*25+'vh)')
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
      // No foreground prop. A page either overlaps the shelf or follows
      // the previous page directly, with no extra zoom or fade to black.
      if(id==='skill-foot'){
        a.style.zIndex='23'
        a.style.transform='translateY('+(-100*t)+'%)'
        b.style.transform='translateY('+(1-t)*12+'%)'
        style(a,'boxShadow','0 20px 36px rgba(0,0,0,'+(.22*sin(pi*t))+')')
        if(t===1)a.style.visibility='hidden'
        return
      }
      const lift=id==='guyu-xunji'
      const y=(1-t)*innerHeight
      a.style.transform='translate3d(0,'+(lift?-t*innerHeight*.27:-t*innerHeight)+'px,0)'
      b.style.transform='translate3d(0,'+Math.floor(y)+'px,0)'
      if(lift)style(b,'boxShadow','0 -15px 40px rgba(15,10,6,.22)')
    }
    if(t===0)b.style.visibility='hidden'
    if(t===1)a.style.visibility='hidden'
  }
  function render(tr,p,from,to){
    if(flows.has(tr.id))return flow(tr.id,p,from,to)
    begin()
    g.save()
    try{
      if(tr.type==='doors')hinges(p,from,to)
      else if(tr.type==='page-turn')page(p,to)
      else if(tr.id==='zaobao-xiaoji')lens(p,from,to)
      else if(tr.id==='huiben-color')fan(p,from,to)
      else if(tr.id==='xunji-dalu')landscape(p,from,to)
      else if(tr.type==='rise-gate'){
        const t=s(.19,.94,p)
        g.globalAlpha=sin(pi*t)*.82
        const beam=g.createLinearGradient(0,H*.12,0,H*.9)
        beam.addColorStop(0,'#fff6d890');beam.addColorStop(1,'#ffdd8200')
        g.fillStyle=beam
        for(const [x,w] of [[.64,.03],[.69,.11],[.835,.038]]){
          const y=H*(1-s(.2,.48,p))
          g.beginPath();g.moveTo(W*x,y);g.lineTo(W*(x+w),y)
          g.lineTo(W*(x+w*3-.6*t),H);g.lineTo(W*(x-.64*t),H);g.fill()
        }
        glow(W*.72,H*(1.17-t),W*.64,'255,218,147',.6)
        scatter(t,68)
      }
    }finally{g.restore()}
  }
  window.dmScrollArt={render,reset}
})()
