const menu=document.querySelector('.menu'), links=document.querySelector('#links')
function closeMenu(){menu.setAttribute('aria-expanded','false');links.classList.remove('open')}
menu.onclick=()=>menu.setAttribute('aria-expanded',links.classList.toggle('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))closeMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){closeMenu();menu.focus()}})
const modal=document.querySelector('dialog[aria-label="WS Drift gameplay"]')
if(modal){
 const video=modal.querySelector('video')
 const still=document.querySelector('#still')
 const reel=modal.querySelectorAll('.reel button')
 const descriptions=['','Facing the first formation of pink and yellow ships','A hit sends gold fragments across the screen','A bright cyan shot travels toward the enemy formation']
 function showFrame(index){
   reel.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
   video.hidden=index!==0
   still.hidden=index===0
   if(index===0){video.play().catch(()=>{});return}
   video.pause()
   still.src='screenshot-'+index+'.png'
   still.alt=descriptions[index]
 }
 reel.forEach((button,i)=>button.onclick=()=>showFrame(i))
 document.querySelectorAll('.media-thumb[data-frame]').forEach(button=>button.onclick=()=>{
   modal.showModal();showFrame(Number(button.dataset.frame))
 })
 document.querySelectorAll('.watch').forEach(button=>button.onclick=()=>{modal.showModal();showFrame(0)})
 modal.querySelector('.close').onclick=()=>modal.close()
 modal.onclick=e=>{if(e.target===modal)modal.close()}
 modal.onclose=()=>{video.pause();video.currentTime=0}
 function select(group, onChange){
   const buttons=document.querySelectorAll(group+' button')
   buttons.forEach((button,i)=>button.onclick=()=>{
     buttons.forEach(b=>b.setAttribute('aria-pressed',b===button))
     onChange(button,i)
   })
 }
 const mode=document.querySelector('#mode'),classic=mode.textContent
 select('.modes',(_,i)=>mode.textContent=i?'Three lives, continuous waves. The swarm speeds up as you survive. Keep your combo going for a higher score.':classic)
 select('.tiers',b=>{
   document.querySelector('.roster strong').textContent=b.textContent+' · '+(b.dataset.price==='FREE'?'Free':b.dataset.price+' per ship')
   document.querySelector('.roster span').textContent=b.dataset.list
 })
}
if(!navigator.globalPrivacyControl&&navigator.doNotTrack!=='1'&&/^(www\.)?wsdrift\.com$/.test(location.hostname)){
 const counter=document.createElement('script')
 counter.dataset.goatcounter='https://wsdrift.goatcounter.com/count'
 counter.src='https://gc.zgo.at/count.js'
 document.head.append(counter)
 const tally=document.createElement('script')
 tally.src='https://tally.so/widgets/embed.js'
 document.head.append(tally)
 if(modal){
   fetch('https://wsdrift.goatcounter.com/counter/TOTAL.json').then(r=>r.ok?r.json():null).then(data=>{
     const count=Number(String(data?.count).replaceAll(',',''))
     const visits=document.querySelector('#visits')
     if(visits&&Number.isSafeInteger(count)&&count>0){
       visits.textContent=count.toLocaleString()+' visits since launch'
       visits.hidden=false
     }
   }).catch(()=>{});

  
 }
}
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.add('arrive');observer.unobserve(entry.target)}
 }),{threshold:.04})
 document.querySelectorAll('main section:not(.hero),.article .card').forEach(el=>observer.observe(el))
}
