(()=>{'use strict'
const $=id=>document.getElementById(id),screen=$('scene'),view=$('view')
const pts=[
[360,340,'金穗王都','艾维诺尔','沿粮河冲积平原兴起，道路连通西岸主港。',-.59,.31,211],
[455,400,'粮河桥头堡','渡口要塞','双塔石桥与桥头堡，守着粮河的渡口。',-.76,.49,216],
[250,480,'世界树森林入口','森林关隘','巨树与石门之间，树冠路延伸入林。',.39,.44,230],
[390,185,'炉环山口与魔晶矿','山口要塞','山城依矿脉而立，熔炉的烟柱与齿轮塔相望。',-1.16,.35,228],
[430,55,'冰封帝都遗址','远古遗迹','冰层中可见城墙、大道与宫顶轮廓。',-2.69,.40,214]
]
const rm=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),tau=2*Math.PI
let index=0,cam,gl,mesh,active=true,raf=0,tween,needs=true,chartMode=false
const touches=new Map(),coarse=matchMedia('(pointer:coarse)').matches||innerWidth<700
let lod=coarse?1.5:1.6,slows=0
function dest(i){
 const [a,b,,,,yaw,pitch,radius]=pts[i]
 return [1280*a/1100,b,yaw,pitch,radius]
}
function label(){
 const [, ,name,kind,copy]=pts[index]
 $('name').textContent=name;$('text').textContent=copy
 $('kind').textContent=kind;$('num').textContent=String(index+1).padStart(2,'0')
 Array.from($('steps').children).forEach((b,j)=>j===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))
}
pts.forEach((row,i)=>{
 const b=document.createElement('button');b.setAttribute('aria-label','前往'+row[2])
 b.title=row[2];b.onclick=()=>visit(i);$('steps').append(b)
})
function chart(){
 const i=$('chart'),w=innerWidth,h=innerHeight,ww=Math.max(w,h*16/9),hh=ww*9/16
 const x=cam[0]/1280,y=cam[1]/720
 const u=clamp(w*.5-ww*x,w-ww,0),v=clamp(h*.48-hh*y,h-hh,0)
 Object.assign(i.style,{width:ww+'px',height:hh+'px',left:u+'px',top:v+'px'})
 Object.assign($('cursor').style,{left:(u+x*ww)+'px',top:(v+y*hh)+'px'})
}
function fallback(){
 chartMode=true;tween=null;cancelAnimationFrame(raf);raf=0;cam=dest(index)
 document.body.dataset.render='chart';$('mode').textContent='平 面 图 览'
 view.setAttribute('aria-label','平面地图。使用左右方向键切换地点。')
 chart()
}
function close(){
 if(parent!==window)parent.postMessage({type:'dm-realm-close'},location.origin==='null'?'*':location.origin)
}
$('back').onclick=close
$('back').dataset.ready='yes'
function request(){
 needs=true
 if(chartMode)return chart()
 if(!raf&&active&&!document.hidden&&mesh)raf=requestAnimationFrame(render)
}
function visible(){
 if(document.hidden||!active){cancelAnimationFrame(raf);raf=0;touches.clear()}
 else if(needs||tween)request()
}
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{active=e.isIntersecting;visible()}).observe(view)
document.addEventListener('visibilitychange',visible)
addEventListener('pagehide',()=>{active=false;visible()})
addEventListener('pageshow',()=>{active=true;visible()})
addEventListener('resize',request)
function travel(to,time=900){
 if(!mesh||rm.matches||chartMode){cam=to;tween=null}
 else{
  to[2]=cam[2]+Math.atan2(Math.sin(to[2]-cam[2]),Math.cos(to[2]-cam[2]))
  tween={from:cam.slice(),to,t:performance.now(),time}
 }
 request()
}
function visit(i){
 index=(i+pts.length)%pts.length;label();travel(dest(index))
}
$('next').onclick=()=>visit(index+1)
$('prev').onclick=()=>visit(index-1)
$('reset').onclick=()=>travel(dest(index),470)
function stopFlight(){
 if(tween){cam[0]=tween.to[0];cam[1]=tween.to[1];tween=null}
}
function zoom(f){
 if(chartMode)return
 stopFlight();const z=cam.slice();z[4]=clamp(z[4]*f,126,490);travel(z,240)
}
$('plus').onclick=()=>zoom(.78)
$('minus').onclick=()=>zoom(1/.78)
function turn(dx,dy){
 stopFlight();cam[2]-=dx;cam[3]=clamp(cam[3]+dy,.29,1.32);request()
}
addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();close();return}
 if(e.altKey||e.ctrlKey||e.metaKey)return
 let k=e.key
 if(chartMode||e.target.closest('button')){
  if(k==='ArrowLeft')k='PageUp'
  if(k==='ArrowRight')k='PageDown'
 }
 const fn={PageDown:()=>visit(index+1),PageUp:()=>visit(index-1),Home:()=>travel(dest(index)),ArrowLeft:()=>turn(-.17,0),ArrowRight:()=>turn(.17,0),ArrowUp:()=>turn(0,.1),ArrowDown:()=>turn(0,-.1),'+':()=>zoom(.8),'=':()=>zoom(.8),'-':()=>zoom(1.25)}[k]
 if(fn){e.preventDefault();fn()}
})
view.onpointerdown=e=>{
 if(chartMode||e.button!==0)return
 view.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY])
 $('hint').hidden=true
}
view.onpointermove=e=>{
 const a=touches.get(e.pointerId)
 if(!a)return
 if(touches.size===1)turn((e.clientX-a[0])*4/Math.max(innerWidth,414),(e.clientY-a[1])*1.65/Math.max(innerHeight,480))
 if(touches.size===2){
  const b=Array.from(touches.values()).find(b=>b!==a)
  const d=Math.hypot(b[0]-e.clientX,b[1]-e.clientY)
  if(d>15){stopFlight();cam[4]=clamp(cam[4]*Math.hypot(b[0]-a[0],b[1]-a[1])/d,126,490);request()}
 }
 a[0]=e.clientX;a[1]=e.clientY
}
view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>touches.delete(e.pointerId)
view.addEventListener('wheel',e=>{
 if(chartMode||e.ctrlKey)return
 e.preventDefault();stopFlight();cam[4]=clamp(cam[4]*Math.exp(clamp(e.deltaY*.0016,-.4,.4)),126,490);request()
},{passive:false})

