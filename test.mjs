import assert from 'node:assert/strict'
import {server} from './server.mjs'
import {once} from 'node:events'
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const request=fetch
const send=data=>request(base+'/inquiry',{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'}})
try{
 for(const path of ['/','/art','/style.css','/grain.svg','/app.js'])assert.equal((await request(base+path)).status,200)
 assert.equal((await request(base+'/.env')).status,404)
 for(const origin of ['http://localhost:5500','http://127.0.0.1:5500','https://prince-sinha75.github.io','https://example.org']){
  const preflight=await request(base+'/inquiry',{method:'OPTIONS',headers:{origin}})
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin==='https://example.org'?null:origin)
 }
 const data={name:'Test',email:'test@example.org',type:'Other Inquiry',subject:'Test',message:'Hello'}
 delete process.env.RESEND_API_KEY
 assert.equal((await send(data)).status,503)
 assert.equal((await send({...data,website:'spam'})).status,400)
 assert.equal((await send({...data,email:'invalid'})).status,400)
 Object.assign(process.env,{ARTIST_EMAIL:'zenos4uu@gmail.com',FROM_EMAIL:'b@example.org',RESEND_API_KEY:'stub'})
 let response={},key
 global.fetch=async(url,opts)=>{
 const body=JSON.parse(opts.body)
 assert.deepEqual(body.to,['zenos4uu@gmail.com'])
 assert.equal(body.reply_to,data.email)
 for(const v of Object.values(data))assert(body.text.includes(v))
 key??=opts.headers['Idempotency-Key']
 assert.equal(key,opts.headers['Idempotency-Key'])
 return response.id?Response.json(response):Response.json({message:'You can only send testing emails to your own email address (private@example.org)'},{status:403})
 }
 const rejected=await send(data)
 assert.equal(rejected.status,502)
 assert.deepEqual(await rejected.json(),{error:'test_recipient_restricted'})
 response={id:'mock'}
 assert.deepEqual(await (await send(data)).json(),{sent:true})
 assert.equal((await send(data)).status,200)
 assert.equal((await send(data)).status,429)
 console.log('HTTP and mocked email checks passed')
}finally{server.close()}
