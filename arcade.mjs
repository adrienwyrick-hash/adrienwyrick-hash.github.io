import {today,seedFor,sector,W,H,craft,createRun,step,clamp,shots,limit} from './sortie.mjs'
const $=id=>document.getElementById(id), modal=$('arcade'), board=$('space'),ctx=board.getContext('2d'),dock=$('dock').getContext('2d')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const select=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
const panel=select('.curtain'),hud=select('.hud'),start=$('start'),pause=$('pause')
const keys=new Set(),dest={x:180,y:382}
let index=0,state='closed',run,clock=0,acc=0,raf,particles=[],finger=null,records=[]
let day=today(),moves=[],rankKey='ws-drift:daily',sound=false,audio
const invite=new URLSearchParams(location.search)
const targetScore=Number(invite.get('beat'))
const validInvite=()=>invite.get('day')===day&&Number.isInteger(targetScore)&&targetScore>0&&targetScore<=20000
if(validInvite()&&craft[Number(invite.get('ship'))])index=Number(invite.get('ship'))
try{sound=localStorage.getItem('ws:sound')==='on'}catch{}
function tone(hz,to,time=.12){
 if(!sound)return
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume()
  const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime
  osc.type='triangle';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(to,t+time)
  amp.gain.setValueAtTime(.07,t);amp.gain.exponentialRampToValueAtTime(.001,t+time)
  osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+time)
 }catch{}
}
function soundLabel(){all('.audio').forEach(el=>{el.textContent=sound?'Sound on':'Sound off';el.setAttribute('aria-pressed',sound)})}
soundLabel()
all('.audio').forEach(el=>el.onclick=()=>{sound=!sound;soundLabel();tone(420,880);try{localStorage.setItem('ws:sound',sound?'on':'off')}catch{}})
function readRecords(){
 records=[]

try{records=(JSON.parse(localStorage.getItem(rankKey)||'{}')[day]||[]).filter(s=>Number.isInteger(s)&&s>=0&&s<20000).slice(0,3)}catch{}
}
readRecords()
function polygon(c,fill,xy){
 c.beginPath()
 for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
 c.closePath();c.fillStyle=fill;c.fill()
}
function flare(c,x,y,r,color){
 const glow=c.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
 c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2)
}
function drawShip(c,m,x,y,lean=0,scale=1,t=0){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(lean*.22)
 const glow=m.tint,a=m.width
 flare(c,0,12,16,glow)
 polygon(c,'#edffff',[-3,10,0,24+3*Math.sin(45*t),3,10])
 for(const side of [-1,1]){
   c.save();c.scale(side,1)
   polygon(c,glow,[1,-12,17*a,12,6,9,2,13])
   polygon(c,'#40627d',[2,-9,15*a,11,6,7,2,10])
   polygon(c,'#d9eafa',[1,-14,10*a,6,5,8,2,10])
   polygon(c,'#16315c',[5,1,9*a,8,6,7])
   if(a>1) polygon(c,glow,[8,-4,10*a,10,8,6])
   c.restore()
 }
 polygon(c,'#fff',[0,-21,6,9,0,13,-6,9])
 polygon(c,'#061935',[0,-13,3,5,0,8,-3,5])
 polygon(c,glow,[0,-10,1,0,-1,0])
 c.restore()
}
function bolt(c,b,color){
 c.shadowBlur=10;c.shadowColor=color;c.fillStyle=color;c.fillRect(b.x-1.6,b.y-7,3.2,14)
 c.shadowBlur=0;c.fillStyle='white';c.fillRect(b.x-.6,b.y-7,1.2,10)
}
function effect(x,y,color,hit){
 tone(hit?130:560,hit?35:920,hit?.28:.07)
 for(let i=0;i<(reduce.matches?2:14);i++){
   const a=Math.random()*6.28,r=Math.random()*100+35
   particles.push({x,y,color,dx:r*Math.cos(a),dy:r*Math.sin(a),life:.38})
 }
}
const stars=Array.from({length:125},()=>[Math.random()*W,Math.random()*H,Math.random()+.35])
function paint(){
 const c=ctx,s=run,t=s.time
 c.setTransform(2,0,0,2,0,0)
 c.fillStyle='#030918';c.fillRect(0,0,W,H)
 flare(c,320,80,240,'#102753');flare(c,0,300,180,'#190e33')
 c.fillStyle='#bddfff'
 for(const [x,y,r] of stars){c.globalAlpha=r*.54;c.fillRect(x,(y+(reduce.matches?0:t*50*r))%H,r,r*1.55)}
 c.globalAlpha=1
 if(s.beam){
   const {x,until}=s.beam
   c.fillStyle='#ff325838';c.fillRect(x-32,0,64,H)
   c.fillStyle='#ff596c';c.fillRect(x-32,0,2,H);c.fillRect(x+30,0,2,H)
   c.fillStyle='#fff';c.font='bold 13px Manrope,sans-serif';c.textAlign='center'
   c.fillText('MOVE',x,76);c.fillText((until-t).toFixed(1),x,93)
 }
 if(s.flash?.until>t){
   c.fillStyle='#fa445f90';c.fillRect(s.flash.x-32,0,64,H)
   c.fillStyle='#fff6cf';c.fillRect(s.flash.x-3,0,6,H)
 }
 for(const f of s.targets){
   const color=f.hot?'#ffe163':'#ff54aa'
   c.save();c.translate(f.x,f.y);flare(c,0,0,21,color)
   polygon(c,color,[-13,-6,0,-11,13,-6,0,13])
   polygon(c,'#ffffff',[0,-10,9,-6,-9,-6])
   polygon(c,'#460e46',[0,10,7,-4,-7,-4])
   polygon(c,color,[0,4,3,-3,-3,-3]);c.restore()
 }
 for(const b of s.bolts)bolt(c,b,s.ship.tint)
 if(s.shield){c.beginPath();c.arc(s.x,s.y,24,0,7);c.strokeStyle='#ff8e84';c.lineWidth=2;c.stroke()}
 drawShip(c,s.ship,s.x,s.y,s.lean,1,t)
 for(const p of particles){c.globalAlpha=p.life/.38;c.fillStyle=p.color;c.fillRect(p.x,p.y,2,3)}
 c.globalAlpha=1
 $('seconds').textContent=Math.max(0,limit-t).toFixed(1)+' s'
 $('points').textContent=s.score+' pts'
 $('hull').textContent='Lives '+s.life
}
function screen(mode){
 state=mode;cancelAnimationFrame(raf);keys.clear();finger=null
 const active=state==='playing',done=state==='result',paused=state==='paused'
 $('extras').hidden=!done
 panel.hidden=active;hud.hidden=!active;pause.hidden=!active
 if(active){
   board.focus({preventScroll:true});clock=performance.now();acc=0;raf=requestAnimationFrame(tick);return
 }
 $('pilot').textContent=run.ship.name+'  /  '+run.ship.gun
 $('mission').textContent=done?(run.life?'Survived!':'Ship down'):paused?'Paused':'15 seconds'
 $('orders').textContent=done?run.score+' points · '+run.kills+' hits · '+Math.min(limit,run.time).toFixed(1)+' seconds':paused?'Stay clear of the red lanes.':'Drag to steer or use arrow keys. Your ship fires automatically. Dodge the red lanes before they strike. Keep one life to win.'
 start.textContent=done?'Play again':paused?'Resume':'Start challenge'
 if(!done&&validInvite())$('orders').textContent+=' Beat '+targetScore+' points.'
 if(done){
   trackStudio('finish')
   tone(run.life?392:220,run.life?990:60,.4)
   $('post').disabled=!run.score||today()!==day
   $('post').textContent='Post score'
   $('copy').hidden=true
   $('feedback').textContent=today()!==day?'New day. Replay for today’s board.':validInvite()?(run.score>targetScore?'You beat the challenge!':'Target · '+targetScore+' points'):'Post under a random pilot name.'
   records=[...records,run.score].sort((a,b)=>b-a).slice(0,3)
   try{localStorage.setItem(rankKey,JSON.stringify({[day]:records}))}catch{}
 }
 $('scores').textContent=records.length?'Best on this device · '+records.join('   /   '):'Three lives · 250 bonus points per life left'
 start.focus({preventScroll:true})
}
function tick(now){
 if(state!=='playing')return
 if(now-clock>3000)clock=now-1000
 acc+=(now-clock)/1000;clock=now
 const dt=1/120
 while(acc>=dt&&!run.ended){
   if(keys.size){
     dest.x=run.x+50*(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))
     dest.y=run.y+50*(Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')))
   }
   const x=Math.round(clamp(dest.x,0,W)),y=Math.round(clamp(dest.y,0,H))
   moves.push(x*512+y)
   step(run,dt,{x,y},effect)
   for(const p of particles){p.life-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt}
   particles=particles.filter(p=>p.life>0)
   acc-=dt
 }
 paint()
 if(run.ended)screen('result');else raf=requestAnimationFrame(tick)
}
function reset(){
 if(day!==today()){day=today();readRecords();refreshRanks()}
 moves=[];run=createRun(index,seedFor(day));particles=[];dest.x=run.x;dest.y=run.y;paint()
}
all('.launch').forEach(b=>b.onclick=()=>{modal.showModal();reset();screen('ready')})
start.onclick=()=>{if(state!=='paused'){reset();trackStudio('play')}tone(220,680);screen('playing')}
pause.onclick=()=>screen('paused')
select('#arcade .exit').onclick=()=>modal.close()
modal.onclose=()=>{state='closed';cancelAnimationFrame(raf);keys.clear();finger=null}
board.onpointerdown=e=>{
 if(state!=='playing')return
 board.setPointerCapture(e.pointerId)
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,sx:run.x,sy:run.y}
}
board.onpointermove=e=>{
 if(finger?.id!==e.pointerId||state!=='playing')return
 const r=board.getBoundingClientRect()
 dest.x=clamp(finger.sx+(e.clientX-finger.x)*W/r.width*1.3,22,W-22)
 dest.y=clamp(finger.sy+(e.clientY-finger.y)*H/r.height*1.3,100,H-27)
}
board.onlostpointercapture=()=>finger=null
modal.addEventListener('keydown',e=>{
 if(state!=='playing')return
 if(e.key.startsWith('Arrow')){e.preventDefault();keys.add(e.key)}
 if(e.key==='p'||(e.key===' '&&e.target===board)){e.preventDefault();screen('paused')}
})
window.addEventListener('keyup',e=>{if(keys.delete(e.key)&&!keys.size){dest.x=run.x;dest.y=run.y}})
window.addEventListener('blur',()=>{keys.clear()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')screen('paused')})
let burst
function testFire(fire){
 cancelAnimationFrame(burst)
 const ship=craft[index],since=performance.now()
 $('loadout').textContent=ship.name+' · '+ship.gun
 $('weapons').textContent=(1/ship.interval).toFixed(1)+' volleys per second · '+Math.round(ship.speed/W*100)+'% of the field per second'
 select('.testbay .launch').textContent='Fly '+ship.name
 function demo(now){
   const t=(now-since)/1000
   dock.clearRect(0,0,520,320);drawShip(dock,ship,260,230,0,3.5,t)
   if(fire)for(let n=0;n<4;n++){
     const d=t-n*ship.interval
     if(d<0||d>.35)continue
     for(const b of shots(ship,260,175))bolt(dock,{x:b.x+b.vx*d*2.5,y:b.y-520*d},ship.tint)
   }
   if(fire&&t<1.35)burst=requestAnimationFrame(demo)
 }
 demo(since)
}
all('.tiers button').forEach((b,i)=>b.addEventListener('click',()=>{index=i;compare();testFire(!reduce.matches)}))
$('fire').onclick=()=>{testFire(true);tone(850,170)}
testFire(false)
// The hero's wingman is drawn independently of the background art.
const hero=select('.hero'),sky=$('sky'),air=sky.getContext('2d')
let target,frame,x,y,path=[]
function resize(){const scale=Math.min(1.5,devicePixelRatio);sky.width=hero.clientWidth*scale;sky.height=hero.clientHeight*scale;air.scale(scale,scale);path=[];target=null;air.clearRect(0,0,sky.width,sky.height)}
new ResizeObserver(resize).observe(hero)
function fly(){
 air.clearRect(0,0,sky.width,sky.height);if(!target){frame=0;return}
 const dx=target.x-x,dy=target.y-y
 x+=dx*.19;y+=dy*.19
 path.unshift([x,y]);path=path.slice(0,17)
 for(let i=1;i<path.length;i++){air.globalAlpha=1-i/17;air.fillStyle='#31e8ff';air.fillRect(path[i][0]-1,path[i][1]+12,3,5)}
 air.globalAlpha=1;drawShip(air,craft[0],x,y,clamp(dx*.03,-1,1),.78)
 if(Math.abs(dx)+Math.abs(dy)>.1||path.length<17||Math.abs(path[16][0]-x)+Math.abs(path[16][1]-y)>1)frame=requestAnimationFrame(fly)
 else frame=0
}
hero.onpointermove=e=>{
 if(e.pointerType==="touch"||reduce.matches||e.target.closest('button,a'))return
 const r=hero.getBoundingClientRect()
 if(!target){x=r.width*.71;y=r.height*.53}
 target={x:e.clientX-r.left+12,y:e.clientY-r.top-28}
 if(!frame)frame=requestAnimationFrame(fly)
}
hero.onpointerleave=()=>{target=null;path=[];cancelAnimationFrame(frame);frame=0;air.clearRect(0,0,sky.width,sky.height)}
const against=$('against')
craft.forEach((f,i)=>against.add(new Option(f.name,i)))
against.value='1'
function compare(){
 if(+against.value===index)against.value=String(index?0:1)
 for(const opt of against.options)opt.disabled=+opt.value===index
 const a=craft[index],b=craft[+against.value]
 $('metrics').replaceChildren()
 for(const [label,fn,max] of [['Fighter',c=>c.name,0],['Speed',c=>c.speed,430],['Volleys / s',c=>(1/c.interval).toFixed(1),9],['Shots / volley',c=>c.spread.length,3]]){
  const row=document.createElement('div')
  row.append(label)
  for(const f of [a,b]){
   const el=document.createElement('span')
   el.textContent=fn(f)
   if(max)el.style.setProperty('--pct',100*fn(f)/max+'%')
   row.append(el)
  }
  $('metrics').append(row)
 }
}
against.onchange=compare;compare()
if(index)all('.tiers button')[index].click()
let loading=false,lastPilot=''
async function refreshRanks(){
 if(loading)return
 loading=true
 const d=today()
 $('sector').textContent=sector(d)
 $('day').textContent=d+'   /   UTC'
 if(invite.has('beat')){
  $('rival').hidden=false
  $('rival').textContent=validInvite()&&day===d?'Challenge received · Beat '+targetScore+' points.':'This challenge has expired. Try today’s flight.'
 }
 const status=$('rankStatus')
 if(!$('leaders').children.length)status.textContent='Checking scores…'
 try{
  const res=await fetch('https://wsdrift-website.netlify.app/api/scores',{cache:'no-store',signal:AbortSignal.timeout(7000)})
  if(!res.ok)throw Error()
  const data=await res.json()
  if(data.day!==d)throw Error()
  $('leaders').replaceChildren()
  data.results.forEach(r=>{
   const el=document.createElement('li'),info=document.createElement('div'),meta=document.createElement('small'),points=document.createElement('b')
   info.textContent=r.pilot+(r.pilot===lastPilot?' · You':'')
   meta.textContent=craft[r.ship].name+' · '+r.hits+' hits'
   points.textContent=r.score.toLocaleString()+' pts'
   info.append(meta);el.append(info,points);$('leaders').append(el)
  })
  status.textContent=data.results.length?'Top flights · Updates every 30 seconds':'No flights posted yet. Set today’s first score.'
 }catch{status.textContent='Scores unavailable. You can still play and save your card.'}
 finally{loading=false}
}
$('reload').onclick=refreshRanks
refreshRanks()
setInterval(()=>{if(!document.hidden&&!modal.open)refreshRanks()},30000)
let pilotKey
$('post').onclick=async()=>{
 const flight=run
 $('post').disabled=true
 $('feedback').textContent='Verifying flight…'
 pilotKey??=crypto.randomUUID().replaceAll('-','')
 try{pilotKey=localStorage.getItem('ws:pilot')||pilotKey;localStorage.setItem('ws:pilot',pilotKey)}catch{}
 try{
  const resp=await fetch('https://wsdrift-website.netlify.app/api/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:pilotKey,day,ship:index,moves}),signal:AbortSignal.timeout(9000)})
  if(!resp.ok)throw Error()
  const data=await resp.json()
  if(data.score!==flight.score)throw Error()
  lastPilot=data.pilot
  trackStudio('post');refreshRanks()
  if(run===flight){$('post').textContent='Verified';$('feedback').textContent='Pilot '+lastPilot+' · Best score counts.'}
 }catch{if(run===flight){$('post').disabled=false;$('feedback').textContent=day===today()?'Couldn’t verify. Try posting again.':'Challenge ended at midnight UTC.'}}
}
function challengeLink(){
 const url=new URL('/',location.origin)
 url.search=new URLSearchParams({day,beat:run.score,ship:index})
 return url.href+'#daily'
}
$('challenge').onclick=async()=>{
 const link=challengeLink()
 try{await navigator.clipboard.writeText(link);$('feedback').textContent=/^(www\.)?wsdrift\.com$/.test(location.hostname)?'Challenge link copied.':'Link copied. Requires preview access.';trackStudio('share')}
 catch{$('copy').hidden=false;$('copy').value=link;$('copy').select();$('feedback').textContent='Copy the selected link.'}
}
function card(){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350
 const c=canvas.getContext('2d')
 c.fillStyle='#040917';c.fillRect(0,0,1080,1350)
 flare(c,530,460,630,'#123775');flare(c,960,860,470,'#301251')
 for(const [x,y,r] of stars){c.fillStyle='#b5e1ff';c.fillRect(x*3,y*3,r*2,r*2)}
 c.textAlign='center'
 function line(str,y,size,color='#fff',face='Manrope'){c.font='800 '+size+'px '+face+',sans-serif';c.fillStyle=color;c.fillText(str,540,y,960)}
 line('WS DRIFT',142,77,'#4ffaff','Orbit')
 line(sector(day).toUpperCase()+'   /   '+day,226,37)
 drawShip(c,run.ship,540,480,.4,9)
 line(run.score.toLocaleString(),865,174,'#fff','Orbit')
 line('POINTS   /   '+(run.life?'SURVIVED':'SHIP DOWN'),943,38,'#4ffaff')
 line(run.ship.name+'   ·   '+run.kills+' hits   ·   '+Math.min(run.time,limit).toFixed(1)+' s',1060,44)
 line('Can you beat my score?',1190,54)
 line(/^(www\.)?wsdrift\.com$/.test(location.hostname)?'WSDRIFT.COM   /   DAILY SURVIVAL':'PRIVATE PREVIEW   /   DAILY SURVIVAL',1270,32,'#4ffaff')
 return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
}
async function sendCard(share){
 const blob=await card()
 const name='WS-Drift-'+day+'-'+run.score+'.png'
 try{
  if(share&&navigator.share&&window.File){
   const files=[new File([blob],name,{type:'image/png'})]
   if(navigator.canShare?.({files})){
    await navigator.share({files,title:'WS Drift',text:'Beat my '+run.score+' in WS Drift! '+challengeLink()});trackStudio('share');return
   }
  }
 }catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 $('feedback').textContent='PNG ready. Copy the link to challenge a friend.'
 trackStudio('share')
}
$('share').onclick=()=>sendCard(true)
$('save').onclick=()=>sendCard(false)