// Tabletop landmark miniatures, symbolic rather than scale reconstructions.
// Silhouettes and materials follow the five named records in chaoji/world.json & cities.json.
function landmark(i,x0,y0,z0,out){
 const gold=0xdaa954,ink=0x26313d,ivory=0xf3e8c8,copper=0xb65c2e
 const base=i===0?0xd9c7a0:i===1?0xc4b08a:i===2?0x5a6b48:i===3?0x6d7168:0x9eb4c0
 const roof=[0xc4a050,0x8a6b3a,0x3f6b52,0xb87333,0xd7e8f0][i]
 const tri=(p,q,r,c,v)=>{
  for(const a of [p,q,r]){
   const light=v*(.73+.27*clamp((a[1]-1.5)*.29,0,1))
   out.push(x0+a[0],y0+a[1],z0+a[2],(c>>16)*light/255,((c>>8)&255)*light/255+.012,(c&255)*light/255+(1-light)*.08)
  }
 }
 function band(x,z,y,b,a,h,c,n=12,rot=0,k=1){
  const p=(j,w,H)=>[x+Math.cos(rot+tau*j/n)*w,H,z+Math.sin(rot+tau*j/n)*w*k]
  for(let j=0;j<n;j++){
   const A=p(j,b,y),B=p(j+1,b,y),C=p(j+1,a,y+h),D=p(j,a,y+h)
   const phi=rot+tau*(j+.5)/n,sun=Math.cos(phi+2.28),light=.76+sun*.34+.09*Math.min(1,(b-a)/(h||1))
   tri(A,B,C,c,light);tri(A,C,D,c,light)
   if(a>0)tri(C,D,[x,y+h,z],c,1.15)
  }
 }
 function box(x,z,y,w,d,h,c){band(x,z,y,w*.707,w*.707,h,c,4,Math.PI/4,d/w)}
 function dome(x,z,y,r,c){
  for(let l=0;l<5;l++)band(x,z,y+r*Math.sin(l*.314),r*Math.cos(l*.314),r*Math.cos((l+1)*.314),r*(Math.sin((l+1)*.314)-Math.sin(l*.314)),c,14)
  band(x,z,y+r,.33,0,3.6,ivory,6)
 }
 function spire(x,z,r,h){
  band(x,z,.5,r*1.04,r,h-1,base,8)
  band(x,z,h-2.8,r*1.016,r*1.016,1.44,0x594d46,8)
  for(let j=0;j<8;j++)band(x+r*Math.cos(j*.7854),z+r*Math.sin(j*.7854),h-2.85,r*.125,r*.115,1.53,ivory,4)
  band(x,z,h-.5,r*1.1,r*1.1,.58,ivory,8)
  band(x,z,h,r*1.25,0,r*2.3,roof,8)
  band(x,z,h+r*2.3,.16,0,1.85,gold,4)
 }
 band(0,0,-34,.15,.92,30,gold,8)
 band(0,0,-7,.65,2.3,3,gold,10)
 band(0,0,-4,2.4,10,1.5,0x473424,32)
 band(0,0,-2.5,10,12,.39,gold,48)
 band(0,0,-2.11,12,16,1.28,ink,48)
 band(0,0,-.83,16,17,.41,gold,48)
 band(0,0,-.42,17,17.8,.53,ink,48)
 band(0,0,.1,18,18,.72,gold,48)
 band(0,0,.82,17.9,16.6,.64,0x445354,48)
 band(0,0,1.46,16.7,16.7,.18,0xf4ce84,48)
 band(0,0,1.64,16.3,16.3,.1,i===1?0x347686:i===4?0x9db8c7:0x52543e,48)
 if(i===0){
  for(let j=0;j<24;j++){
   const x=Math.cos(tau*j/24),z=Math.sin(tau*j/24)
   const r=j%4===0?12.6:13
   box(x*r,z*r,1.7,2,2,2.9+(j%3)*.65,base)
   band(x*r,z*r,4.6+(j%3)*.65,1.64,0,2.1,roof,4,.785)
   if(j%3===0)spire(9*x,9*z,1.28,9+(j%2)*1.7)
  }
  band(0,0,1.7,8.3,8.3,3.1,base,8)
  band(0,0,4.8,7.7,7.7,.8,ivory)
  band(0,0,5.6,6.2,6.2,5.1,0x4a443b)
  for(let j=0;j<18;j++)band(Math.cos(tau*j/18)*6.4,Math.sin(tau*j/18)*6.4,5.55,.4,.32,5.2,ivory,5)
  band(0,0,10.7,7.4,6.9,.84,ivory)
  band(0,0,11.54,6.9,5.4,2.2,gold)
  band(0,0,13.74,4.9,4.9,2.05,0x77533b,14)
  for(let j=0;j<18;j++)band(Math.cos(tau*j/18)*4.89,Math.sin(tau*j/18)*4.89,13.7,.31,.3,2.1,ivory,4)
  band(0,0,15.41,5.26,5.26,.48,ivory,16)
  dome(0,0,15.7,5.2,gold)
 }else if(i===1){
  for(const x of [-10,10]){
   box(x,0,1.65,5,8,4.4,base);spire(x,0,3.2,12)
  }
  for(const z of [-1.9,1.9]){
   for(let j=-14;j<=14;j++){
    const y=Math.sqrt(Math.max(0,1-(j/8)**2))*4.8
    box(j,z,1.7+y,1.05,.8,5.65-y,base)
   }
   box(0,z,7.3,29,.96,.49,gold)
  }
  box(0,0,6.65,28,4,.6,ivory)
  for(const s of [-1,1])for(let j=0;j<6;j++)box((j*3.3-8.25),s*(5+j*.8),1.83,2.2,.27,.08,0xa3f1db)
  for(let j=-7;j<8;j+=2)for(const s of [-1,1])box(j,s*2,7.65,.23,.23,.96,ivory)
 }else if(i===2){
  band(0,0,1.7,4.4,1.22,16,0x84623b,7)
  for(let j=0;j<21;j++){
   const r=11.2-.48*j,x=Math.sin(j*2.4)*r,z=Math.cos(j*2.4)*r,y=10+j*.46
   const l=[0x588756,0x8ba84e,0xacbd53,0x597d45,0xb6bf60][j%5]
   band(x,z,y,1.0,5,3,l,7);band(x,z,y+3,5,2.3,3.6,l,7)
   if(j<7)band(x,z,1.7,1,0,6,0x4a7838,6)
  }
  box(-8,8,1.7,1.4,2,6,ivory);box(-3,8,1.7,1.4,2,6,ivory);box(-5.5,8,7.7,7.2,2,1.2,gold)
 }else if(i===3){
  for(let j=0;j<14;j++){
   const x=Math.cos(j*.45)*11,z=Math.sin(j*.45)*11,h=6+(j%4)*2.6
   box(x,z,1.7,3.6,4.2,h*.63,base);band(x,z,1.7+h*.63,2.5,1,.92,copper,6)
   if(j%2===0){band(x,z,h*.62+2,1.25,.84,6,0x845039,8);band(x,z,h*.62+8,1.1,1.1,.69,gold,8)}
  }
  band(0,0,1.6,5.5,5.2,13,base,9);dome(0,0,14.6,5.2,copper)
  for(let j=0;j<12;j++)box(5.57*Math.cos(j*.524),5.57*Math.sin(j*.524),12,1.5,1.5,3,gold)
 }else{
  for(let j=0;j<18;j++){
   const r=5+(j%4)*2.6,x=Math.sin(j*2.4)*r,z=Math.cos(j*2.4)*r
   spire(x,z,1.65,6+(j%5)*2.6)
  }
  spire(0,0,3.34,18)
  for(let j=0;j<20;j++)band(14*Math.sin(j*.314),14*Math.cos(j*.314),1.5,2.4,.2,3+j%6,0x8fcade,4)
 }
}

