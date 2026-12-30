// Rodapé: benefícios, links, redes, pagamento, nome gigante e dados legais.
(()=>{'use strict';
 const svg=(d,s=26)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
 const icon={swap:svg('<path d="M4 11a8 8 0 0 1 13.7-5.2L20 8M20 3v5h-5M20 13a8 8 0 0 1-13.7 5.2L4 16M4 21v-5h5"/>'),lock:svg('<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M3 9h18"/><rect x="8.5" y="14" width="7" height="6" rx="1" fill="var(--foot)"/><path d="M10 14v-1.2a2 2 0 0 1 4 0V14"/>'),truck:svg('<path d="M2 6h12v10H2zM14 10h4l4 3.5V16h-8z"/><circle cx="7" cy="17.5" r="2" fill="var(--foot)"/><circle cx="17.5" cy="17.5" r="2" fill="var(--foot)"/>'),help:svg('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 2-2 2.5-5 2.5"/>'),
  Instagram:svg('<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.7 7.3h.01"/>',20),Facebook:svg('<path d="M14.5 21v-8h2.7l.5-3.2h-3.2V7.9c0-1 .4-1.6 1.7-1.6h1.6V3.4C17.300 3.200 16.400 3 15.400 3c-2.500 0-4 1.500-4 4.300v2.500H8.700V13h2.700v8"/>',20),WhatsApp:svg('<path d="M4 20l1.200-4A8 8 0 1 1 8.200 19z"/><path d="M9 9c0 3 3 6 6 6l1-1.700-2.200-1-1 1c-1-.4-1.800-1.200-2.200-2.200l1-1-1-2.100z"/>',20)};
 function render(ctx){
  const {cfg,collections,esc,safeURL}=ctx,root=document.querySelector('footer');if(!root)return;
  const c=cfg.contactPage||{},s=cfg.social||{},link=(href,t)=>`<li><a href="${esc(href)}">${esc(t)}</a></li>`,tel=v=>String(v||'').replace(/[^\d+]/g,'');
  const has=new Set(ctx.products.flatMap(p=>(p.product_collections||[]).map(x=>x.collection_id))),cats=collections.filter(x=>has.has(x.id)).slice(0,8);
  const social=[['Instagram',s.instagramUrl||c.instagramUrl],['Facebook',s.facebookUrl||c.facebookUrl],['WhatsApp',s.whatsappUrl]].map(([n,u])=>[n,safeURL(u||'')]).filter(([,u])=>/^https:/.test(u));
  // Mostra só o que a loja realmente configurou.
  const help=[link('#/info/contato','Fale com a loja'),cfg.localCheckout?link('#/favoritos','Meus favoritos'):'',link('#/conta','Minha conta'),c.email?link('mailto:'+c.email,c.email):'',c.phone?link('tel:'+tel(c.phone),c.phone):'',c.whatsapp?link('https://wa.me/'+(d=>d.length<12?'55'+d:d)(String(c.whatsapp).replace(/\D/g,'')),'WhatsApp '+c.whatsapp):''].join('');
  const benefits=[['#/info/trocas','swap','Trocas e devoluções'],['#/info/termos','lock','Compra segura'],['#/catalogo','truck','Frete calculado pelo CEP'],['#/info/contato','help','Precisa de ajuda?']];
  const words=String(cfg.brand.name||'').trim().split(/\s+/),big=words.sort((a,b)=>b.length-a.length)[0]||'LOJA';
  root.className='foot';root.innerHTML=`<nav class="foot-benefits" aria-label="Atendimento">${benefits.map(([h,i,t])=>`<a href="${h}">${icon[i]}<span>${t}</span></a>`).join('')}</nav>
  <div class="foot-main"><div class="foot-brand"><div class="foot-call"><a class="logo" href="#/" aria-label="${esc(cfg.brand.name)}, início"><img src="${esc(safeURL(cfg.brand.logo,true))}" alt="${esc(cfg.brand.name)}" width="2160" height="720" loading="lazy"></a></div></div>
  <div class="foot-links"><div class="foot-cols"><section><h2>Sobre a marca</h2><ul>${link('#/info/sobre','Quem somos')}${link('#/info/trocas','Trocas e devoluções')}${link('#/info/privacidade','Privacidade')}${link('#/info/termos','Termos de uso')}</ul></section><section><h2>Loja</h2><ul>${cats.map(x=>link('#/catalogo?categoria='+encodeURIComponent(x.title),x.title)).join('')}${link('#/catalogo','Todos os produtos')}</ul></section><section><h2>Ajuda e contato</h2><ul>${help}</ul>${c.hours?`<p class="foot-hours">${esc(c.hours)}</p>`:''}</section>${social.length?`<section class="foot-social"><h2>Redes sociais</h2><ul>${social.map(([n,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${icon[n]}${n}</a></li>`).join('')}</ul></section>`:''}</div>${cfg.pix?'<p class="foot-pay">Forma de pagamento: <strong>Pix</strong></p>':''}</div></div>
  <div class="foot-name" aria-hidden="true"><svg preserveAspectRatio="xMidYMid meet"><text y="0">${esc(big)}</text></svg></div>
  <div class="foot-legal"><p>${esc(cfg.footer.tagline||'')}</p><p>© ${new Date().getFullYear()} ${esc(cfg.brand.name)}<br>${esc(cfg.footer.legal||'').replace(/\n/g,'<br>')}</p></div>`;
  // O nome ocupa a largura toda, seja qual for o tamanho da palavra.
  const fit=()=>{const g=root.querySelector('.foot-name svg'),b=g?.querySelector('text').getBBox();if(b?.width){const cap=b.height*.64,top=-cap;g.setAttribute('viewBox',`${b.x} ${top} ${b.width} ${cap*1.27}`);}};
  document.fonts.load("100px 'Maquinista Titulo'",big).then(fit,fit);
 }
 window.MaquinistaFooter={render};
})();
