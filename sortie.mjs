// Five loadouts for the browser challenge. The iOS store catalog is independent.
export const craft = [
  {name:'Standard',speed:330,interval:.16,spread:[0],tint:'#51faff',gun:'Pulse',width:1},
  {name:'Light',speed:430,interval:.115,spread:[0],tint:'#b3ff70',gun:'Rapid fire',width:.76},
  {name:'Mid',speed:315,interval:.23,spread:[-.075,.075],tint:'#f9b6ff',gun:'Twin shot',width:1.12},
  {name:'Heavy',speed:245,interval:.30,spread:[-.16,0,.16],tint:'#ffb36b',gun:'Triple shot',width:1.28},
  {name:'Apex',speed:365,interval:.21,spread:[-.035,.035],tint:'#bdacff',gun:'Split beam',width:1.36}
]
export const W=360,H=460,limit=15
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
export function createRun(index=0,seed=0){
 return {seed,ship:craft[index],x:180,y:382,lean:0,time:0,round:0,beamAt:2.4,beam:null,next:.18,fire:0,life:3,shield:0,kills:0,score:0,bolts:[],targets:[],ended:false}
}
export function shots(ship,x,y){
 return ship.spread.map(a=>({x:x+100*a,y:y-19,vx:a*550}))
}
export function step(s,dt,dest,effect=()=>{}){
 if(s.ended)return
 const dx=clamp(dest.x,22,W-22)-s.x,dy=clamp(dest.y,100,H-27)-s.y
 const reach=Math.min(1,s.ship.speed*dt/(Math.hypot(dx,dy)||1))
 s.x+=dx*reach;s.y+=dy*reach
 s.lean+=(clamp(dx/40,-1,1)-s.lean)*dt*10
 s.time+=dt
 s.shield=Math.max(0,s.shield-dt)
 s.fire-=dt
 if(s.fire<=0){
   s.bolts.push(...shots(s.ship,s.x,s.y))
   s.fire+=s.ship.interval
 }
 // A telegraphed strike forces movement even with a clear firing lane.
 if(!s.beam && s.time>=s.beamAt){
   s.beam={x:s.x,until:s.time+1.3}
   s.beamAt+=3.55
 }
 if(s.beam&&s.time>=s.beam.until){
   if(!s.shield && Math.abs(s.x-s.beam.x)<32){
     s.life--;s.shield=1.05;effect(s.x,s.y,'#ff694d',true)
   }
   s.flash={x:s.beam.x,until:s.time+.14}
   s.beam=null
 }
 if(s.time>=s.next){
   const n=s.round++,count=3+(n%3),gap=56
   const center=180+Math.sin(n*2.1+s.seed*0.47)*41
   for(let i=0;i<count;i++){
     const x=center+(i-(count-1)/2)*gap
     s.targets.push({x,base:x,y:-20-Math.abs(i-(count-1)/2)*19,phase:n+s.seed*.33+i*.4,speed:116+n*5,hot:(n+i+s.seed)%4===0})
   }
   s.next+=Math.max(.76,1.38-.05*n)
 }
 for(const b of s.bolts){b.y-=550*dt;b.x+=b.vx*dt}
 for(const f of s.targets){
   f.y+=f.speed*dt;f.x=f.base+Math.sin(f.phase+f.y/58)*19
   const b=s.bolts.find(b=>!b.used && (b.x-f.x)**2+(b.y-f.y)**2<15**2)
   if(b){
     b.used=true;f.gone=true;s.score+=f.hot?150:100;s.kills++
     effect(f.x,f.y,f.hot?'#ffdd6a':'#ff54bd')
   }else if(!s.shield && (s.x-f.x)**2+(s.y-f.y)**2<20**2){
     s.life--;s.shield=1.05;f.gone=true;effect(s.x,s.y,'#ff694d',true)
   }
 }
 s.targets=s.targets.filter(t=>!t.gone&&t.y<H+22)
 s.bolts=s.bolts.filter(b=>!b.used&&b.y>-16&&b.x>0&&b.x<W)
 if(s.time>=limit-1e-7||s.life===0){
   s.ended=true
   if(s.life)s.score+=s.life*250
 }
}
export const today=()=>new Date().toISOString().slice(0,10)
export const seedFor=day=>Math.floor(Date.parse(day+'T00:00:00Z')/86400000)
export const sector=day=>['Ion Rift','Solar Wake','Prism Gate','Orion Belt','Violet Storm','Echo Field','Crimson Veil'][seedFor(day)%7]
export function replay({ship,day,moves}){
 if(!Number.isInteger(ship)||!craft[ship]||!Array.isArray(moves)||!moves.length||moves.length>1800)return null
 const run=createRun(ship,seedFor(day))
 for(const point of moves){
   if(run.ended||!Number.isInteger(point)||point<0||point>360*512+460)return null
   const x=point>>9,y=point&511
   if(y>460)return null
   step(run,1/120,{x,y})
 }
 return run.ended?run:null
}
