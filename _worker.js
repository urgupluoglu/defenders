const limits=new Map()
export default {
 async fetch(req,env){
  const u=new URL(req.url)
  if(u.pathname!='/report')return env.ASSETS.fetch(req)
  const respond=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}})
  if(req.method==='GET')return respond(env.REPORTS?204:503)
  if(req.method!=='POST'||req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')!=='application/json')return respond(403)
  if(!env.REPORTS)return respond(503)
  if(!req.headers.has('content-length')||Number(req.headers.get('content-length'))>512)return respond(413)
  let body
  try{body=await req.json()}catch{return respond(400)}
  const oneOf=(x,values)=>values.includes(x)
  let entry
  if(body?.kind==='feedback'&&oneOf(body.pace,['slow','right','fast'])&&oneOf(body.focus,['controls','balance','graphics','performance','more levels']))
    entry={pace:body.pace,focus:body.focus}
  else if(body?.kind==='stats'&&oneOf(body.level,['Easy','Normal','Hard'])&&oneOf(body.result,['Village defended','Village breached','Time expired','Left early','Restarted'])&&Number.isInteger(body.minute)&&body.minute>=0&&body.minute<=5&&Number.isInteger(body.classes)&&body.classes>=0&&body.classes<256)
    entry={level:body.level,result:body.result,minute:body.minute,classes:body.classes}
  else return respond(400)
  const addr=req.headers.get('CF-Connecting-IP')||'unknown',now=Date.now()
  for(const [a,b] of limits)if(b.until<=now)limits.delete(a)
  let bucket=limits.get(addr)||{count:0,until:now+60000}
  if(++bucket.count>10||limits.size>5000)return respond(429)
  limits.set(addr,bucket)
  try{
    await env.REPORTS.put(body.kind+'-'+crypto.randomUUID(),JSON.stringify(entry),{expirationTtl:2592000,metadata:entry})
    return respond(204)
  }catch{return respond(503)}
 }
}
