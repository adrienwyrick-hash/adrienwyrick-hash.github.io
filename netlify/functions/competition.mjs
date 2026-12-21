import {getStore} from '@netlify/blobs'
import {scores} from '../lib/ranking.mjs'
import {count} from '../lib/counters.mjs'
export const config={path:['/api/scores','/api/count/:event'],rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowSize:60,windowLimit:120}}
export default async function(req){
 const origin=req.headers.get('origin')
 if(origin&&!['https://wsdrift.com','https://www.wsdrift.com','https://wsdrift-website.netlify.app'].includes(origin))return new Response(null,{status:403})
 const resp=req.method==='OPTIONS'?new Response(null,{status:204}):new URL(req.url).pathname==='/api/scores'?
   await scores(req,getStore('ws-drift-daily')):await count(req,getStore('ws-drift-metrics'),['visit','store','store-game','store-page','store-header','play','finish','post','share'])
 if(origin)resp.headers.set('Access-Control-Allow-Origin',origin)
 resp.headers.set('Vary','Origin')
 resp.headers.set('Access-Control-Allow-Headers','Content-Type')
 resp.headers.set('Access-Control-Allow-Methods','POST, GET, OPTIONS')
 return resp
}
