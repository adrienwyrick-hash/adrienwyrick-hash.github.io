export async function update(store,key,reduce){
 for(let i=0;i<7;i++){
  const prev=await store.getWithMetadata(key,{type:"json",consistency:"strong"})
  const next=reduce(prev?.data)
  if(next===undefined)return true
  const r=await store.setJSON(key,next,prev?{onlyIfMatch:prev.etag}:{onlyIfNew:true})
  if(r.modified)return true
  await new Promise(resolve=>setTimeout(resolve,15+Math.random()*45))
 }
 return false
}
export async function count(req,store,allowed){
 const event=new URL(req.url).pathname.split('/').pop()
 if(req.method!=='POST'||!allowed.includes(event))return new Response(null,{status:400})
 if(req.headers.get('Sec-GPC')==='1'||req.headers.get('DNT')==='1')return new Response(null,{status:204})
 const day=new Date().toISOString().slice(0,10)
 const ok=await update(store,day+'/'+event,n=>(n||0)+1)
 return new Response(null,{status:ok?204:503})
}
