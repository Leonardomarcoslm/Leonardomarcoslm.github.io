// Slides do banner principal: passa sozinho, aceita arrastar, setas, bolinhas e pausa.
(()=>{'use strict';
 const WAIT=6000,TICK=250,still=matchMedia('(prefers-reduced-motion:reduce)');
 let index=0,paused=false,elapsed=0,startX=null,startY=0,moved=false;
 const chevron=d=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
 const pauseIcon=()=>paused?chevron('M8 5v14l11-7z'):chevron('M8 5v14M16 5v14');
 function render(items){
  if(index>=items.length)index=0;elapsed=0;
  const many=items.length>1;
  return `<div class="live-carousel slides" ${many?'role="region" aria-roledescription="carrossel" aria-label="Destaques da loja"':''}><div class="slides-view">${items.map((html,i)=>`<div class="slide${i===index?' on':''}" ${many?`role="group" aria-label="${i+1} de ${items.length}"`:''} ${i===index?'':'inert'}>${i===index?html:html.replace('fetchpriority="high"','fetchpriority="low"')}</div>`).join('')}</div>${many?`<button type="button" class="slides-arrow prev" data-slides="-1" aria-label="Banner anterior">${chevron('m15 5-7 7 7 7')}</button><button type="button" class="slides-arrow next" data-slides="1" aria-label="Próximo banner">${chevron('m9 5 7 7-7 7')}</button><div class="slides-bar">${items.map((_,i)=>`<button type="button" class="slides-dot" data-slides-to="${i}" aria-label="Ver banner ${i+1}" ${i===index?'aria-current="true"':''}><span></span></button>`).join('')}<button type="button" class="slides-pause" data-slides-pause aria-label="${paused?'Continuar':'Pausar'} a troca automática">${pauseIcon()}</button></div>`:''}</div>`;
 }
 function go(root,to,dir){
  const all=[...root.querySelectorAll('.slide')],n=all.length;to=(to+n)%n;elapsed=0;if(n<2||to===index)return;
  const from=all[index],next=all[to];index=to;
  for(const s of all){s.getAnimations().forEach(a=>a.cancel());s.classList.toggle('on',s===next);s.inert=s!==next;}
  root.querySelectorAll('.slides-dot').forEach((d,i)=>i===to?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));
  if(still.matches)return;
  const time={duration:650,easing:'cubic-bezier(.65,0,.2,1)'};
  from.animate([{transform:'none',visibility:'visible'},{transform:`translateX(${-100*dir}%)`,visibility:'visible'}],time);
  next.animate([{transform:`translateX(${100*dir}%)`},{transform:'none'}],time);
 }
 document.addEventListener('click',ev=>{
  const root=ev.target.closest?.('.slides');if(!root)return;
  // Arrastar não pode abrir o link do banner.
  if(moved){moved=false;ev.preventDefault();ev.stopPropagation();return;}
  const b=ev.target.closest('[data-slides],[data-slides-to],[data-slides-pause]');if(!b)return;
  if(b.dataset.slides)go(root,index+Number(b.dataset.slides),Number(b.dataset.slides));
  else if(b.dataset.slidesTo!==undefined){const to=Number(b.dataset.slidesTo);go(root,to,to>index?1:-1);}
  else{paused=!paused;elapsed=0;b.innerHTML=pauseIcon();b.setAttribute('aria-label',(paused?'Continuar':'Pausar')+' a troca automática');}
 },true);
 document.addEventListener('touchstart',ev=>{moved=false;const v=ev.target.closest?.('.slides-view');startX=v&&ev.touches.length===1?ev.touches[0].clientX:null;startY=ev.touches[0].clientY;},{passive:true});
 document.addEventListener('touchend',ev=>{
  if(startX===null)return;const t=ev.changedTouches[0],x=t.clientX-startX,y=t.clientY-startY,root=ev.target.closest?.('.slides');startX=null;
  if(root&&Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4){moved=true;setTimeout(()=>{moved=false;},400);go(root,index+(x<0?1:-1),x<0?1:-1);}
 },{passive:true});
 // Um só relógio, mesmo quando a página inicial é redesenhada.
 setInterval(()=>{
  const root=document.querySelector('.slides');if(!root||paused||still.matches||document.hidden||startX!==null||document.documentElement.classList.contains('com-abertura'))return;
  if(root.querySelector('.slides-view').matches(':hover')&&matchMedia('(hover:hover)').matches||root.querySelector(':focus-visible'))return;
  const r=root.getBoundingClientRect();if(r.bottom<120||r.top>innerHeight-120)return;
  elapsed+=TICK;if(elapsed>=WAIT)go(root,index+1,1);
 },TICK);
 window.MaquinistaSlides={render};
})();
