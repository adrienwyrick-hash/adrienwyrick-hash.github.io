import {today,replay} from '../../sortie.mjs'
import {update} from './counters.mjs'
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
export async function scores(req,store){
 const day=today()
 if(req.method==='GET'){
  const board=await store.get('board',{type:'json',consistency:'strong'})
  return json({day,results:board?.day===day?board.results:[]})
 }
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')return json({},403)
 const bytes=Number(req.headers.get('content-length'))
 if(bytes>16000)return json({},413)
 const reader=req.body?.getReader()
 if(!reader)return json({},400)
 let raw=''
 while(true){
   const {done,value}=await reader.read()
   if(done)break
   raw+=new TextDecoder().decode(value)
   if(raw.length>16000)return json({},413)
 }
 let body
 try{body=JSON.parse(raw)}catch{return json({},400)}
 if(body?.day!==day)return json({},409)
 if(typeof body.key!=='string'||!/^([0-9a-f]{32})$/.test(body.key))return json({},400)
 const run=replay(body)
 if(!run||run.score<=0)return json({},422)
 const bytesId=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+body.key)))
 const pilot=['Nova','Comet','Vega','Luna','Orbit','Atlas','Aero','Echo'][bytesId[0]%8]+'-'+Array.from(bytesId.slice(1,4),i=>i.toString(16).padStart(2,'0')).join('').toUpperCase()
 const flight={pilot,score:run.score,ship:body.ship,lives:run.life,hits:run.kills,posted:Date.now()}
 const sort=(a,b)=>b.score-a.score||b.lives-a.lives||a.posted-b.posted
 const ok=await update(store,'board',board=>{
   if(board?.day>day)return
   const top=board?.day===day?board.results:[]
   const previous=top.find(r=>r.pilot===pilot)
   if(previous&&sort(previous,flight)<=0)return
   const results=top.filter(r=>r.pilot!==pilot).concat(flight).sort(sort).slice(0,10)
   if(!results.includes(flight))return
   return {day,results}
 })
 return ok?json({pilot,score:run.score}):json({},503)
}
