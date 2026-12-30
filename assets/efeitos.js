// Efeitos da loja: as vitrines acendem como neon ao aparecer e os LEDs do banner principal falham de leve.
// Nada roda para quem pediu menos movimento no aparelho, e a loja funciona igual sem este arquivo.
(()=>{'use strict';
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,main=document.querySelector('#main');
 if(!main?.animate||!('IntersectionObserver' in window))return;
 // ---------- Vitrines que acendem, como o neon da loja ----------
 const some='.featured-category-card,.cat-card,.product-campaign';
 const light=el=>{
  if(document.documentElement.classList.contains('com-abertura'))return void setTimeout(light,300,el);
  if(!el.classList.contains('fx-apagado'))return;el.classList.remove('fx-apagado');const wait=Math.min(3,[...el.parentElement.children].indexOf(el))*110;
  el.animate([{filter:'brightness(.15)'},{filter:'brightness(.95)',offset:.22},{filter:'brightness(.4)',offset:.38},{filter:'brightness(1.12)',offset:.75},{filter:'brightness(1)'}],{duration:950,delay:wait,easing:'ease-out',fill:'backwards'});
 };
 const seen=new IntersectionObserver(list=>{for(const i of list)if(i.isIntersecting){seen.unobserve(i.target);light(i.target);}},{threshold:.2});
 // ---------- LEDs do banner principal ----------
 // Por cima da arte acesa fica a mesma arte apagada, que aparece por instantes. Trocou o banner no painel, o efeito some.
 const leds=()=>main.querySelectorAll('.slide img.campaign-photo').forEach(img=>{
  if(img.dataset.fx||!/\/banner-principal\.jpg(\?|$)/.test(img.src))return;img.dataset.fx='1';
  const url=n=>img.src.replace('banner-principal.jpg',n),box=document.createElement('span');box.className='led';box.setAttribute('aria-hidden','true');
  box.innerHTML='<picture><source media="(max-width: 640px)"><img alt=""></picture>'.repeat(2);
  box.querySelectorAll('source').forEach(x=>{x.srcset=url('banner-principal-apagado-celular.jpg');});box.querySelectorAll('img').forEach(x=>{x.src=url('banner-principal-apagado.jpg');});
  img.closest('picture').after(box);
 });
 new MutationObserver(()=>{if(calm())return;leds();main.querySelectorAll(some).forEach(el=>{if(el.dataset.fx)return;el.dataset.fx='1';el.classList.add('fx-apagado');seen.observe(el);});}).observe(main,{childList:true});
})();
