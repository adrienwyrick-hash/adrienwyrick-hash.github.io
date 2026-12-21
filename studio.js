window.trackStudio=function(event){
 if(navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 fetch('https://wsdrift-website.netlify.app/api/count/'+event,{method:'POST',keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>{})
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(!a)return
 if(a.hostname==='apps.apple.com'){trackStudio('store');trackStudio(a.closest('header')?'store-header':a.closest('dialog')?'store-game':'store-page')}
 else if(a.pathname==='/signup')trackStudio('trial')
 else if(a.pathname==='/tour/')trackStudio('tour')
},true)
if(location.pathname==='/')trackStudio('visit')
