import {createServer} from 'node:http'
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
import {parseEnv} from 'node:util'
async function mailSettings(){
 if(!import.meta.main)return process.env
 try{
  const local=parseEnv(await readFile('.env','utf8'))
  return {...local,...process.env}
 }catch(error){
  if(error.code!=='ENOENT')throw error
  return process.env
 }
}
const types=['Realistic Portrait','Graphite & Charcoal','Anime & Manga Art','Custom Commission','Other Inquiry']
const folders=['Realistic','Anime','Customisation']
async function gallery(){
 const items=[]
 for(const [category,folder] of folders.entries()){
  const dir='Art images/'+folder
  const names=(await readdir(dir,{withFileTypes:true}))
   .filter(entry=>entry.isFile()&&/\.(jpe?g|png|webp)$/i.test(entry.name))
   .map(entry=>entry.name).sort()
  const cover=folder+'.jpeg'
  if(names.includes(cover))names.unshift(...names.splice(names.indexOf(cover),1))
  for(const name of names)items.push({src:'Art%20images/'+folder+'/'+encodeURIComponent(name),category})
 }
 for(const name of (await readdir('art')).sort()){
  if(/^[123](-[\w-]+)?\.(jpg|jpeg|png|webp)$/i.test(name))items.push({src:'/art/'+name,category:Number(name[0])-1})
 }
 return items
}
const rates=new Map()
setInterval(()=>rates.clear(),600000).unref()
const mime={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}
export const server=createServer(async(req,res)=>{
 const reply=(code,data={})=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(data))
 try{
 const path=req.url.split('?')[0]
 const origin=req.headers.origin
 if(path==='/inquiry'&&['https://prince-sinha75.github.io','http://127.0.0.1:5500','http://localhost:5500'].includes(origin)){
  res.setHeader('Access-Control-Allow-Origin',origin)
  res.setHeader('Vary','Origin')
  if(req.method==='OPTIONS'){
   res.writeHead(204,{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}).end()
   return
  }
 }
 if(req.method==='GET'){
 if(path==='/art')return reply(200,await gallery())
 const file=path==='/'?'index.html':decodeURIComponent(path.slice(1))
 if(!['index.html','app.js','style.css','grain.svg','Art images/Main image.jpeg'].includes(file)
  && !(await gallery()).some(item=>decodeURIComponent(item.src.replace(/^\//,''))===file))return reply(404)
 const bytes=await readFile(file)
 return res.writeHead(200,{'Content-Type':mime[file.split('.').pop().toLowerCase()]+'; charset=utf-8'}).end(bytes)
 }
 if(req.method!=='POST'||path!=='/inquiry'||req.headers['content-type']!=='application/json')return reply(400)
 const ip=(process.env.RENDER==='true'&&req.headers['x-forwarded-for']?.split(',').at(-1).trim())||req.socket.remoteAddress
 rates.set(ip,(rates.get(ip)||0)+1)
 if(rates.get(ip)>6)return reply(429)
 let body=''
 req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>35000)return reply(413)}
 let data
 try{data=JSON.parse(body)}catch{return reply(400)}
 if(!data||data.website||!types.includes(data.type))return reply(400)
 for(const [key,max] of Object.entries({name:100,email:254,subject:150,message:5000})){
 const v=data[key]
 if(typeof v!=='string'||!v.trim()||v.length>max||(key!=='message'&&/[\r\n]/.test(v)))return reply(400)
 }
 const {name,email,subject,type,message}=data
 if(!/^[^\s@<>(),;]+@[^\s@<>(),;]+\.[^\s@<>(),;]+$/.test(email))return reply(400)
 const {RESEND_API_KEY,ARTIST_EMAIL,FROM_EMAIL}=await mailSettings()
 if(!RESEND_API_KEY||!ARTIST_EMAIL||!FROM_EMAIL)return reply(503,{error:'mail_configuration'})
 const payload=JSON.stringify({from:FROM_EMAIL,to:[ARTIST_EMAIL],reply_to:email,subject:'Portfolio — '+subject,text:['Name: '+name,'Email: '+email,'Subject: '+subject,'Artwork type: '+type,'',message].join('\n')})
 const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':createHash('sha256').update(payload).digest('hex')},body:payload,signal:AbortSignal.timeout(15000)})
 const response=await result.json().catch(()=>null)
 if(!result.ok||!response?.id){
  const restricted=result.status===403&&/only send testing emails/i.test(response?.message||'')
  const reason=restricted?'test_recipient_restricted':result.status===401||result.status===403?'mail_configuration':'mail_provider'
  console.error('Contact email failed',result.status,reason)
  return reply(502,{error:reason})
 }
 reply(200,{sent:true})
 }catch{reply(502)}
})
if(import.meta.main){
 const port=(await mailSettings()).PORT||3000
 const host=process.env.RENDER==='true'?'0.0.0.0':'127.0.0.1'
 const url=process.env.RENDER_EXTERNAL_URL||'http://'+host+':'+port
 server.on('error',error=>{
  if(error.code!=='EADDRINUSE')throw error
  console.error(`Port ${port} is already in use. Open ${url} to check whether Zenos Arts is already running.`)
  process.exitCode=1
 })
 server.listen(port,host,()=>console.log('Zenos Arts is running at '+url))
}
