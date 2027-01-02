const $=s=>document.querySelector(s)
$('footer aside').innerHTML=$('header aside').innerHTML
$('time').textContent=new Date().getFullYear()
const titles=['Realistic Portraits','Anime & Manga Art','Custom Commissions']
const descriptions=['Life, emotions, and intricate details — captured through the delicate strokes of graphite and charcoal.','Bringing imagination and expressive characters to life through anime and manga-inspired illustrations.','Transforming your ideas, memories, and imagination into personalized pieces of art.']
const dialog=$('dialog'), stage=$('.stage'), photo=$('.stage img')
let collection=[],visible=[],index=0
function display(i){
 index=(i+visible.length)%visible.length
 photo.src=visible[index].src
 photo.alt=visible[index].alt||titles[visible[index].category]
 zoom(false)
}
function zoom(on){
 stage.classList.toggle('large',on)
 $('#zoom').textContent=on?'Zoom out':'Zoom in'
 stage.scrollTo((stage.scrollWidth-stage.clientWidth)/2,(stage.scrollHeight-stage.clientHeight)/2)
}
function openArt(item,list){
 visible=list
 dialog.showModal()
 display(list.indexOf(item))
}
const [prevBtn,zoomBtn,nextBtn,closeBtn]=dialog.querySelectorAll('button')
prevBtn.onclick=()=>display(index-1)
nextBtn.onclick=()=>display(index+1)
photo.onclick=zoomBtn.onclick=()=>zoom(!stage.matches('.large'))
closeBtn.onclick=()=>dialog.close()
dialog.onkeydown=e=>{
 if(e.key==='ArrowLeft')prevBtn.click()
 if(e.key==='ArrowRight')nextBtn.click()
 if(['+','-'].includes(e.key))zoom(e.key==='+')
}
let start
stage.ontouchstart=e=>start=e.touches[0].clientX
stage.ontouchend=e=>{
 const dx=e.changedTouches[0].clientX-start
 if(!stage.matches('.large')&&Math.abs(dx)>55)display(index-Math.sign(dx))
}
function artwork(item,list){
 const button=document.createElement('button')
 button.className='art'
 const img=new Image()
 img.alt=item.alt||titles[item.category]
 img.src=item.src
 button.append(img)
 button.onclick=()=>openArt(item,list)
 return button
}
function filter(c,expanded=false){
 const matches=collection.filter(x=>c<0||x.category===c)
 const limited=c<0&&!expanded&&matches.length>6
 const list=limited?matches.slice(0,6):matches
 $('#more').hidden=!limited
 $('#works').replaceChildren(...list.map(x=>artwork(x,list)))
 $('#filters').childNodes.forEach((b,i)=>b.setAttribute('aria-pressed',i===c+1))
}
$('#more').onclick=()=>{
 filter(-1,true)
 $('#works').children[6].focus()
}
function build(items){
 const preview=titles.flatMap((_,c)=>items.filter(x=>x.category===c).slice(0,2))
 collection=[...preview,...items.filter(x=>!preview.includes(x))]
 ;['All',...titles].forEach((name,i)=>{
 const b=document.createElement('button')
 b.textContent=name
 b.hidden=i>0&&!items.some(x=>x.category===i-1)
 b.onclick=()=>filter(i-1)
 $('#filters').append(b)
 })
 filter(-1)

 titles.forEach((name,c)=>{
 const item=items.find(x=>x.category===c)
 const section=document.createElement('section')
 section.innerHTML='<article><div><small>0'+(c+1)+' / 03</small><h2>'+name+'</h2><p>'+descriptions[c]+'</p></div></article>'
 const row=section.firstChild
 if(item){
 row.prepend(artwork(item,c===2?items.filter(x=>x.category===c):items))
 const link=document.createElement('a')
 link.className='btn'
 link.href='#gallery'
 link.textContent='Explore Artwork ↗'
 link.onclick=()=>filter(c)
 row.lastChild.append(link)
 }else row.className='solo'
 $('#practice').append(section)
 })
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting){e.target.classList.add('show');observer.unobserve(e.target)}
 }))
 document.querySelectorAll('section>div,article').forEach(x=>observer.observe(x))
}
const mainImage={src:'Art%20images/Main%20image.jpeg',alt:'Zenos Arts featured artwork'}
$('#preview').append(artwork(mainImage,[mainImage]))
const fallback=[['Realistic','child','Girl','lady'],['Anime','romance','Snowfall','Uata'],['Customisation','Boy','jjk']]
 .flatMap(([folder,...others],category)=>[folder,...others].map(name=>({
  src:'Art%20images/'+folder+'/'+name+'.jpeg',category
 })))
function showGallery(items){
 const artworks=items.map(item=>({...item,src:item.src+'?v=20270103'}))
 build([...artworks,mainImage])
}
const onPages=location.hostname.endsWith('.github.io')
if(onPages||location.protocol==='file:')showGallery(fallback)
else fetch('/art').then(r=>r.json()).then(items=>showGallery(Array.isArray(items)&&items.length?items:fallback),()=>showGallery(fallback))
const form=$('form'),submit=$('form button'),statusText=$('output')
const draft=$('#emailDraft')
const hostedEndpoint=onPages&&$('meta[name="inquiry-endpoint"]')?.content.trim()
const draftOnly=onPages&&!hostedEndpoint
if(draftOnly){
 submit.textContent='Open email draft ↗'
 statusText.textContent='Press Send in your email app or email zenos4uu@gmail.com directly.'
}
draft.onclick=()=>{
 const {name,email,subject,type,message}=Object.fromEntries(new FormData(form))
 const body=[message,'','Artwork type: '+type,'Name: '+name,'Email: '+email].join('\r\n')
 draft.href='mailto:zenos4uu@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(submit.disabled)return
 if(draftOnly){
  statusText.textContent='Press Send in your email app. If it did not open, email zenos4uu@gmail.com.'
  draft.click()
  return
 }
 submit.disabled=true
 draft.hidden=true
 statusText.textContent='Sending…'
 try{
 if(location.protocol==='file:'){
  statusText.textContent='Open http://127.0.0.1:3000 to send online, or use the email draft below.'
  draft.hidden=false
  return
 }
 const preview=['http://127.0.0.1:5500','http://localhost:5500'].includes(location.origin)
 const endpoint=preview?'http://127.0.0.1:3000/inquiry':hostedEndpoint||'/inquiry'
 const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form))),signal:window.AbortSignal?.timeout?.(90000)})
 if(res.status===400||res.status===429){
  statusText.textContent=res.status===400?'Please check your details and fill in every field.':'Please wait a few minutes before trying again.'
  return
 }
 const result=await res.json()
 if(!res.ok||result.sent!==true){
  const local=['localhost','127.0.0.1'].includes(location.hostname)
  const messages={
   test_recipient_restricted:'Resend blocked this recipient. Use a verified sender or a key from the destination Gmail account.',
   mail_configuration:'Check the Resend API key and sender settings in .env.'
  }
  statusText.textContent=(local&&messages[result.error]||'The email service could not accept your message.')+' Your details are still here. You can send them using the email draft below.'
  draft.hidden=false
  return
 }
 statusText.textContent='Thank you. Your inquiry has been sent.'
 form.reset()
 }catch{
  statusText.textContent='Delivery unconfirmed. Open the draft and press Send in your email app, or email zenos4uu@gmail.com.'
  draft.hidden=false
 }
 finally{submit.disabled=false}
}
