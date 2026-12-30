// Botão flutuante do WhatsApp. Só aparece com o número preenchido em Contato, no painel.
(()=>{'use strict';
 const still=matchMedia('(prefers-reduced-motion:reduce)');let link=null,number='',last=0,pos=0,speed=0,running=false;
 const path=()=>location.hash.startsWith('#/')?location.hash.slice(1):location.pathname;
 function text(){
  const name=path().startsWith('/produto/')?document.querySelector('#main h1')?.textContent.trim():'';
  return name?`Oi! Vim pelo site e gostei deste produto: ${name}. Ainda tem?`:'Oi! Vim pelo site da loja e queria uma ajuda.';
 }
 function refresh(){if(!link)return;link.hidden=/^\/(checkout|finalizar)/.test(path());link.href='https://wa.me/'+number+'?text='+encodeURIComponent(text());}
 // Acompanha a rolagem: é puxado pelo movimento da página e volta ao lugar com suavidade.
 function frame(){
  speed=(speed-pos*.045)*.86;pos+=speed;
  if(Math.abs(pos)<.2&&Math.abs(speed)<.1){pos=speed=0;running=false;link.style.translate='';return;}
  link.style.translate=`0 ${pos.toFixed(1)}px`;requestAnimationFrame(frame);
 }
 function scrolled(){
  const y=scrollY,d=y-last;last=y;if(!link||link.hidden||still.matches)return;
  speed-=Math.max(-9,Math.min(9,d*.09));pos=Math.max(-70,Math.min(14,pos));
  if(!running){running=true;requestAnimationFrame(frame);}
 }
 function render(cfg){
  number=String(cfg.contactPage?.whatsapp||'').replace(/\D/g,'');if(number.length===10||number.length===11)number='55'+number;
  if(number.length<12){link?.remove();link=null;return;}
  if(!link){
   link=document.createElement('a');link.className='whats';link.target='_blank';link.rel='noopener';
   link.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.200-4A8 8 0 1 1 8.200 19z"/><path d="M9 9c0 3 3 6 6 6l1-1.700-2.200-1-1 1c-1-.4-1.800-1.200-2.200-2.200l1-1-1-2.100z"/></svg><span>Fale no WhatsApp</span>';
   link.addEventListener('pointerdown',refresh);link.addEventListener('focus',refresh);link.addEventListener('click',refresh);
   document.body.append(link);last=scrollY;addEventListener('scroll',scrolled,{passive:true});
   new MutationObserver(refresh).observe(document.querySelector('#main'),{childList:true});
  }
  refresh();
 }
 window.MaquinistaWhats={render};
})();
