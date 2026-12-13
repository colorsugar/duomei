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
  for(const [id,names] of [['zaobao','parallax/wipe-desk-camera'],['xunji','parallax/wipe-mountain-clouds,parallax/dalu-ridge-fg'],['huiben','t/jn,../huiben/img/cut-elephant,../huiben/img/cut-raft,../huiben/img/bd-guilin'],['xiaoji','parallax/wipe-crimson-plum'],['guyu','parallax/wipe-parchment-scroll']]){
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
  function scatter(t,n,petals=false){
    for(let i=0;i<n;i++){
      const z=.25+.75*(.5+.5*sin(i*43.37))
      const angle=i*2.4+t*5*z
      const x=W*((i*.61803)%1)+cos(angle)*W*.16
      const y=H*(1.25+(i*.371%1)*.86-t*(1.6+z*.95))
      const r=(petals?12:2)*z*(.6+t)
      if(y<0||y>H)continue
      g.save();g.translate(x,y);g.rotate(angle*2)
      if(petals){
        g.scale(.18+Math.abs(sin(angle*3)),1)
        g.fillStyle=['#ffb298','#b01714','#fddcd2','#eb4b35'][i%4]
        g.beginPath();g.moveTo(0,r);g.bezierCurveTo(-r,0,-r*.7,-r*1.4,0,-r*.66)
        g.bezierCurveTo(r*.6,-r*1.3,r,0,0,r);g.fill()
      }else disk(0,0,r,'#ffe0a4')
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
  function ribbon(p,tr){
    const t=s(.18,.94,p),a=sin(t*pi)
    if(a<.001)return
    const u=2*t-1,m=.52*t+.48*(.5+.5*Math.sign(u)*Math.abs(u)**1.85)
    const dy=(.78-1.64*m)*H
    const scale=1+a*(Math.max(1,H/W)*1.48-1)
    wipe.style.transform='translate3d('+((.5-t)*W*.21*a)+'px,'+dy+'px,0) rotate('+((t-.5)*16)+'deg) scale('+scale+')'
    g.globalAlpha=a
    scatter(t,64)
  }
  // Both chapters stay in the same coordinate system. Reveal the next
  // one through the object before it has passed the edges of the screen.
  function portal(from,to,t,path){
    wipe.style.visibility='hidden'
    by('px-fx-pshad').style.visibility='hidden'
    by('px-fx-tint').style.visibility='hidden'
    for(const el of from){
      el.style.visibility=t>=1?'hidden':'visible'
      el.style.transform='none'
      el.style.pointerEvents=t>.1?'none':''
    }
    for(const el of to){
      el.style.visibility=t>0?'visible':'hidden'
      el.style.clipPath=t>=1?'none':path
      el.style.webkitMaskImage=el.style.maskImage='none'
      el.style.transform='none'
      el.style.pointerEvents=t>.87?'auto':'none'
    }
  }
  function circlePath(r,x=W/2,y=H/2){
    return 'circle('+Math.ceil(r)+'px at '+x+'px '+y+'px)'
  }
  function through(x,y,r){
    if(r<=0)return
    g.save()
    g.globalCompositeOperation='destination-out'
    g.globalAlpha=1
    disk(x,y,r,'#000')
    g.restore()
  }
  function metal(r){
    const brass=g.createLinearGradient(-r,-r,r,r)
    ;['#40210c','#e7ac4f','#fff2bb','#ad702d','#45210a','#edc17a','#764219'].forEach((c,i)=>brass.addColorStop(i/6,c))
    return brass
  }
  function hoop(r,w,col){
    g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  function compass(p,from,to){
    const map=art('parallax/wipe-parchment-scroll')
    if(!map)return
    const up=s(.09,.39,p),turn=s(.25,.75,p),travel=s(.36,.96,p)
    const open=s(.615,.948,p),x=W*.5,y=H*(1.45-.95*up)
    const w=Math.max(W*1.28,H*1.48)*Math.exp(travel*2.32)
    const r=w*.046, hole=open*D*.52
    portal(from,to,open,circlePath(hole))
    if(!up||open===1)return
    g.fillStyle='rgba(13,16,21,'+(.52*up+.48*s(.4,.615,p))+')'
    g.fillRect(0,0,W,H)
    g.save();g.translate(x,y);g.rotate((1-up)*-.25)
    g.drawImage(map,-w*355/900,-w*287/900,w,w*.5625)
    g.scale(1,.84+.16*turn)
    const b=(r+hole*1.09+Math.hypot(r-hole*1.09,r*.17))*.5
    const gold=metal(b)
    disk(0,0,b*1.065,gold)
    disk(0,0,b*.977,'#19262c')
    const depth=g.createRadialGradient(0,0,0,0,0,b*.96)
    depth.addColorStop(0,'#39616a');depth.addColorStop(.8,'#10242a');depth.addColorStop(1,'#050e14')
    disk(0,0,b*.97,depth)
    g.rotate(turn*.94-.67)
    for(const k of [.97,.91,.733,.69,.51,.31])hoop(k*b,Math.max(.45,b*.006),gold)
    for(let j=0;j<120;j++){
      const a=j*tau/120,inner=j%5?.916:.845
      line(b*inner*cos(a),b*inner*sin(a),b*.97*cos(a),b*.97*sin(a),b*.008,gold)
    }
    g.font='500 '+(b*.115)+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f7d388'
    for(const label of ['N','NE','E','SE','S','SW','W','NW']){
      g.fillText(label,0,-.806*b);g.rotate(pi/4)
    }
    g.save();g.rotate(-turn*2.13)
    g.globalAlpha=1-s(.595,.75,p)
    for(let i=0;i<16;i++){
      const len=(i%2?.35:i%4?.48:.674)*b
      g.rotate(pi/8)
      for(const sign of [-1,1]){
        g.beginPath();g.moveTo(0,-len);g.lineTo(b*.082*sign,-b*.132);g.lineTo(0,0);g.closePath()
        g.fillStyle=sign>0?'#9b642d':'#f4dfa3';g.fill()
      }
    }
    g.restore()
    g.save();g.rotate(-.96+turn*6.2+sin(turn*16)*.29)
    g.globalAlpha=1-s(.6,.73,p)
    for(const color of ['#bf331e','#fff2bf']){
      g.beginPath();g.moveTo(0,-b*.72);g.lineTo(b*.08,0);g.lineTo(-b*.08,0);g.closePath()
      g.fillStyle=color;g.fill();g.rotate(pi)
    }
    disk(0,0,b*.105,gold);disk(0,0,b*.048,'#502314')
    g.restore();g.restore()
    through(x,y,hole)
    glow(x,y,b*.9,'255,202,103',.73*Math.exp(-(((p-.64)/.042)**2)))
  }

  // Paper-cut river set. Anchor the camera at the actual hollow of the hill.
  function river(p,from,to){
    const hill=art('../huiben/img/cut-elephant'),raft=art('../huiben/img/cut-raft')
    const back=art('../huiben/img/bd-guilin')
    if(!hill||!raft||!back)return
    const rise=s(.10,.415,p),fly=s(.425,.97,p),sky=s(.135,.425,p)
    const entry=s(.49,.84,p)
    const w=Math.max(W*.95,H*.69)*Math.exp(fly*Math.log(7.5*D/Math.max(W*.95,H*.69)))
    const x=W*(.64-.14*s(.25,.65,p)),y=H*(1.53-.94*rise-.09*fly)
    const r=entry*D*.72
    portal(from,to,entry,circlePath(r,x,y))
    if(!rise||fly===1)return
    const water=y+w*.077
    g.save()
    g.globalAlpha=sky
    const skyColor=g.createLinearGradient(0,0,0,H)
    skyColor.addColorStop(0,'#121e37');skyColor.addColorStop(.50,'#466084');skyColor.addColorStop(.78,'#e9bf9e')
    g.fillStyle=skyColor;g.fillRect(0,0,W,H)
    for(let i=0;i<85;i++){
      const sx=(i*.618%1)*W,sy=(i*.341%1)*H*.52
      disk(sx,sy,.4+Math.abs(sin(i*3.4+p*6)), '#ffedc8aa')
    }
    const far=Math.max(W*1.16,H*1.49)*(1+fly*.24)
    const horizon=H*(.65+.3*(1-rise))
    g.drawImage(back,W*.69-far*.61,horizon-far*.426,far,far*.426)
    glow(W*.71,horizon-far*.34,H*.17,'255,220,165',.32)
    const lake=g.createLinearGradient(0,water,0,water+H*.4)
    lake.addColorStop(0,'#6f9884');lake.addColorStop(1,'#102f32')
    g.fillStyle=lake;g.fillRect(0,water,W,Math.max(0,H-water))
    for(let i=0;i<90;i++){
      const u=water+(i*.647%1)*H*.42,v=W*((i*.331+p*.24)%1)
      line(v,u,v+6+14*cos(i),u,1,'#f2cf8166')
    }
    g.restore()
    // The paper cliff and boat occlude the boundary of the changing sky.
    if(r>0){
      // Feather the distant vista inside the natural stone arch.
      g.save()
      g.globalCompositeOperation='destination-out'
      const dissolve=g.createRadialGradient(x,y,0,x,y,r)
      dissolve.addColorStop(0,'#000')
      dissolve.addColorStop(.25+.68*entry,'#000')
      dissolve.addColorStop(1,'#0000')
      disk(x,y,r,dissolve)
      g.restore()
    }
    g.drawImage(hill,x-.645*w,y-.413*w,w,w*.564)
    const boat=s(.195,.743,p)
    const bw=Math.min(.65*W,.43*H)*(1+.85*boat)
    const bx=mix(-bw,W+bw*.12,boat),by=water-bw*.34+H*.053+sin(p*33)*3
    g.save()
    g.translate(bx,by+bw*.92)
    g.scale(1,-1)
    g.globalAlpha=.25
    g.drawImage(raft,0,0,bw,bw/2)
    g.restore()
    glow(bx+bw*.82,by+bw*.22,bw*.19,'255,165,63',.74)
    g.save();g.translate(bx,by);g.rotate(.024*sin(p*31))
    g.drawImage(raft,0,0,bw,bw/2);g.restore()
    glow(x,y,D*.3,'255,232,170',.25*sin(pi*entry))
  }

  // A plum flower grows through the foreground ribbon. Its golden stamens
  // open radially, exposing the lettering through the centre.
  function blossom(p,from,to){
    const silk=art('parallax/wipe-crimson-plum')
    if(!silk)return
    const t=s(.12,.91,p),rise=s(.11,.47,p),zoom=s(.385,.866,p)
    const x=W*(.32+.18*rise),y=H*(1.46-.96*rise)
    const open=s(.52,.942,p),gap=D*.71*open
    portal(from,to,open,circlePath(gap))
    if(!t||open===1)return
    const size=Math.min(W,H)*.32+D*1.38*zoom*zoom
    const w=Math.max(W*1.5,H*1.32)*(1+.85*zoom)
    g.fillStyle='rgba(86,7,10,'+(.44*rise+.56*s(.39,.58,p))+')'
    g.fillRect(0,0,W,H)
    g.drawImage(silk,x-w*.32,y-w*.28,w,w*.5625)
    g.save();g.translate(x,y);g.rotate(-.84+t*1.43)
    for(let layer=0;layer<3;layer++){
      const k=(1-layer*.218)*(.55+.45*s(.17+layer*.073,.48+layer*.055,p))
      const r=size*k
      g.rotate(.53+layer*(1-zoom)*.18)
      for(let i=0;i<5;i++){
        g.rotate(tau/5)
        g.save();g.scale(.93+.07*sin(i*17+layer),.92+.08*cos(i*21+layer))
        const c=g.createLinearGradient(0,0,0,-r)
        c.addColorStop(0,'#5f0017');c.addColorStop(.6,layer===1?'#be1427':'#db2931')
        c.addColorStop(.95,'#f3644c');c.addColorStop(1,'#ffb17d')
        g.beginPath();g.moveTo(0,0)
        g.bezierCurveTo(-r*.85,-r*.62,-r*.39,-r*1.15,0,-r*.942)
        g.bezierCurveTo(r*.46,-r*1.16,r*.77,-r*.49,0,0)
        g.fillStyle=c;g.fill();g.strokeStyle='#ffd3a355';g.lineWidth=.9;g.stroke()
        for(let j=-4;j<=4;j++){
          g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(j*r*.028,-r*.48,j*r*.08,-r*(.855-.008*j*j))
          g.strokeStyle='#ffdfb526';g.stroke()
        }
        g.restore()
      }
    }
    for(let j=0;j<42;j++){
      g.rotate(tau/42)
      const r=size*(.202+.043*sin(j*98))+gap
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-.07*r,-r*.7,0,-r)
      g.strokeStyle='#ffe5a7c0';g.lineWidth=Math.max(1,size*.004);g.stroke()
      disk(0,-r,size*.013,'#ffe69f')
    }
    g.restore()
    if(gap>0){
      // The aperture follows the five petals and straightens as it fills the screen.
      g.save()
      g.translate(x,y);g.rotate(t*.7)
      g.globalCompositeOperation='destination-out'
      g.beginPath()
      for(let j=0;j<=120;j++){
        const a=tau*j/120
        const k=gap*(.82-.17*cos(5*a)*(1-open))
        g.lineTo(k*cos(a),k*sin(a))
      }
      g.closePath();g.fillStyle='#000';g.fill()
      g.restore()
    }
    g.globalAlpha=sin(pi*t)
    scatter(t,85,true)
  }

  function render(tr,p,from,to){
    begin()
    g.save()
    try{
      if(tr.type==='doors')hinges(p,from,to)
      else if(tr.id==='xiaoji-kuaihuo')blossom(p,from,to)
      else if(tr.id==='guyu-xunji')compass(p,from,to)
      else if(tr.id==='yunyou-huiben')river(p,from,to)
      else if(tr.type==='page-turn')page(p,to)
      else if(tr.id==='zaobao-xiaoji')lens(p,from,to)
      else if(tr.id==='huiben-color')fan(p,from,to)
      else if(tr.id==='xunji-dalu')landscape(p,from,to)
      else if(tr.type==='wipe')ribbon(p,tr)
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
