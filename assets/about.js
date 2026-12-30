// Página Sobre. Tudo vem do painel; blocos sem conteúdo não aparecem.
(()=>{'use strict';
 const svg=(d,s=30)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
 const arrow=svg('<path d="M6 18 18 6M8 6h10v10"/>',22);
 function mount(main,{cfg,esc,safeURL,picture,icons}){
  const a={heroEyebrow:'NOSSA HISTÓRIA',heroTitle:'O ESTILO QUE MOVE A SUA IDENTIDADE.',storyEyebrow:'QUEM SOMOS',storyTitle:'MAIS QUE MODA. ATITUDE.',storyText:cfg.institutional?.sobre||'',highlights:[],...(cfg.aboutPage||{})},c=cfg.contactPage||{};
  const hero=safeURL(a.heroImage,true)||safeURL(a.heroMobileImage,true),mobile=safeURL(a.heroMobileImage,true),photo=safeURL(a.storyImage,true);
  const slogan=String(c.heroSubtitle||'').split(/(?<=[.!?])\s+|\n/).map(t=>t.replace(/[.\s]+$/,'')).filter(t=>t&&t.length<40),tape=slogan.length>1?slogan.map((t,i)=>`<span class="${i%2?'alt':''}">${esc(t)}</span><i></i>`).join('').repeat(8):'';
  // A última frase, quando curta, vira o destaque do texto.
  const parts=String(a.storyText||'').split(/\n\s*\n/).map(t=>t.trim()).filter(Boolean),last=parts.length>1&&parts.at(-1).length<=110?parts.pop():'';
  const fotos=(a.gallery||[]).map(g=>({...g,src:safeURL(g.image,true)})).filter(g=>g.src),local=String(c.address||'').split(/\s+-\s+(?=\D)/)[0].trim();
  main.innerHTML=`<article class="ab"><section class="ab-hero${hero?'':' plain'}">${hero?picture(hero,mobile,a.heroAlt,'',true):''}<div class="ab-in">${a.heroEyebrow?`<span class="ct-tag">${esc(a.heroEyebrow)}</span>`:''}<h1>${esc(a.heroTitle)}</h1></div></section>
  ${tape?`<div class="ct ab-tapes"><div class="ct-tapes" aria-hidden="true"><div class="ct-tape back"><div>${tape}</div></div><div class="ct-tape"><div>${tape}</div></div></div></div>`:''}
  <section class="ab-story${photo?'':' solo'}"><div class="ab-copy">${a.storyEyebrow?`<p class="ab-eye">${esc(a.storyEyebrow)}</p>`:''}<h2>${esc(a.storyTitle)}</h2>${parts.map(t=>`<p>${esc(t)}</p>`).join('')}${last?`<p class="ab-last">${esc(last)}</p>`:''}</div>${photo?`<div class="ab-photo">${picture(photo,'',a.storyAlt,'')}</div>`:''}</section>
  ${fotos.length?`<section class="ab-shop"><h2>Por dentro da loja</h2><div class="ab-grid n${fotos.length}">${fotos.map(g=>`<figure><img src="${esc(g.src)}" alt="${esc(g.alt||g.caption||'')}" loading="lazy">${g.caption?`<figcaption>${esc(g.caption)}</figcaption>`:''}</figure>`).join('')}</div></section>`:''}
  ${a.highlights.length?`<section class="ab-why" aria-label="Diferenciais da marca"><ul>${a.highlights.map(h=>`<li><span>${svg(Object.hasOwn(icons,h.icon)?icons[h.icon]:icons.star)}</span><h3>${esc(h.title)}</h3><p>${esc(h.text)}</p></li>`).join('')}</ul></section>`:''}
  <section class="ab-end"><h2>${local?'Vem conhecer':'Escolha o seu'}</h2>${local?`<p>${esc(local)}</p>`:''}<div><a class="ct-btn dark" href="#/catalogo">Ver produtos ${arrow}</a><a class="ct-btn clear" href="#/info/contato">${local?'Como chegar':'Falar com a loja'}</a></div></section></article>`;
 }
 window.MaquinistaAbout={mount};
})();
