// Ampliar foto em tela cheia: clique para aproximar, arraste para andar, setas para trocar.
(()=>{'use strict';
 const svg=d=>`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
 let box,view,img,photos=[],at=0,title='',near=false,done=null,drag=null,moved=false;
 function build(){
  box=document.createElement('dialog');box.className='zoom';
  box.innerHTML=`<div class="zoom-view"><img alt="" draggable="false"></div><div class="zoom-top"><span class="zoom-count" role="status"></span><button type="button" data-z="near"></button><button type="button" data-z="close" aria-label="Fechar">${svg('m5 5 14 14M19 5 5 19')}</button></div><button type="button" class="zoom-go prev" data-z="-1" aria-label="Foto anterior">${svg('m15 5-7 7 7 7')}</button><button type="button" class="zoom-go next" data-z="1" aria-label="Próxima foto">${svg('m9 5 7 7-7 7')}</button>`;
  document.body.append(box);view=box.querySelector('.zoom-view');img=view.querySelector('img');
  box.addEventListener('click',ev=>{
   const b=ev.target.closest('[data-z]');
   if(b){const z=b.dataset.z;if(z==='close')box.close();else if(z==='near')scale(!near);else go(Number(z));return;}
   if(moved){moved=false;return;}
   if(ev.target===img)scale(!near,ev);else box.close();
  });
  box.addEventListener('close',()=>{document.documentElement.style.overflow='';const f=done;done=null;f?.(at);});
  box.addEventListener('keydown',ev=>{
   if(near&&ev.key.startsWith('Arrow'))return;
   if(ev.key==='ArrowRight'){ev.preventDefault();go(1);}else if(ev.key==='ArrowLeft'){ev.preventDefault();go(-1);}
  });
  view.addEventListener('pointerdown',ev=>{moved=false;drag={x:ev.clientX,y:ev.clientY,l:view.scrollLeft,t:view.scrollTop,mouse:ev.pointerType==='mouse'};});
  view.addEventListener('pointermove',ev=>{
   if(!drag||!near||!drag.mouse||!ev.buttons)return;const x=ev.clientX-drag.x,y=ev.clientY-drag.y;if(Math.abs(x)+Math.abs(y)>6)moved=true;
   view.scrollLeft=drag.l-x;view.scrollTop=drag.t-y;
  });
  view.addEventListener('pointerup',ev=>{
   if(drag&&!near){const x=ev.clientX-drag.x,y=ev.clientY-drag.y;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.4){moved=true;setTimeout(()=>{moved=false;},350);go(x<0?1:-1);}}drag=null;
  });
  for(const mudou of ['popstate','hashchange'])addEventListener(mudou,()=>{if(box.open)box.close();});
  addEventListener('resize',()=>{if(box.open)scale(false);});
 }
 // O tamanho é calculado para a foto caber inteira; aproximada, fica 2,4 vezes maior.
 function scale(on,ev){
  const r=img.getBoundingClientRect(),fx=ev?(ev.clientX-r.left)/r.width:.5,fy=ev?(ev.clientY-r.top)/r.height:.5;
  near=on;box.classList.toggle('near',on);const W=view.clientWidth,H=view.clientHeight,w=img.naturalWidth||1,h=img.naturalHeight||1,k=Math.min(W/w,H/h)*(on?2.4:1);
  img.style.width=Math.round(w*k)+'px';img.style.height=Math.round(h*k)+'px';
  if(on){view.scrollLeft=fx*w*k-W/2;view.scrollTop=fy*h*k-H/2;}
  const b=box.querySelector('[data-z=near]');b.setAttribute('aria-label',on?'Afastar':'Aproximar');b.innerHTML=svg(on?'M4 10a6 6 0 1 0 12 0 6 6 0 0 0-12 0M14.500 14.500 21 21M7 10h6':'M4 10a6 6 0 1 0 12 0 6 6 0 0 0-12 0M14.500 14.500 21 21M7 10h6M10 7v6');
 }
 function show(){
  img.style.visibility='hidden';img.onload=()=>{scale(false);img.style.visibility='';};img.src=photos[at];img.alt=title+(photos.length>1?`, foto ${at+1}`:'');
  if(img.complete&&img.naturalWidth)img.onload();
  box.querySelector('.zoom-count').textContent=photos.length>1?`${at+1} / ${photos.length}`:'';
 }
 function go(d){if(photos.length<2)return;at=(at+d+photos.length)%photos.length;show();}
 function open(list,start,name,onClose){
  if(!list.length)return;if(!box)build();photos=list;at=start;title=name;done=onClose;moved=false;
  box.setAttribute('aria-label','Foto ampliada: '+name);box.classList.toggle('one',list.length<2);document.documentElement.style.overflow='hidden';box.showModal();show();
 }
 window.MaquinistaZoom={open};
})();