const vert=`
attribute vec3 a;
attribute vec3 pigment;
varying vec3 color;
uniform vec3 focus;
uniform vec4 angles;
uniform vec4 proj;
varying vec2 uv;
varying float depth;
void main(){
 color=pigment;
 vec3 d=a-focus;
 float right=d.x*angles.x-d.z*angles.y;
 float back=d.x*angles.y+d.z*angles.x;
 float up=d.y*angles.z-back*angles.w;
 float z=proj.z-d.y*angles.w-back*angles.z;
 gl_Position=vec4(right*proj.x,up*proj.y-.02*z,z*1.001-2.001,z);
 uv=a.xz/vec2(1280.,720.);depth=z;
}`
const frag=`
precision highp float;
varying vec2 uv;
varying float depth;
varying vec3 color;
uniform sampler2D tex;
uniform float radius;
void main(){
 vec3 c=texture2D(tex,uv).rgb;
 float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
 float range=clamp((depth-radius+125.)/595.,0.,1.);
 float aerosol=pow(range,1.68);
 c=c*vec3(1.11,1.04,.95)+vec3(.007,.018,.022);
 c=mix(c,vec3(.094,.29,.37),smoothstep(.0,.78,range)*.2);
 float fringe=1.-smoothstep(.0,.037,border);
 c=mix(c,vec3(.055,.21,.28),fringe);
 if(color.r>=0.) {
   c=color;
   aerosol=clamp(aerosol*1.65,0.,1.);
 }
 vec3 haze=mix(vec3(.55,.71,.75),vec3(.97,.877,.75),aerosol);
 c=mix(c,haze,clamp(aerosol*1.3,0.,1.));
 gl_FragColor=vec4(c,1.-smoothstep(.84,1.,range));
}`
function shader(type,src){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 return s
}
function makeMesh(tex,himg){
 let pg=gl.createProgram()
 gl.attachShader(pg,shader(gl.VERTEX_SHADER,vert));gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(pg)
 if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg))
 gl.useProgram(pg)
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 c.width=himg.width;c.height=himg.height;ctx.drawImage(himg,0,0)
 const m=ctx.getImageData(0,0,c.width,c.height).data
 const high=(x,y)=>{
  const u=clamp(x*511/1280,0,510.999),v=clamp(y*287/720,0,286.999),a=u%1,b=v%1
  const p=4*(Math.floor(v)*512+Math.floor(u))
  return ((m[p]*(1-a)+m[p+4]*a)*(1-b)+(m[p+2048]*(1-a)+m[p+2052]*a)*b)*48/255*.96
 }
 const nx=coarse?256:320,ny=coarse?144:180,stride=nx+3
 const coords=new Float32Array(stride*(ny+3)*3),indices=new Uint16Array((nx+2)*(ny+2)*6)
 let t=0,s=0
 for(let j=-1;j<=ny+1;j++)for(let i=-1;i<=nx+1;i++){
  const x=i<0?-2200:i>nx?3480:i*1280/nx
  const y=j<0?-2200:j>ny?2920:j*720/ny
  coords[t++]=x;coords[t++]=i<0||j<0||i>nx||j>ny?0:high(x,y);coords[t++]=y
  if(i>nx||j>ny)continue
  const k=(j+1)*stride+i+1
  indices[s++]=k;indices[s++]=k+stride;indices[s++]=k+1
  indices[s++]=k+1;indices[s++]=k+stride;indices[s++]=k+stride+1
 }
 const buffer=(target,data)=>{const key=gl.createBuffer();gl.bindBuffer(target,key);gl.bufferData(target,data,gl.STATIC_DRAW);return key}
 const architecture=[]
 pts.forEach((_,i)=>{
  const [x,z]=dest(i)

  let seat=high(x,z)
  for(let k=0;k<24;k++)seat=Math.max(seat,high(x+Math.cos(k*tau/24)*17,z+Math.sin(k*tau/24)*17))
  landmark(i,x,seat+.7,z,architecture)

 })
 const colors=gl.getAttribLocation(pg,'pigment')
 const monuments=buffer(gl.ARRAY_BUFFER,new Float32Array(architecture))
 const land=buffer(gl.ARRAY_BUFFER,coords);buffer(gl.ELEMENT_ARRAY_BUFFER,indices)
 const slot=gl.getAttribLocation(pg,'a')
 gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,3,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const key of [gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_S])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,tex)
 if(gl.getError()!==gl.NO_ERROR)throw Error('texture unavailable')
 gl.enable(gl.DEPTH_TEST)
 const uniform=s=>gl.getUniformLocation(pg,s)
 const focus=uniform('focus'),angles=uniform('angles'),proj=uniform('proj'),radius=uniform('radius')
 return ()=>{
  const w=innerWidth||1,h=innerHeight||1,dpr=Math.min(lod,devicePixelRatio,Math.sqrt(1420000/(w*h)))
  const W=Math.ceil(w*dpr),H=Math.ceil(h*dpr)
  if(screen.width!==W||screen.height!==H){screen.width=W;screen.height=H;gl.viewport(0,0,W,H)}
  const [x,y,yaw,pitch,r]=cam,F=clamp(1.7+.26*(w/h),1.8,2.35)
  view.style.backgroundPosition=(50+Math.sin(yaw+.37)*49)+'% '+clamp(62+pitch*110,20,100)+'%'
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(focus,x,high(x,y)+8,y)
  gl.uniform4f(angles,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
  gl.uniform4f(proj,F*h/w,F,r,0);gl.uniform1f(radius,r)
  gl.bindBuffer(gl.ARRAY_BUFFER,land);gl.vertexAttribPointer(slot,3,gl.FLOAT,false,0,0)
  gl.disableVertexAttribArray(colors);gl.vertexAttrib3f(colors,-1,-1,-1)
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  gl.bindBuffer(gl.ARRAY_BUFFER,monuments);gl.vertexAttribPointer(slot,3,gl.FLOAT,false,24,0)
  gl.enableVertexAttribArray(colors);gl.vertexAttribPointer(colors,3,gl.FLOAT,false,24,12)
  gl.drawArrays(gl.TRIANGLES,0,architecture.length/6)
  $('needle').style.transform='rotate('+yaw+'rad)'
 }
}
let last=0
function render(now){
 raf=0
 if(!active||document.hidden||!mesh||chartMode)return
 if(tween){
  const {from,to,t,time}=tween,u=clamp((now-t)/time,0,1),k=u*u*(3-2*u)
  cam=from.map((a,j)=>a+(to[j]-a)*k)
  if(from[0]!==to[0]){cam[4]+=100*Math.sin(Math.PI*k);cam[3]+=.18*Math.sin(Math.PI*k)}
  if(u===1)tween=null
 }
 if(now-last>46&&now-last<240&&(tween||touches.size)&&++slows===5)lod=coarse?1:1.18
 last=now;mesh();needs=false
 if(document.body.dataset.render!=='mesh'){document.body.dataset.render='mesh';$('mode').textContent='山 河 漫 游'}
 if(tween)request()
}
async function init(){
 label();cam=dest(0)
 try{
  gl=screen.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:false,powerPreference:'low-power'})
  if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2560)return fallback()
  screen.addEventListener('webglcontextlost',fallback)
  const image=async path=>{const i=new Image();i.src=path;await i.decode();return i}
  const [surface,high]=await Promise.all([image('surface.webp'),image('relief.png')])
  if(chartMode)return
  mesh=makeMesh(surface,high)
  if(!rm.matches&&!index){cam[2]-=.41;cam[3]+=.22;cam[4]+=128;travel(dest(0),1250)}
  else request()
 }catch(_){fallback()}
}
init()
})()
