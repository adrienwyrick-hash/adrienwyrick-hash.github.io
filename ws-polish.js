/* WS Experience v1 — targeted, progressive enhancement, no navigation interception. */
(() => {
 'use strict';
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const mouse=matchMedia('(hover: hover) and (pointer: fine)');
 const mounted=new WeakMap();
 function mount(root){
  if(!root||mounted.has(root))return mounted.get(root);
  const controls=new AbortController();
  const {signal}=controls;
  const animations=new Set();
  const glows=[];
  let observer;
  const reveal=(target)=>{
   if(preference.matches||!target.animate||target.closest('[hidden]'))return;
   const animation=target.animate([{opacity:.65,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:460,easing:'cubic-bezier(.2,.8,.2,1)'});
   animations.add(animation);
   animation.finished.catch(()=>{}).finally(()=>animations.delete(animation));
  };
  // Initial viewport remains readable without waiting for JavaScript or animation.
  if('IntersectionObserver' in window){
   observer=new IntersectionObserver(entries=>{
    for(const item of entries){
     if(!item.isIntersecting)continue;
     observer.unobserve(item.target);
     if(item.target.getBoundingClientRect().top>innerHeight*.12)reveal(item.target);
    }
   },{threshold:.08});
   root.querySelectorAll('[data-ws-reveal]').forEach(el=>{
    if(el.getBoundingClientRect().top>=innerHeight)observer.observe(el);
   });
  }
  root.querySelectorAll('[data-ws-spotlight]').forEach(el=>{
   const glow=document.createElement('span');
   glow.className='ws-spotlight'; glow.setAttribute('aria-hidden','true');el.append(glow);
   glows.push(glow);
   let frame=0,point;
   const reset=()=>{if(frame)cancelAnimationFrame(frame);frame=0;point=null;glow.style.removeProperty('--ws-x');glow.style.removeProperty('--ws-y')};
   el.addEventListener('pointermove',event=>{
    if(preference.matches||!mouse.matches||event.pointerType!=='mouse')return;
    point=[event.clientX,event.clientY];
    if(frame)return;
    frame=requestAnimationFrame(()=>{
     frame=0;if(!point||!el.isConnected||preference.matches)return;
     const rect=el.getBoundingClientRect();
     if(!rect.width||!rect.height)return;
     glow.style.setProperty('--ws-x',Math.max(0,Math.min(100,(point[0]-rect.left)/rect.width*100))+'%');
     glow.style.setProperty('--ws-y',Math.max(0,Math.min(100,(point[1]-rect.top)/rect.height*100))+'%');
    });
   },{passive:true,signal});
   el.addEventListener('pointerleave',reset,{signal});
   preference.addEventListener('change',reset,{signal});
   signal.addEventListener('abort',reset,{once:true});
  });
  preference.addEventListener('change',()=>{if(preference.matches)for(const animation of animations)animation.cancel()},{signal});
  const teardown=()=>{controls.abort();observer?.disconnect();for(const animation of animations)animation.cancel();glows.forEach(el=>el.remove());mounted.delete(root)};
  mounted.set(root,teardown);
  return teardown;
 }
 window.WSExperience=Object.freeze({mount});
 const start=()=>{document.querySelectorAll('body[data-ws-experience]').forEach(mount)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
