// Página de produto: galeria, cor, tamanho, frete, compartilhar e favoritos deste aparelho.
(()=>{'use strict';
 const KEY='maquinista-favoritos';
 let ctx,main,p,media=[],at=0,color='',size='',swipe=null,picks=[];
 const e=v=>ctx.esc(v??''),money=v=>ctx.money(v,'BRL',2),img=u=>e(ctx.safeURL(u,true));
 const favs=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[];}catch{return [];}};
 function toggle(id){const now=favs(),on=!now.includes(id);try{localStorage.setItem(KEY,JSON.stringify(on?[id,...now].slice(0,100):now.filter(x=>x!==id)));}catch{ctx.notify('Seu navegador não permite salvar favoritos.');return now.includes(id);}return on;}
 const icon={heart:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9.3-9A5.2 5.2 0 0 1 12 6.6 5.2 5.2 0 0 1 21.300 11C19.500 15.400 12 20 12 20Z"/></svg>',left:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',right:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',share:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M5 11v9h14v-9"/></svg>'};
 const colors=()=>[...new Set(p.variants.map(v=>v.color).filter(Boolean))],sizes=()=>[...new Set(p.variants.map(v=>v.size).filter(Boolean))];
 const find=(c,s)=>p.variants.find(v=>v.color===c&&v.size===s);
 const current=()=>find(color,size);
 async function mount(target,path,context){
  main=target;ctx=context;if(path==='/favoritos')return favorites();
  const id=path.split('/')[2];main.innerHTML='<section class="section" role="status">Carregando produto…</section>';
  try{const r=await ctx.api('/api/shop/products/'+encodeURIComponent(id)+'?view=1');if(location.hash.split('?')[0]!=='#/produto/'+id)return;p=r.product;}catch(err){main.innerHTML=`<section class="section"><h1>Produto indisponível</h1><p>${e(err.message)}</p><a class="button" href="#/catalogo">Voltar ao catálogo</a></section>`;ctx.refresh(main);return;}
  media=[...p.images.map(i=>({url:i.url})),...(p.video?[{video:p.video}]:[])];at=0;
  const cs=colors(),open=c=>p.variants.some(v=>v.color===c&&v.is_available);color=cs.find(open)||cs[0]||'';const ss=sizes();size=ss.length===1?ss[0]:'';const pedido=new URLSearchParams(location.hash.split('?')[1]||'').get('sku'),alvo=pedido&&p.variants.find(v=>v.sku===pedido);if(alvo){color=alvo.color;size=alvo.size;}picks=(p.kit?.pieces||[]).map(x=>x.variants.length===1&&x.variants[0].is_available?x.variants[0].id:'');
  view();if(cs.length)goColor();
 }
 function view(){
  const back=ctx.collections().filter(c=>p.product_collections.some(x=>x.collection_id===c.id))[0],cs=colors(),ss=sizes(),long=(p.description||'').length>260;
  main.innerHTML=`<section class="section pp"><nav class="breadcrumb" aria-label="Caminho"><a href="#/">Início</a><span>/</span><a href="#/catalogo">Catálogo</a>${back?`<span>/</span><a href="#/catalogo?categoria=${encodeURIComponent(back.title)}">${e(back.title)}</a>`:''}</nav><div class="pp-grid">
  <div class="pp-media"><div class="pp-thumbs" role="group" aria-label="Fotos do produto">${media.map((m,i)=>`<button type="button" data-pp-go="${i}" aria-label="${m.video?'Ver vídeo':`Ver foto ${i+1}`}">${m.video?`<span class="pp-play">${icon.play}</span>`:`<img src="${img(m.url)}" alt="">`}</button>`).join('')}</div><div class="pp-stage" id="pp-stage"><div id="pp-show"></div>${media.length>1?`<div class="pp-arrows"><button type="button" data-pp-step="-1" aria-label="Foto anterior">${icon.left}</button><button type="button" data-pp-step="1" aria-label="Próxima foto">${icon.right}</button></div>`:''}</div></div>
  <div class="pp-info"><div class="pp-title"><h1>${e(p.title)}</h1><button type="button" class="pp-share" data-pp-share aria-label="Copiar link do produto">${icon.share}</button></div>${p.brand||back?`<p class="pp-sub">${e(p.brand||back.title)}</p>`:''}<p class="pp-sku" id="pp-sku" aria-live="polite" hidden></p><div id="pp-price" aria-live="polite"></div>
  ${cs.length?`<div class="pp-block"><h2>Cor: <span id="pp-color"></span></h2><div class="pp-colors" role="group" aria-label="Escolha a cor">${cs.map((c,i)=>{const u=p.color_images?.[c]||p.images[0]?.url;return `<button type="button" data-pp-color="${i}" aria-label="${e(c)}">${u?`<img src="${img(u)}" alt="">`:''}<small>${e(c)}</small></button>`;}).join('')}</div></div>`:''}
  ${ss.length?`<div class="pp-block"><div class="pp-row"><h2>Tamanho</h2>${p.size_table?.length?'<button type="button" class="pp-link" data-pp-table>Tabela de medidas</button>':''}</div>${p.fit_note?`<p class="pp-fit"><strong>Acerte o tamanho:</strong><br>${e(p.fit_note)}</p>`:''}<div class="pp-sizes" id="pp-sizes" role="group" aria-label="Escolha o tamanho"></div></div>`:''}
  ${kitBlock()}<p id="pp-stock" class="pp-stock" aria-live="polite" hidden></p><p id="pp-msg" class="pp-msg" role="alert"></p>${p.free_shipping?'<p class="pp-good">Frete grátis neste produto</p>':''}${p.lead_days?`<p class="pp-sub">Sob encomenda: envio em até ${Number(p.lead_days)} dias úteis.</p>`:''}
  <button type="button" class="button pp-buy" data-pp-buy>Adicionar à sacola</button><button type="button" class="button outline pp-fav" data-pp-fav></button>
  <p class="pp-sharing">Compartilhar: <a id="pp-wa" target="_blank" rel="noopener">WhatsApp</a><button type="button" class="pp-link" data-pp-share>Copiar link</button></p>
  <form class="pp-block pp-ship" id="pp-ship"><h2><label for="pp-cep">Calcular frete</label></h2><div><input id="pp-cep" inputmode="numeric" autocomplete="postal-code" maxlength="9" placeholder="00000-000"><button>Calcular</button></div><div id="pp-quote" role="status"></div><div class="pp-row"><a href="#/info/trocas">Trocas e devoluções</a><a href="https://buscacepinter.correios.com.br/app/endereco/index.php" target="_blank" rel="noopener">Não sei o CEP</a></div></form>
  <div class="pp-block"><h2>Descrição</h2><p id="pp-desc" class="pp-desc ${long?'cut':''}">${e(p.description||'Fale com a loja para saber mais sobre esta peça.')}</p>${long?'<button type="button" class="pp-link" data-pp-more aria-expanded="false">Ver mais detalhes do produto</button>':''}<ul id="pp-specs"></ul></div></div></div></section>${shelf()}`;
  ctx.refresh(main);ctx.shelves?.();hearts(main);main.querySelector('#pp-wa').href='https://wa.me/?text='+encodeURIComponent(p.title+' '+location.href);show();update();
 }
 // "Você também pode gostar": primeiro a mesma categoria, a partir do produto seguinte;
 // se a categoria tem poucas peças, completa com uma de cada outra categoria.
 function related(){
  const all=ctx.products(),i=all.findIndex(x=>x.id===p.id),list=[...all.slice(i+1),...all.slice(0,Math.max(0,i))].filter(x=>x.id!==p.id&&x.stock&&x.price!==null);
  const mine=new Set((p.product_collections||[]).map(x=>x.collection_id)),cats=x=>(x.product_collections||[]).map(c=>c.collection_id);
  const out=list.filter(x=>cats(x).some(c=>mine.has(c))).slice(0,12),groups=new Map();
  if(out.length<8){for(const x of list)if(!out.includes(x)){const c=cats(x)[0]||'';groups.set(c,[...(groups.get(c)||[]),x]);}
   while(out.length<8&&groups.size)for(const [c,g] of [...groups]){if(out.length<8)out.push(g.shift());if(!g.length)groups.delete(c);}}
  return out;
 }
 function shelf(){
  const list=related();if(!list.length)return '';
  const arrow=(n,l)=>`<button type="button" class="product-shelf-arrow" data-shelf-step="${n}" aria-controls="rec-track" aria-label="${l}">${n<0?icon.left:icon.right}</button>`;
  return `<section class="section product-shelf product-shelf-carousel rec-shelf" aria-labelledby="rec-title"><div class="section-head product-shelf-head"><div><h2 id="rec-title">Você também pode gostar</h2></div><div class="product-shelf-actions"><div class="product-shelf-controls">${arrow(-1,'Produtos anteriores')}${arrow(1,'Próximos produtos')}</div></div></div><div id="rec-track" class="product-grid product-shelf-track" tabindex="0" role="region" aria-label="Produtos sugeridos">${list.map(x=>ctx.card(x).replace(/<\/article>$/,`<button type="button" class="rec-add" data-rec-add="${e(x.id)}" aria-label="${x.kit?`Montar ${e(x.name)}`:`Adicionar ${e(x.name)} à sacola`}">${x.kit?'Montar kit':'Adicionar'}</button></article>`)).join('')}</div></section>`;
 }
 const put=id=>ctx.mutate(async()=>{ctx.renderCart(await ctx.api('/api/shop/cart/items','POST',{variant_id:id,quantity:1}));ctx.notify('Produto adicionado à sacola.');});
 // Uma opção só vai direto para a sacola; com tamanhos ou cores, a pessoa escolhe no painel lateral.
 function quick(id){
  const x=ctx.products().find(q=>q.id===id);if(!x)return;if(x.kit){location.hash='#/produto/'+x.id;return;}const vs=x.variants||[];if(vs.length===1)return put(vs[0].id);
  const cor=vs.some(v=>v.color),u=ctx.safeURL(x.image,true);
  ctx.open(cor?'Escolha a opção':'Escolha o tamanho',`<div class="rec-pick">${u?`<img src="${e(u)}" alt="">`:''}<div><strong>${e(x.name)}</strong><span>${money(x.price)}</span></div></div><div class="pp-sizes rec-sizes${cor?' wide':''}" role="group" aria-label="Opções de ${e(x.name)}">${vs.map(v=>`<button type="button" data-rec-variant="${e(v.id)}" ${v.is_available?'':'disabled'}>${e([v.color,v.size].filter(Boolean).join(' · ')||v.title||'Único')}</button>`).join('')}</div>`);
 }
 // ---------- Kit: tamanho por peça; no modo "both", cada peça também é vendida sozinha ----------
 const reais=v=>money(v),low=x=>Math.min(...x.variants.map(v=>v.price));
 function kitBlock(){
  if(!p.kit)return '';const both=p.kit.pieces.some(x=>x.sold_alone);
  return `<div class="pp-block pp-kit"><h2 class="kit-title">${both?'Compre o look':'Monte seu kit'}</h2><p class="pp-sub">${both?'Leve o kit completo ou só a peça que você quer.':'Escolha o tamanho de cada peça.'}</p>${p.kit.pieces.map((x,i)=>{
   const u=x.thumbnail&&!p.images.some(m=>m.url===x.thumbnail)?ctx.safeURL(x.thumbnail,true):'',one=x.variants.length===1&&!x.variants[0].title;
   return `<div class="kit-piece">${u?`<img src="${e(u)}" alt="">`:''}<div class="kit-body"><div class="kit-name"><strong>${e(x.title)}</strong>${x.sold_alone?`<span id="kit-price-${i}">${reais(low(x))}</span>`:''}</div>${one?`<p class="pp-sub">${x.is_available?'Tamanho único':'Esgotado'}</p>`:`<div class="pp-sizes kit-sizes${x.variants.some(v=>v.color)?' wide':''}" role="group" aria-label="Tamanho de ${e(x.title)}">${x.variants.map((v,n)=>`<button type="button" data-kit-size="${i}:${n}" aria-pressed="false" ${v.is_available?'':'disabled'} aria-label="${e(v.title)}${v.is_available?'':', esgotado'}">${e(v.title)}</button>`).join('')}</div>`}<p id="kit-stock-${i}" class="pp-stock" aria-live="polite" hidden></p>${x.sold_alone&&x.is_available?`<button type="button" class="kit-one" data-kit-one="${i}">Adicionar só esta peça</button>`:''}</div></div>`;}).join('')}<p id="kit-save" class="pp-good"></p></div>`;
 }
 // Quantidade em estoque. Produto sem estoque controlado não mostra número.
 const units=n=>n===1?'Última unidade disponível':n<=3?`Últimas ${n} unidades disponíveis`:`${n} unidades disponíveis`;
 function stock(v,pool){
  const box=main.querySelector('#pp-stock'),open=pool.filter(x=>x.is_available),known=!p.kit&&open.length>0&&open.every(x=>x.manage_inventory&&Number.isInteger(x.inventory_quantity)),n=known?open.reduce((s,x)=>s+x.inventory_quantity,0):0;
  box.hidden=!n;const each=!v&&sizes().length>1;box.classList.toggle('few',!each&&n>0&&n<=3);
  // Sem tamanho escolhido, mostra um por um: a soma confundia.
  box.textContent=!n?'':each?'Disponível por tamanho: '+open.map(x=>`${x.size} (${x.inventory_quantity})`).join(', '):units(n);
 }
 function kitUpdate(){
  const list=p.kit.pieces,sum=list.reduce((s,x,i)=>s+(x.variants.find(v=>v.id===picks[i])?.price??low(x)),0),now=p.variants[0].prices[0].sale_amount??p.variants[0].prices[0].amount;
  main.querySelectorAll('[data-kit-size]').forEach(b=>{const [i,n]=b.dataset.kitSize.split(':').map(Number);b.setAttribute('aria-pressed',String(list[i].variants[n].id===picks[i]));});
  list.forEach((x,i)=>{const t=main.querySelector('#kit-price-'+i),v=x.variants.find(v=>v.id===picks[i]);if(t&&v)t.textContent=reais(v.price);
   const q=main.querySelector('#kit-stock-'+i),w=v||(x.variants.length===1?x.variants[0]:null),n=w?.is_available&&Number.isInteger(w.inventory_quantity)?w.inventory_quantity:0;q.hidden=!n;q.textContent=n?units(n):'';q.classList.toggle('few',n>0&&n<=3);});
  main.querySelector('#kit-save').textContent=list.every(x=>x.sold_alone)&&sum>now?`No kit você economiza ${reais(sum-now)}`:'';
 }
 function missing(i){const x=p.kit.pieces[i];message(`Escolha o tamanho: ${x.title}.`,true);main.querySelector(`[data-kit-size^="${i}:"]:not(:disabled)`)?.focus();}
 function show(){const m=media[at],box=main.querySelector('#pp-show');box.innerHTML=!m?'<div class="pp-none">Sem foto</div>':m.video?`<iframe src="${e(m.video)}" title="Vídeo de ${e(p.title)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`:`<button type="button" class="pp-main" data-pp-zoom aria-label="Ampliar foto"><img src="${img(m.url)}" alt="${e(p.title)}, foto ${at+1}"></button>`;main.querySelector('#pp-stage').classList.toggle('video',Boolean(m?.video));main.querySelectorAll('[data-pp-go]').forEach((b,i)=>b.setAttribute('aria-current',String(i===at)));const t=main.querySelector(`[data-pp-go="${at}"]`),list=t?.parentElement;if(t){list.scrollLeft=t.offsetLeft-list.clientWidth/2+t.clientWidth/2;list.scrollTop=t.offsetTop-list.clientHeight/2+t.clientHeight/2;}}
 const step=n=>{at=(at+n+media.length)%media.length;show();};
 function goColor(){const u=p.color_images?.[color],i=media.findIndex(m=>u&&m.url===u);if(i>=0){at=i;show();}}
 function update(){
  const v=current(),pool=v?[v]:p.variants.filter(x=>(!color||x.color===color)),pr=x=>x.prices[0].sale_amount??x.prices[0].amount,best=[...pool].sort((a,b)=>pr(a)-pr(b))[0],now=pr(best),old=best.prices[0].amount,varies=new Set(pool.map(pr)).size>1;
  main.querySelector('#pp-price').innerHTML=`<p class="pp-price">${varies?'<small>a partir de</small> ':''}<strong>${money(now)}</strong>${old>now?` <del>${money(old)}</del> <span>${Math.round((old-now)/old*100)}% off</span>`:''}</p>`;
  const cod=v?.sku||ctx.skuBase(p),linha=main.querySelector('#pp-sku');linha.hidden=!cod;linha.textContent=cod?'Código (SKU): '+cod:'';
  const cs=colors(),ss=sizes();if(cs.length){main.querySelector('#pp-color').textContent=color;main.querySelectorAll('[data-pp-color]').forEach((b,i)=>{b.setAttribute('aria-pressed',String(cs[i]===color));b.classList.toggle('out',!p.variants.some(x=>x.color===cs[i]&&x.is_available));});}
  if(ss.length)main.querySelector('#pp-sizes').innerHTML=ss.map((s,i)=>{const x=find(color,s),ok=x?.is_available;return `<button type="button" data-pp-size="${i}" aria-pressed="${s===size}" ${ok?'':'disabled'} aria-label="${e(s)}${ok?'':', esgotado'}">${e(s)}</button>`;}).join('');
  const sold=!pool.some(x=>x.is_available),buy=main.querySelector('[data-pp-buy]');buy.disabled=sold;buy.textContent=sold?'Esgotado':p.kit?`Levar o kit completo · ${money(now)}`:'Adicionar à sacola';if(p.kit)kitUpdate();
  message('');stock(v,pool);
  main.querySelector('#pp-specs').innerHTML=[[ 'Cor',color],['Tamanhos',ss.join(', ')],['Marca',p.brand]].filter(x=>x[1]).map(([k,t])=>`<li>${k}: ${e(t)}</li>`).join('');fav();
 }
 function message(t,bad=false){const m=main.querySelector('#pp-msg');m.textContent=t;m.classList.toggle('bad',bad);}
 function fav(){const b=main.querySelector('[data-pp-fav]');if(!b)return;const on=favs().includes(p.id);b.setAttribute('aria-pressed',String(on));b.innerHTML=(on?'Salvo nos favoritos ':'Salvar como favorito ')+icon.heart;}
 async function buy(){
  if(sizes().length&&!size){message('Escolha um tamanho.',true);main.querySelector('#pp-sizes button:not(:disabled)')?.focus();return;}
  const v=current();if(!v?.is_available){message('Essa combinação está esgotada.',true);return;}
  if(p.kit){const i=picks.findIndex(x=>!x);if(i>=0)return missing(i);message('');}
  await ctx.mutate(async()=>{ctx.renderCart(await ctx.api('/api/shop/cart/items','POST',{variant_id:v.id,quantity:1,...(p.kit?{parts:picks}:{})}));ctx.notify(p.kit?'Kit adicionado à sacola.':'Produto adicionado à sacola.');});
 }
 async function ship(ev){
  ev.preventDefault();const input=main.querySelector('#pp-cep'),box=main.querySelector('#pp-quote'),cep=input.value.replace(/\D/g,'');if(cep.length!==8){box.textContent='Digite os 8 números do CEP.';input.focus();return;}
  box.textContent='Calculando…';try{const v=current()||p.variants.find(x=>x.color===color&&x.is_available)||p.variants[0],q=await ctx.api(`/api/shop/shipping-quote?variant=${encodeURIComponent(v.id)}&cep=${cep}`);box.innerHTML=q.options.length?`${q.place?`<p>Entrega em ${e(q.place)}</p>`:''}${q.options.map(o=>`<p class="pp-opt"><span><strong>${e(o.title)}</strong><small>${o.method==='ship'?e(o.eta||(o.days?`Até ${o.days} ${o.days===1?'dia útil':'dias úteis'}${o.id==='ship'?' depois do envio':''}`:'Prazo combinado com a loja')):e(o.address)}</small></span><b>${o.price?money(o.price):'Grátis'}</b></p>`).join('')}${q.missing_for_free?`<p>Faltam ${money(q.missing_for_free)} para o frete grátis.</p>`:''}`:'Não encontramos entrega para este CEP. Fale com a loja.';}catch(err){box.textContent=err.message;}
 }
 async function favorites(){
  main.innerHTML='<section class="section" role="status">Carregando favoritos…</section>';const list=ctx.products().filter(x=>favs().includes(x.id));
  main.innerHTML=`<section class="section"><h1>Seus favoritos</h1>${list.length?`<p class="fine">Ficam salvos só neste aparelho.</p><div class="product-grid">${list.map(ctx.card).join('')}</div>`:'<p>Você ainda não salvou nenhum produto. Toque no coração de uma peça para guardar aqui.</p><a class="button" href="#/catalogo">Ver produtos</a>'}</section>`;ctx.refresh(main);hearts();
 }
 function hearts(root=document){const f=favs();root.querySelectorAll('.favorite-button').forEach(b=>{const on=f.includes(b.dataset.id);if(b.textContent!==(on?'♥':'♡'))b.textContent=on?'♥':'♡';b.setAttribute('aria-pressed',String(on));});}
 async function share(){const url=location.href;try{await navigator.clipboard.writeText(url);ctx.notify('Link copiado.');}catch{ctx.notify('Copie o endereço na barra do navegador.');}}
 document.addEventListener('click',ev=>{
  const h=ev.target.closest('.favorite-button');if(h&&ctx?.enabled()){ev.preventDefault();ev.stopImmediatePropagation();const on=toggle(h.dataset.id);hearts();ctx.notify(on?'Salvo nos favoritos.':'Retirado dos favoritos.');if(location.hash==='#/favoritos')favorites();return;}
  const r=ev.target.closest('[data-rec-add],[data-rec-variant]');if(r){r.dataset.recAdd?quick(r.dataset.recAdd):put(r.dataset.recVariant);return;}
  const b=ev.target.closest('.pp button');if(!b)return;const d=b.dataset;
  if(d.ppGo)at=Number(d.ppGo),show();if(d.ppStep)step(Number(d.ppStep));
  if(d.ppColor){color=colors()[Number(d.ppColor)];if(size&&!find(color,size)?.is_available)size='';goColor();update();}
  if(d.ppSize){size=sizes()[Number(d.ppSize)];update();main.querySelector(`[data-pp-size="${d.ppSize}"]`)?.focus();}
  if(d.kitSize){const [i,n]=d.kitSize.split(':').map(Number);picks[i]=p.kit.pieces[i].variants[n].id;message('');kitUpdate();}
  if(d.kitOne){const i=Number(d.kitOne);if(!picks[i])missing(i);else{message('');put(picks[i]);}}
  if('ppBuy' in d)buy();if('ppShare' in d)share();
  if('ppFav' in d){const on=toggle(p.id);fav();ctx.notify(on?'Salvo nos favoritos.':'Retirado dos favoritos.');}
  if('ppZoom' in d){const fotos=media.map((m,i)=>[m,i]).filter(([m])=>!m.video&&ctx.safeURL(m.url,true));window.MaquinistaZoom.open(fotos.map(([m])=>ctx.safeURL(m.url,true)),Math.max(0,fotos.findIndex(([,i])=>i===at)),p.title,n=>{if(!main.querySelector('#pp-show'))return;at=fotos[n][1];show();main.querySelector('[data-pp-zoom]')?.focus();});}
  if('ppTable' in d)ctx.open('Tabela de medidas',`<div class="pp-table"><table>${p.size_table.map((r,i)=>`<tr>${r.map(c=>i?`<td>${e(c)}</td>`:`<th scope="col">${e(c)}</th>`).join('')}</tr>`).join('')}</table></div>`);
  if('ppMore' in d){const open=main.querySelector('#pp-desc').classList.toggle('cut')===false;b.textContent=open?'Ver menos':'Ver mais detalhes do produto';b.setAttribute('aria-expanded',String(open));}
 },true);
 document.addEventListener('submit',ev=>{if(ev.target.id==='pp-ship')ship(ev);});
 document.addEventListener('input',ev=>{if(ev.target.id==='pp-cep'){const z=ev.target.value.replace(/\D/g,'').slice(0,8);ev.target.value=z.length>5?z.slice(0,5)+'-'+z.slice(5):z;}});
 document.addEventListener('touchstart',ev=>{swipe=ev.target.closest('#pp-stage:not(.video)')?[ev.touches[0].clientX,ev.touches[0].clientY]:null;},{passive:true});
 document.addEventListener('touchend',ev=>{if(!swipe||media.length<2)return;const x=ev.changedTouches[0].clientX-swipe[0],y=ev.changedTouches[0].clientY-swipe[1];swipe=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.5)step(x<0?1:-1);},{passive:true});
 window.MaquinistaProduct={mount,hearts,setup:c=>{ctx=c;}};
})();
