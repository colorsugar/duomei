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
  let current = 0, ticket = 0
  function caption() {
    label.innerHTML = '<small>0'+(current+1)+' / 03</small>'+views[current][0]
  }
  caption()
  async function change(dir) {
    const id = ++ticket, next = (current + dir + views.length) % views.length
    const im = new Image()
    im.alt = ''
    const src = next===1 && innerWidth<innerHeight ? 'gl2-bg-m' : views[next][1]
    im.src = 'img/'+src+'.webp'
    try { await im.decode() } catch { if(id===ticket) label.textContent='未能载入，请重试'; return }
    if(id!==ticket)return
    current = next
    $('#ov').classList.toggle('night',current===1)
    caption()
    frame.append(im)
    if(!reduced.matches) {
      const edge = dir>0?'100%':'0%'
      await im.animate([{clipPath:'circle(0% at '+edge+' 58%)',transform:'scale(1.09)'},
        {clipPath:'circle(155% at '+edge+' 58%)',transform:'scale(1)'}],
        {duration:1050,easing:'cubic-bezier(.3,.05,.16,1)'}).finished
    }
    if(ticket===id)frame.replaceChildren(im)
  }
  $('.land-tools button').onclick=()=>change(-1)
  $('.land-tools button:last-child').onclick=()=>change(1)
  let touch
  scene.addEventListener('touchstart',e=>{
    touch=e.touches.length===1 && !e.target.closest('button,a') ? e.touches[0] : null
  },{passive:true})
  scene.addEventListener('touchend',e=>{
    if(!touch)return
    const end=e.changedTouches[0], dx=end.clientX-touch.clientX
    if(Math.abs(dx)>Math.max(50,1.7*Math.abs(end.clientY-touch.clientY))) change(dx<0?1:-1)
    touch=null
  },{passive:true})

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
    if(visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(draw)
    else ctx.clearRect(0,0,air.width,air.height)
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(scene)
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',sync)
})()
