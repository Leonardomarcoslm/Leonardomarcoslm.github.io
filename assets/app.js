(() => {
 'use strict';
 let cfg, products=[], categoryNames=[], collections=[], catalogError="", shopCSRF="", currentProduct, busy=false;
 const main = document.querySelector('#main'), drawer = document.querySelector('#drawer'), body = document.querySelector('#drawer-body');
 const money = (value,currency='BRL',digits=2) => value==null?'Preço indisponível':(value/10**digits).toLocaleString('pt-BR',{style:'currency',currency:currency.toUpperCase()});
 const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const asset = p => esc(safeURL(p.image,true));
 let cart = [], toastTimer, previousFocus, activeFilters = new URLSearchParams();
 const price = p => '<div class="prices">'+(p.price!==null&&p.compare>p.price?'<del>'+money(p.compare,p.currency,p.digits)+'</del>':'')+'<strong>'+money(p.price,p.currency,p.digits)+'</strong></div>';
 // Código do produto: a parte que todos os tamanhos têm em comum (CAM-001-P e CAM-001-M viram CAM-001).
const skuBase = p => {const all=(p.variants||[]).map(v=>v.sku).filter(Boolean).map(s=>s.split('-'));if(!all.length)return '';let n=0;while(n<all[0].length&&all.every(a=>a[n]===all[0][n]))n++;return n?all[0].slice(0,n).join('-'):all[0].join('-');};
const card = p => `<article class="product-card"><button class="favorite-button" data-customer-action="favorite" data-id="${esc(p.id)}" aria-label="Salvar ${esc(p.name)} nos favoritos">♡</button><a class="product-image" href="#/produto/${p.id}" aria-label="Ver ${esc(p.name)}"><img src="${asset(p)}" alt="${esc(p.name)}" width="400" height="500" loading="lazy">${!p.stock ? '<span class="badge">ESGOTADO</span>' : p.compare > p.price ? `<span class="badge sale">−${Math.round((p.compare-p.price)/p.compare*100)}%</span>` : p.new ? '<span class="badge">NOVO DROP</span>' : ''}${p.free_shipping&&p.stock?'<span class="badge badge-frete">FRETE GRÁTIS</span>':''}<span class="card-arrow" aria-hidden="true" style="border-radius:4px;background:var(--red,#E10600);color:#fff"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:block;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></span></a><div class="product-meta"><span>${esc(p.category.toUpperCase())}</span><span class="swatch" style="--swatch:${p.hex}" title="${esc(p.color)}"></span></div><h3><a href="#/produto/${p.id}">${esc(p.name)}</a></h3>${price(p)}${skuBase(p)?`<p class="product-sku">Cód. ${esc(skuBase(p))}</p>`:''}<p class="caption">${p.stock ? (p.lead_days?'Sob encomenda':'Escolha sua variação') : 'Esgotado'}</p></article>`;
 const shelf = (key, list, eyebrow, href='#/catalogo') => `<section class="section"><div class="section-head"><div><span class="eyebrow">${eyebrow}</span><h2>${esc(cfg.titles[key])}</h2></div><a class="text-link" href="${href}">Ver todos <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></a></div><div class="product-grid">${list.map(card).join('')}</div></section>`;
 const categoryCards = () => categoryNames.map(name => { const p=products.find(p=>p.categories.includes(name)); if(!p)return ""; return `<a class="category-card" href="#/catalogo?categoria=${encodeURIComponent(name)}"><img src="${asset(p)}" alt="" width="200" height="180" loading="lazy"><span>${esc(name)}<b aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></b></span></a>`; }).join('');
 const sections = {
  benefits: () => `<section class="benefits" aria-label="Benefícios"><div class="benefit"><span aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></span><div><strong>DO SEU JEITO</strong><small>Estilo para todos os dias</small></div></div><div class="benefit"><span aria-hidden="true">◇</span><div><strong>COMPRA SEGURA</strong><small>Atendimento do início ao fim</small></div></div><div class="benefit"><span aria-hidden="true">▱</span><div><strong>PAGAMENTO FACILITADO</strong><small>Conforme condições da loja</small></div></div><div class="benefit"><span aria-hidden="true">↔</span><div><strong>PERTO DE VOCÊ</strong><small>Atendimento da sua marca</small></div></div></section>`,
  brands: () => brandCarousel(),
 };
 // Carrossel de marcas: utiliza os registros existentes no CMS.
 function brandCarousel(){
  const items=(Array.isArray(cfg.brands)?cfg.brands:[]).filter(b=>b&&b.active!==false&&String(b.name||'').trim()&&safeURL(b.image,true));
  if(!items.length)return '';
  const logos=items.map(b=>{const href=safeURL(b.href),img=`<img src="${esc(safeURL(b.image,true))}" alt="${esc(b.name)}" loading="lazy" decoding="async">`;return href?`<a class="brand-carousel-item" href="${esc(href)}">${img}</a>`:`<div class="brand-carousel-item">${img}</div>`;}).join('');
  return `<section class="brand-carousel" aria-label="Explore por marcas"><div class="brand-carousel-inner"><div class="brand-carousel-heading"><span class="eyebrow">AS MARCAS DO SEU ESTILO</span><h2>Explore por marcas.</h2></div><div class="brand-carousel-row"><button type="button" class="brand-carousel-arrow" data-brand-step="-1" aria-label="Marcas anteriores">‹</button><div class="brand-carousel-viewport" tabindex="0" aria-label="Logotipos das marcas">${logos}</div><button type="button" class="brand-carousel-arrow" data-brand-step="1" aria-label="Próximas marcas">›</button></div><div class="brand-carousel-controls"><button type="button" data-brand-pause aria-pressed="false">Pausar animação</button></div></div></section>`;
 }
 function moveBrands(root,dir){
  const v=root.querySelector('.brand-carousel-viewport'),first=v?.firstElementChild;
  if(!first||v.scrollWidth<=v.clientWidth+2)return;
  const gap=parseFloat(getComputedStyle(v).columnGap)||0,step=first.getBoundingClientRect().width+gap,max=v.scrollWidth-v.clientWidth;
  const target=dir>0?(v.scrollLeft>=max-3?0:Math.min(max,v.scrollLeft+step)):(v.scrollLeft<=3?max:Math.max(0,v.scrollLeft-step));
  v.scrollTo({left:target,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-brand-step],[data-brand-pause]');if(!b)return;
  const root=b.closest('.brand-carousel');if(!root)return;
  if(b.hasAttribute('data-brand-pause')){const paused=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(paused));b.textContent=paused?'Retomar animação':'Pausar animação';return;}
  moveBrands(root,Number(b.dataset.brandStep));
 });
 // Um único temporizador, inclusive quando a navegação recria a homepage.
 setInterval(()=>{
  if(document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelectorAll('.brand-carousel').forEach(root=>{
   if(root.matches(':hover')||root.contains(document.activeElement)||root.querySelector('[data-brand-pause]')?.getAttribute('aria-pressed')==='true')return;
   const r=root.getBoundingClientRect();if(r.bottom<=0||r.top>=window.innerHeight)return;
   moveBrands(root,1);
  });
 },3000);
 function filterFields(){return `<h3>Filtrar produtos</h3><label class="filter-field"><span>Categoria</span><select name="categoria"><option value="">Todas</option>${categoryNames.map(n=>`<option ${activeFilters.get('categoria')===n?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label class="filter-field"><span>Tamanho</span><select name="tamanho"><option value="">Todos</option>${[...new Set(products.flatMap(p=>p.sizes))].map(n=>`<option ${activeFilters.get('tamanho')===n?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label class="filter-field"><span>Cor</span><select name="cor"><option value="">Todas</option>${[...new Set(products.flatMap(p=>p.color.split(' / ').filter(Boolean)))].map(n=>`<option ${activeFilters.get('cor')===n?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label class="filter-field"><span>Preço máximo</span><select name="preco"><option value="">Sem limite</option>${[100,200,300,400].map(n=>`<option value="${n}" ${activeFilters.get('preco')===String(n)?'selected':''}>${money(n*100)}</option>`).join('')}</select></label><label class="filter-field"><input type="checkbox" name="estoque" ${activeFilters.has('estoque')?'checked':''}> Somente disponíveis</label><label class="filter-field"><input type="checkbox" name="ofertas" ${activeFilters.has('ofertas')?'checked':''}> Somente ofertas</label><a class="text-link" href="#/catalogo">Limpar filtros</a>`;}
 function filtered(){let list=products.filter(p=>(!activeFilters.get('categoria')||p.categories.includes(activeFilters.get('categoria')))&&(!activeFilters.get('tamanho')||p.sizes.includes(activeFilters.get('tamanho')))&&(!activeFilters.get('cor')||p.color.split(' / ').includes(activeFilters.get('cor')))&&(!activeFilters.get('preco')||p.price<=Number(activeFilters.get('preco'))*10**p.digits)&&(!activeFilters.has('estoque')||p.stock>0)&&(!activeFilters.has('ofertas')||p.compare>p.price)&&(!activeFilters.get('q')||normalize([p.name,p.brand,...p.categories,...(p.tags||[]),...(p.variants||[]).map(v=>v.sku)].filter(Boolean).join(' ')).includes(normalize(activeFilters.get('q')))));let order=activeFilters.get('ordem');if(order==='menor')list.sort((a,b)=>a.price-b.price);if(order==='maior')list.sort((a,b)=>b.price-a.price);if(order==='nome')list.sort((a,b)=>a.name.localeCompare(b.name));return list;}
 function normalize(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
 function catalog(){const list=filtered(), title=activeFilters.get('q')?`Busca: ${activeFilters.get('q')}`:activeFilters.get('categoria')||(activeFilters.has('ofertas')?'Ofertas':'Todos os produtos');main.innerHTML=`<section class="section"><nav class="breadcrumb" aria-label="Caminho"><a href="#/">Início</a><span>/</span><span>Catálogo</span></nav><div class="catalog-title"><div><span class="eyebrow">ESSENCIAIS COM PERSONALIDADE</span><h1>${esc(title)}</h1><p>${list.length} produtos</p></div><label>Ordenar por <select name="ordem" aria-label="Ordenar produtos"><option value="">Destaques</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option><option value="nome">Nome A–Z</option></select></label></div><button class="button outline filter-mobile" data-action="filters">Filtrar produtos +</button><div class="catalog-layout"><aside class="filters">${filterFields()}</aside><div class="product-grid">${list.length?list.map(card).join(''):emptyCatalog()}</div></div></section>`;main.querySelector('[name=ordem]').value=activeFilters.get('ordem')||'';}
 function safeURL(value,image=false){if(typeof value!=='string'||/[\u0000-\u0020\\]/.test(value))return '';if(image&&/^(\/?assets\/|\/media\/)[A-Za-z0-9_/.%-]+$/.test(value))return value.startsWith('/')?value:'/'+value;if(!image&&/^(#\/|\/(?!\/))/.test(value))return value;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?value:'';}catch{return '';}}
 const plain=value=>new DOMParser().parseFromString(String(value||''),'text/html').body.textContent||'';
 async function api(url,method='GET',data){const r=await fetch(url,{method,credentials:'same-origin',headers:method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Token':shopCSRF},...(data?{body:JSON.stringify(data)}:{})});const b=await r.json();if(!r.ok)throw Object.assign(Error(b.error||'Não foi possível concluir.'),{code:b.code});return b;}
 // Categoria criada e ainda sem peças: avisa que está chegando, em vez de falar em filtros.
 function emptyCatalog(){const c=activeFilters?.get('categoria');if(!catalogError&&c&&categoryNames.includes(c)&&!products.some(p=>p.categories.includes(c)))return `<div class="empty" role="status"><h2>Em breve.</h2><p>As peças de ${esc(c)} estão chegando na loja.</p><a class="button" href="#/catalogo">Ver todos os produtos</a></div>`;return `<div class="empty" role="status"><h2>${catalogError?'Catálogo indisponível.':'Nenhum resultado.'}</h2><p>${esc(catalogError||'Experimente outra combinação de filtros.')}</p><button class="button" data-action="retry">Atualizar catálogo</button></div>`;}
 function normalizeProduct(p){const memberships=(p.product_collections||[]).map(x=>collections.find(c=>c.id===x.collection_id)?.title).filter(Boolean),pr=p.variants?.flatMap(v=>v.prices||[]).find(x=>x.currency_code===p.price?.currency_code&&(x.sale_amount??x.amount)===p.price?.lowest_amount);return {...p,name:p.title||'Produto',image:p.thumbnail||p.images?.[0]?.url||'',category:memberships[0]||'Coleção',categories:memberships,price:p.price?.lowest_amount??null,compare:pr?.amount??0,currency:p.price?.currency_code||pr?.currency_code||'BRL',digits:pr?.currency?.decimal_digits??2,stock:p.is_available===true,sizes:(p.options||[]).filter(o=>/tamanho/i.test(o.title)).flatMap(o=>(o.values||[]).map(v=>v.value)),color:(p.options||[]).filter(o=>/cor/i.test(o.title)).flatMap(o=>(o.values||[]).map(v=>v.value)).join(' / '),hex:'#1c1c1c'};}
 async function loadCatalog(){try{const data=await api('/api/shop/catalog');collections=data.collections;categoryNames=collections.map(c=>c.title||'Coleção');products=data.products.map(normalizeProduct);catalogError='';}catch(e){catalogError=e.message;products=[];} }
 function picture(image,mobile,alt,klass='',priority=false){return `<picture>${mobile?`<source media="(max-width: 640px)" srcset="${esc(safeURL(mobile,true))}">`:''}<img class="${klass}" src="${esc(safeURL(image,true))}" alt="${esc(alt||'')}" ${priority?'fetchpriority="high"':'loading="lazy"'}></picture>`;}
 // Configurações visuais por banner: mesmos campos do CMS e do backend.
 const bannerPositionMap={
  'top-left':['start','start',135],'top-center':['start','center',180],'top-right':['start','end',225],
  'center-left':['center','start',90],'center':['center','center',0],'center-right':['center','end',270],
  'bottom-left':['end','start',45],'bottom-center':['end','center',0],'bottom-right':['end','end',315]
 };
 const bannerMobile=window.matchMedia('(max-width: 640px)');
 function bannerPosition(value){return Object.hasOwn(bannerPositionMap,value)?bannerPositionMap[value]:bannerPositionMap['center-left'];}
 function bannerNumber(value,min,max,fallback){return Number.isInteger(value)&&value>=min&&value<=max?value:fallback;}
 function applyBannerPositions(){
  document.querySelectorAll('.custom-banner[data-desktop-position]').forEach(el=>{
   const [y,x,angle]=bannerPosition(bannerMobile.matches?el.dataset.mobilePosition:el.dataset.desktopPosition);
   const copy=el.querySelector('.custom-banner-copy'),shade=el.querySelector('.custom-banner-shade');
   if(copy){copy.style.alignSelf=y;copy.style.justifySelf=x;copy.style.width=bannerMobile.matches?(x==='center'?'96%':'90%'):'min(58%,850px)';copy.style.minWidth='0';}
   if(shade){const opacity=bannerNumber(Number(el.dataset.gradient),0,100,76)/100;shade.style.background=x==='center'&&y==='center'?`radial-gradient(ellipse at center,rgba(0,0,0,${opacity}),transparent 85%)`:`linear-gradient(${angle}deg,rgba(0,0,0,${opacity}),rgba(0,0,0,${opacity*.42}) 65%,transparent)`;}
  });
 }
 bannerMobile.addEventListener('change',applyBannerPositions);
 function banner(b){
  const heroBanner=b.slot==='hero',o=b.overlay||{};
  const desktop=safeURL(b.desktopImage,true)||safeURL(b.mobileImage,true),mobile=safeURL(b.mobileImage,true),href=safeURL(b.href);
  const label=b.alt||b.title||'Banner da loja';
  const posDesktop=Object.hasOwn(bannerPositionMap,o.desktopPosition)?o.desktopPosition:'center-left';
  const posMobile=Object.hasOwn(bannerPositionMap,o.mobilePosition)?o.mobilePosition:'center-left';
  const align=['left','center','right'].includes(o.textAlign)?o.textAlign:'left';
  const flexAlign={left:'flex-start',center:'center',right:'flex-end'}[align];
  const scale=bannerNumber(o.textScale,60,130,100)/100,gradient=bannerNumber(o.gradientOpacity,0,100,76);
  const showLogo=b.showLogo===true&&Boolean(safeURL(cfg.brand.logo,true));
  const showEyebrow=o.showEyebrow!==false&&Boolean(String(b.eyebrow||'').trim());
  const showTitle=o.showTitle!==false&&Boolean(String(b.title||'').trim());
  const showText=o.showText!==false&&Boolean(String(b.text||'').trim());
  const showButton=o.showButton!==false&&Boolean(String(b.cta||'').trim()&&href);
  const hasCopy=showLogo||showEyebrow||showTitle||showText||showButton;
  const photo=picture(desktop,mobile,label,'campaign-photo',heroBanner).replace('<picture>','<picture style="display:block;position:relative;inset:auto;width:100%;height:auto;min-height:0;max-height:none;">').replace('<img ','<img style="display:block;position:static;width:100%;height:auto;min-height:0;max-height:none;aspect-ratio:auto;object-fit:contain;filter:none;transform:none;" ');
  const cls=heroBanner?'brand-hero':'product-campaign';
  if(!hasCopy)return `<section class="${cls} image-only-banner" aria-label="${esc(label)}" style="display:block;position:relative;height:auto;min-height:0;max-height:none;padding:0;overflow:hidden;grid-template-columns:none;">${href?`<a href="${esc(href)}" aria-label="${esc(label)}" style="display:block;width:100%;">${photo}</a>`:photo}</section>`;
  const heading=heroBanner?'h1':'h2';
  const [y,x,angle]=bannerPosition(bannerMobile.matches?posMobile:posDesktop);
  const opacity=gradient/100;
  const bg=x==='center'&&y==='center'?`radial-gradient(ellipse at center,rgba(0,0,0,${opacity}),transparent 85%)`:`linear-gradient(${angle}deg,rgba(0,0,0,${opacity}),rgba(0,0,0,${opacity*.42}) 65%,transparent)`;
  // Imagem no fluxo do grid conserva a proporção; conteúdo no mesmo plano.
  const overlayPhoto=photo.replace('display:block;position:relative;inset:auto;width:100%;height:auto;min-height:0;max-height:none;','display:block;grid-area:1 / 1;position:relative;inset:auto;width:100%;height:100%;min-height:0;max-height:none;align-self:stretch;z-index:0;').replace('height:auto;min-height:0;max-height:none;aspect-ratio:auto;object-fit:contain;','height:100%;min-height:0;max-height:none;aspect-ratio:auto;object-fit:cover;');
  const fs=(min,vw,max)=>`clamp(${min*scale}px,${vw*scale}vw,${max*scale}px)`;
  return `<section class="${cls} overlay-banner custom-banner" data-desktop-position="${posDesktop}" data-mobile-position="${posMobile}" data-gradient="${gradient}" aria-label="${esc(label)}" style="display:grid;position:relative;isolation:isolate;width:100%;height:auto;min-height:0;max-height:none;padding:0;overflow:hidden;grid-template-columns:minmax(0,1fr);grid-template-rows:auto;align-items:stretch;">${overlayPhoto}<div class="custom-banner-shade" aria-hidden="true" style="position:absolute;inset:0;z-index:1;pointer-events:none;background:${bg};"></div><div class="${heroBanner?'brand-hero-copy':'product-campaign-copy'} custom-banner-copy" style="display:flex;grid-area:1 / 1;position:relative;inset:auto;z-index:2;flex-direction:column;align-items:${flexAlign};justify-content:center;align-self:${y};justify-self:${x};text-align:${align};gap:clamp(6px,1vw,16px);width:${bannerMobile.matches?(x==='center'?'96%':'90%'):'min(58%,850px)'};min-width:0;max-width:100%;box-sizing:border-box;height:auto;min-height:0;margin:0;padding:clamp(16px,3vw,56px);background:transparent;color:white;transform:none;overflow-wrap:anywhere;">${showLogo?`<img class="campaign-logo" src="${esc(safeURL(cfg.brand.logo,true))}" alt="${esc(cfg.brand.name)}" style="width:clamp(100px,16vw,260px);max-width:100%;height:auto;margin:0;">`:''}${showEyebrow?`<span class="eyebrow" style="color:white;font-size:${fs(10,1,14)};margin:0;">${esc(b.eyebrow)}</span>`:''}${showTitle?`<${heading} style="font-family:var(--heading,Arial,sans-serif);font-size:${fs(26,4.2,76)};line-height:1.02;margin:0;white-space:pre-line;color:white;max-width:100%;">${esc(b.title)}</${heading}>`:''}${showText?`<p style="font-size:${fs(13,1.4,22)};line-height:1.4;color:white;margin:0;max-width:100%;">${esc(b.text)}</p>`:''}${showButton?`<a class="button" href="${esc(href)}" style="margin:0;min-height:44px;width:auto;max-width:100%;font-size:${fs(12,1,16)};padding:10px 20px;">${esc(b.cta)} <span aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></span></a>`:''}</div></section>`;
 }
 function hero(){return window.MaquinistaSlides.render(cfg.banners.filter(b=>b.active&&b.slot==='hero').map(banner));}
 function campaignDivider(){return `<div class="campaign-divider"><span>${esc(cfg.brand.name)}</span><span aria-hidden="true">✦</span><span>SEU ESTILO EM MOVIMENTO</span><span aria-hidden="true">✦</span><span>STREET CULTURE</span></div>`;}
 function campaign(){return cfg.banners.filter(b=>b.active&&b.slot==='product').map(banner).join('');}
 function featuredCategories(){
  const list=Array.isArray(cfg.featuredCategories)?cfg.featuredCategories:[];
  const cards=list.filter(item=>item&&item.active===true).map(item=>{
   const desktop=safeURL(item.desktopImage,true)||safeURL(item.mobileImage,true);
   const mobile=safeURL(item.mobileImage,true);
   const href=safeURL(item.href);
   if(!desktop||!href||!String(item.title||'').trim())return '';
   return `<a class="featured-category-card" href="${esc(href)}">${picture(desktop,mobile,item.alt||'','featured-category-photo')}<div class="featured-category-overlay">${item.eyebrow?`<span class="featured-category-eyebrow">${esc(item.eyebrow)}</span>`:''}<h2 class="featured-category-title">${esc(item.title)}</h2><span class="featured-category-button">${esc(item.cta||'Comprar')}</span></div></a>`;
  }).filter(Boolean);
  return cards.length?`<section class="featured-categories" aria-label="Categorias em destaque">${cards.join('')}</section>`:'';
 }
 // Vitrines personalizadas: mesmos campos de productShelves no CMS.
 function configuredShelves(){
  return (Array.isArray(cfg.productShelves)?cfg.productShelves:[]).filter(s=>s&&typeof s.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(s.id));
 }
 function shelfProducts(item){
  const limit=Number.isInteger(item.limit)&&item.limit>=1&&item.limit<=16?item.limit:8;
  if(item.source==='manual'){
   const byId=new Map(products.map(p=>[p.id,p]));
   return [...new Set(Array.isArray(item.productIds)?item.productIds:[])].map(id=>byId.get(id)).filter(Boolean).slice(0,limit);
  }
  if(item.source!=='category'||!item.collectionId)return [];
  const list=products.filter(p=>(p.product_collections||[]).some(c=>c.collection_id===item.collectionId));
  const amount=p=>p.price==null?null:Number(p.price)/10**(p.digits??2);
  const date=p=>{const raw=p.created_at??p.createdAt;const n=typeof raw==='number'?(raw<1e12?raw*1000:raw):Date.parse(raw);return Number.isFinite(n)?n:null;};
  if(item.sort==='priceAsc'||item.sort==='priceDesc')list.sort((a,b)=>{
   const x=amount(a),y=amount(b),validX=x!==null&&Number.isFinite(x),validY=y!==null&&Number.isFinite(y);
   if(!validX||!validY)return Number(validY)-Number(validX);
   return item.sort==='priceAsc'?x-y:y-x;
  });
  if(item.sort==='recent')list.sort((a,b)=>{const x=date(a),y=date(b);if(x===null||y===null)return Number(y!==null)-Number(x!==null);return y-x;});
  return list.slice(0,limit);
 }
 function customShelf(item){
  if(item.active!==true||!String(item.title||'').trim())return '';
  const list=shelfProducts(item);if(!list.length)return '';
  const collection=item.source==='category'?collections.find(c=>c.id===item.collectionId):null;
  const href=safeURL(item.href)||(collection?.title?'#/catalogo?categoria='+encodeURIComponent(collection.title):'#/catalogo');
  const carousel=item.layout==='carousel',id='product-shelf-'+item.id;
  const arrow=dir=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${dir<0?'M15 6l-6 6 6 6':'M9 6l6 6-6 6'}"/></svg>`;
  const linkArrow='<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em"><path d="M7 17 17 7M9 7h8v8"/></svg>';
  const controls=carousel?`<div class="product-shelf-controls"><button type="button" class="product-shelf-arrow" data-shelf-step="-1" aria-controls="${id}-track" aria-label="Produtos anteriores">${arrow(-1)}</button><button type="button" class="product-shelf-arrow" data-shelf-step="1" aria-controls="${id}-track" aria-label="Próximos produtos">${arrow(1)}</button></div>`:'';
  return `<section class="section product-shelf${carousel?' product-shelf-carousel':''}" aria-labelledby="${id}-title"><div class="section-head product-shelf-head"><div>${item.eyebrow?`<span class="eyebrow">${esc(item.eyebrow)}</span>`:''}<h2 id="${id}-title">${esc(item.title)}</h2></div><div class="product-shelf-actions">${item.showViewAll===true?`<a class="text-link" href="${esc(href)}">Ver todos ${linkArrow}</a>`:''}${controls}</div></div><div id="${id}-track" class="product-grid product-shelf-track"${carousel?' tabindex="0" role="region" aria-label="Produtos da vitrine"':''}>${list.map(card).join('')}</div></section>`;
 }
 function updateShelfControls(root){
  const track=root.querySelector('.product-shelf-track');if(!track)return;
  const max=Math.max(0,track.scrollWidth-track.clientWidth),left=track.scrollLeft;
  const prev=root.querySelector('[data-shelf-step="-1"]'),next=root.querySelector('[data-shelf-step="1"]');
  if(root.hasAttribute('data-loop')){if(prev)prev.disabled=max<=2;if(next)next.disabled=max<=2;const p=root.querySelector('[data-shelf-pause]');if(p)p.hidden=max<=2;return;}
  if(prev)prev.disabled=left<=2;
  if(next)next.disabled=left>=max-2;
 }
 function initProductShelves(){
  main.querySelectorAll('.product-shelf-carousel').forEach(root=>{
   const track=root.querySelector('.product-shelf-track');
   track.addEventListener('scroll',()=>updateShelfControls(root),{passive:true});
   updateShelfControls(root);if(root.hasAttribute('data-loop'))autoShelf(root,track);
  });
 }
 // Um passo na vitrine sem fim: quando acaba a fila, o cartão da outra ponta muda de lugar antes de deslizar.
 const calm=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function loopStep(track,n){
  const first=track.firstElementChild,max=track.scrollWidth-track.clientWidth;if(!first||max<=2)return;
  const d=first.getBoundingClientRect().width+(parseFloat(getComputedStyle(track).columnGap)||0),at=Math.round(track.scrollLeft/d)*d,jump=left=>track.scrollTo({left,behavior:'instant'});
  let from=at;if(n>0&&at+d>max+2){track.append(first);from=at-d;jump(from);}else if(n<0&&at<d-2){track.prepend(track.lastElementChild);from=at+d;jump(from);}
  track.scrollTo({left:from+n*d,behavior:calm()?'auto':'smooth'});
 }
 // Gira sozinha a cada 3,5 s. Espera quando a pessoa está com o mouse, o dedo ou o teclado ali, ou longe da vitrine.
 let shelfTimer;
 function autoShelf(root,track){
  clearInterval(shelfTimer);const button=root.querySelector('[data-shelf-pause]');let stopped=calm(),seen=false,wait=0;
  const paint=()=>{button.setAttribute('aria-label',stopped?'Girar categorias automaticamente':'Pausar categorias');button.innerHTML=stopped?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="2.4"/></svg>';};paint();
  button.addEventListener('click',()=>{stopped=!stopped;wait=0;paint();});
  const hold=()=>{wait=Date.now()+6000;};for(const type of['touchstart','touchmove','wheel'])track.addEventListener(type,hold,{passive:true});root.addEventListener('click',ev=>{if(ev.target.closest('[data-shelf-step]'))hold();});
  new IntersectionObserver(list=>{seen=list.at(-1).isIntersecting;},{threshold:.4}).observe(track);
  shelfTimer=setInterval(()=>{if(!root.isConnected)return clearInterval(shelfTimer);if(stopped||!seen||document.hidden||Date.now()<wait||track.matches(':hover')||track.contains(document.activeElement)||document.querySelector('dialog[open]'))return;loopStep(track,1);},3500);
 }
 document.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-shelf-step]');if(!button||button.disabled)return;
  const root=button.closest('.product-shelf-carousel'),track=root?.querySelector('.product-shelf-track'),first=track?.firstElementChild;
  if(!first)return;if(root.hasAttribute('data-loop')){loopStep(track,Number(button.dataset.shelfStep));return;}
  const gap=parseFloat(getComputedStyle(track).columnGap)||0;
  const distance=first.getBoundingClientRect().width+gap;
  track.scrollBy({left:Number(button.dataset.shelfStep)*distance,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 });
 window.addEventListener('resize',()=>main.querySelectorAll('.product-shelf-carousel').forEach(updateShelfControls),{passive:true});
 // Homepage modular: mantém os blocos fixos e acrescenta vitrines individuais.
 function home(){
  const blocks={hero,campaignDivider,featuredCategories,campaign,...sections};
  const fixed=['hero','campaignDivider','featuredCategories','campaign','benefits','categories','new','editorial','featured','brands','sale','collections','social','newsletter'];
  const shelves=configuredShelves();
  for(const item of shelves)blocks['shelf:'+item.id]=()=>customShelf(item);
  const keys=[...fixed,...shelves.map(item=>'shelf:'+item.id)];
  const legacy=Array.isArray(cfg.sections)?cfg.sections:[];
  const legacyHidden=Array.isArray(cfg.hidden)?cfg.hidden:[];
  const fallback={order:[...new Set([...fixed.slice(0,4),...legacy.filter(k=>fixed.slice(4).includes(k)),...keys])],hidden:fixed.slice(4).filter(k=>!legacy.includes(k)||legacyHidden.includes(k))};
  const custom=cfg.homeLayout;
  const valid=custom&&Array.isArray(custom.order)&&new Set(custom.order).size===custom.order.length&&custom.order.every(k=>keys.includes(k))&&fixed.every(k=>custom.order.includes(k))&&Array.isArray(custom.hidden)&&custom.hidden.every(k=>keys.includes(k));
  const layout=valid?{order:[...new Set([...custom.order,...keys])],hidden:custom.hidden}:fallback;
  main.innerHTML=layout.order.filter(k=>!layout.hidden.includes(k)).map(k=>blocks[k]()).join('');
  applyLogo();
  initProductShelves();
 }
 const selection=(key)=>products.filter(p=>!cfg.shelves?.[key+'CollectionId']||(p.product_collections||[]).some(c=>c.collection_id===cfg.shelves[key+'CollectionId'])).slice(0,4);
 sections.new=()=>shelf('new',selection('new'),'RECÉM-CHEGADOS')+(catalogError?`<section class="section">${emptyCatalog()}</section>`:'');
 sections.featured=()=>shelf('featured',selection('featured'),'CURADORIA MAQUINISTA');
 sections.sale=()=>`<div class="dark-section">${shelf('sale',selection('sale').filter(p=>p.compare>p.price),'SELEÇÃO COM PREÇOS ESPECIAIS','#/catalogo?ofertas=1')}</div>`;
 sections.editorial=()=>`<section class="editorial">${picture(cfg.editorial.image,cfg.editorial.mobileImage,cfg.editorial.alt,'editorial-image')}<div class="editorial-copy"><span class="eyebrow">MANIFESTO MAQUINISTA / 001</span><h2>${esc(cfg.editorial.title)}</h2><p>${esc(cfg.editorial.text)}</p><a class="button" href="${esc(safeURL(cfg.editorial.href))}">${esc(cfg.editorial.cta)} <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></span></a></div></section>`;
 sections.collections=()=>`<section class="section"><div class="section-head"><div><span class="eyebrow">SEM RÓTULOS. COM IDENTIDADE.</span><h2>Encontre sua frequência.</h2></div></div><div class="collection-grid">${cfg.collections.map(c=>`<a class="collection" href="${esc(safeURL(c.href))}">${picture(c.image,c.mobileImage,c.alt)}<div><span class="eyebrow">${esc(c.eyebrow)}</span><h3>${esc(c.title)}</h3><span class="text-link">${esc(c.cta)} <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></span></div></a>`).join('')}</div></section>`;
 sections.social=()=>`<section class="section social"><div><span class="eyebrow">MAQUINISTA JOURNAL</span><h2>${esc(cfg.social.title)}</h2><p>${esc(cfg.social.text)}</p>${cfg.social.instagramUrl?`<a class="text-link" href="${esc(safeURL(cfg.social.instagramUrl))}" rel="noopener">Nosso Instagram <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></a>`:''}</div><div class="social-images">${cfg.social.images.map(i=>picture(i.image,'',i.alt)).join('')}</div></section>`;
 sections.newsletter=()=>`<section class="newsletter"><div><span class="eyebrow">ENTRE PARA A LISTA</span><h2>${esc(cfg.newsletter.title)}</h2><p>${esc(cfg.newsletter.text)}</p></div><form id="newsletter"><div class="email-row"><input type="email" aria-label="Inscrição ainda indisponível" placeholder="Seu melhor e-mail" disabled><button disabled aria-label="Inscrição indisponível"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></button></div><p class="fine">Inscrições ainda indisponíveis.</p></form></section>`;
 sections.categories=()=>{
  const arrow=dir=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir<0?'m15 5-7 7 7 7':'m9 5 7 7-7 7'}"/></svg>`;
  // O que já aparece nos quadros grandes da página inicial não se repete no carrossel.
  const key=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(),big=new Set();
  if(!(cfg.homeLayout?.hidden||[]).includes('featuredCategories'))for(const f of Array.isArray(cfg.featuredCategories)?cfg.featuredCategories:[])if(f?.active){big.add(key(f.title));const m=/[?&]categoria=([^&#]+)/.exec(f.href||'');if(m)try{big.add(key(decodeURIComponent(m[1])));}catch{/* link inválido: vale só o título */}}
  const cards=collections.filter(c=>!big.has(key(c.title))&&!cfg.categoryImages.find(i=>i.collectionId===c.id)?.hidden).map(c=>{const p=products.find(p=>(p.product_collections||[]).some(x=>x.collection_id===c.id));const img=cfg.categoryImages.find(i=>i.collectionId===c.id)?.image||p?.image;if(!img)return '';return `<a class="cat-card" href="#/catalogo?categoria=${encodeURIComponent(c.title)}">${img?picture(img,'',''):''}<span class="cat-name">${esc(c.title)}</span><span class="cat-go" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>`;}).join('');
  return cards?`<section class="section product-shelf product-shelf-carousel cat-shelf" data-loop aria-labelledby="cat-title"><div class="section-head product-shelf-head"><div><h2 id="cat-title">Categorias</h2></div><div class="product-shelf-actions"><a class="text-link" href="#/catalogo">Ver tudo</a><div class="product-shelf-controls"><button type="button" class="cat-pause" data-shelf-pause></button><button type="button" class="product-shelf-arrow" data-shelf-step="-1" aria-controls="cat-track" aria-label="Categorias anteriores">${arrow(-1)}</button><button type="button" class="product-shelf-arrow" data-shelf-step="1" aria-controls="cat-track" aria-label="Próximas categorias">${arrow(1)}</button></div></div></div><div id="cat-track" class="product-shelf-track" tabindex="0" role="region" aria-label="Categorias da loja">${cards}</div></section>`:'';};
 const titles={sobre:'Sobre nós',trocas:'Trocas e devoluções',privacidade:'Privacidade',termos:'Termos de uso'};
 const aboutIcons={gem:'<path d="M6 3h12l4 6-10 13L2 9zM2 9h20M9 3l-3 6 6 13 6-13-3-6"/>',sparkles:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM5 2v6M2 5h6M19 17v5m-2.5-2.5h5"/>',shirt:'<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 4-8 4-8 0z"/>',truck:'<path d="M2 5h13v13H2zM15 10h4l3 4v4h-7"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',users:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M17 3a4 4 0 0 1 0 8m2 3a6 6 0 0 1 3 6v1"/>','shield-check':'<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6"/>',heart:'<path d="M20.8 5.5a5 5 0 0 0-7 0L12 7.3l-1.8-1.8a5 5 0 0 0-7 7L12 21l8.8-8.5a5 5 0 0 0 0-7z"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>'};
 function aboutPage(){window.MaquinistaAbout.mount(main,{cfg,esc,safeURL,picture,icons:aboutIcons});}
 function contactPage(){window.MaquinistaContact.mount(main,{cfg,esc,safeURL,notify});}
 // Linha começada por "## " vira subtítulo.
 const infoText=t=>String(t).split(/\r?\n(?=## )/).map(b=>{const m=/^## ([^\r\n]+)\r?\n?([\s\S]*)$/.exec(b);return m?`<h2>${esc(m[1].trim())}</h2><p>${esc(m[2].trim())}</p>`:`<p>${esc(b.trim())}</p>`;}).join('');
 function info(key){if(key==='sobre'){aboutPage();return;}if(key==='contato'){contactPage();return;}main.innerHTML=`<section class="section info-page"><span class="eyebrow">${esc(cfg.brand.name)}</span><h1>${titles[key]||'Página não encontrada'}</h1>${infoText(cfg.institutional[key]||'Este endereço não existe.')}<a class="button" href="#/">Voltar ao início <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></a></section>`;}
 function variantPrice(v){const p=v.prices?.[0];return {price:p?.sale_amount??p?.amount??null,compare:p?.amount??0,currency:p?.currency_code||'BRL',digits:p?.currency?.decimal_digits??2};}
 function canBuy(p,v){return p.is_available&&p.purchasable!==false&&v.is_available&&(!v.manage_inventory||v.inventory_quantity>0)&&variantPrice(v).price!==null&&!v.donation?.allow_custom_amount&&p.type?.value!=='booking';}
 async function product(id){main.innerHTML='<section class="section" role="status">Carregando produto…</section>';try{const {product:p}=await api('/api/shop/products/'+encodeURIComponent(id));if(location.hash.split('?')[0]!=='#/produto/'+id)return;currentProduct=p;const imgs=(p.images||[]).filter(i=>safeURL(i.url,true));main.innerHTML=`<section class="section"><nav class="breadcrumb" aria-label="Caminho"><a href="#/">Início</a><span>/</span><a href="#/catalogo">Catálogo</a><span>/</span><span>${esc(p.title)}</span></nav><div class="product-detail"><div><button class="gallery-main" data-action="zoom" aria-label="Ampliar imagem"><img src="${esc(safeURL(p.thumbnail||imgs[0]?.url,true))}" alt="${esc(p.title)}" width="700" height="700"></button><div class="thumbnails">${imgs.map(i=>`<button data-image="${esc(safeURL(i.url,true))}" aria-label="Ver imagem"><img src="${esc(safeURL(i.url,true))}" alt="${esc(p.title)}"></button>`).join('')}</div></div><div class="product-info"><span class="eyebrow">MAQUINISTA ESSENTIALS</span><h1>${esc(p.title)}</h1><div id="variant-price"></div><form id="buy-form"><fieldset><legend>Escolha sua variação</legend><div class="size-options">${(p.variants||[]).map(v=>`<label><input type="radio" name="variant" value="${esc(v.id)}" required ${canBuy(p,v)?'':'disabled'}><span>${esc(v.options?.map(o=>o.value).filter(Boolean).join(' / ')||v.title||'Única')}${v.is_available?'':' — indisponível'}</span></label>`).join('')}</div></fieldset><p id="stock-message" class="fine">Selecione uma variação para consultar preço e estoque.</p>${(p.custom_fields||[]).map(f=>`<label class="filter-field">${esc(f.title)}<input name="custom:${esc(f.id)}" maxlength="2000" ${f.is_required?'required':''}></label>`).join('')}${p.free_shipping?'<p class="product-note"><strong>Frete grátis</strong> neste produto.</p>':''}${p.lead_days?`<p class="product-note"><strong>Sob encomenda:</strong> envio em até ${Number(p.lead_days)} dias úteis.</p>`:''}<div class="buy-row"><input name="quantity" type="number" min="1" max="10000" value="1" aria-label="Quantidade"><button class="button" disabled>Adicionar à sacola <span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></span></button></div></form>${p.type?.value==='booking'||p.variants?.some(v=>v.donation?.allow_custom_amount)?'<p>Este tipo de produto requer atendimento da loja para concluir a compra.</p>':''}<details open><summary>Sobre a peça</summary><p>${esc(plain(p.description))}</p></details>${/^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test(p.video||'')?`<details open><summary>Vídeo</summary><iframe class="product-video" src="${esc(p.video)}" title="Vídeo de ${esc(p.title)}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></details>`:''}${(p.additional_info||[]).map(i=>`<details><summary>${esc(i.title)}</summary><p>${esc(plain(i.description))}</p></details>`).join('')}<details><summary>Entrega e devoluções</summary><p>O frete aparece antes de você confirmar a compra.</p><a href="#/info/trocas">Consulte a política da loja</a></details></div></div></section>`;const available=main.querySelector('[name=variant]:not(:disabled)');if(available){available.checked=true;chooseVariant(available.value);}}catch(e){main.innerHTML=`<section class="section"><h1>Produto indisponível</h1><p>${esc(e.message)}</p><a href="#/catalogo">Voltar ao catálogo</a></section>`;}}
 function chooseVariant(id){const v=currentProduct.variants.find(v=>v.id===id);if(!v)return;main.querySelector('#variant-price').innerHTML=price(variantPrice(v));main.querySelector('#stock-message').textContent=v.manage_inventory?`${v.inventory_quantity??0} unidade(s) em estoque`:'Disponível';const q=main.querySelector('[name=quantity]');q.max=v.manage_inventory?Math.min(10000,v.inventory_quantity):10000;q.value=1;main.querySelector('#buy-form button').disabled=!canBuy(currentProduct,v);if(safeURL(v.image_url,true))main.querySelector('.gallery-main img').src=v.image_url;}
 // URLs amigáveis: os slugs são aliases públicos de destinos internos do CMS.
 const friendlyPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){0,3}$/;
 const friendlyReserved=new Set(['api','admin','lofty','assets','media','produto','catalogo','conta','checkout','info','robots','sitemap','favicon','index','health','healthz','static','uploads']);
 const friendlyTarget=href=>typeof href==='string'&&/^#\/(?:catalogo(?:\?[^#]*)?|info\/(?:sobre|contato|trocas|privacidade|termos))$/.test(href)&&!!safeURL(href);
 function validSlug(slug){return typeof slug==='string'&&slug.length<=239&&friendlyPattern.test(slug)&&!friendlyReserved.has(slug.split('/')[0]);}
 function friendlyEntries(){
  const entries=[];
  for(const m of Array.isArray(cfg?.navigation)?cfg.navigation:[]){
   if(!m||m.active!==true)continue;
   for(const item of [m,...(m.type==='mega'&&Array.isArray(m.children)?m.children:[])]){
    if(!item||item.active!==true||!validSlug(item.slug)||!friendlyTarget(item.href))continue;
    entries.push({item,path:'/'+item.slug,href:item.href,aliases:(Array.isArray(item.aliases)?item.aliases:[]).filter(validSlug).map(x=>'/'+x)});
   }
  }
  return entries;
 }
 function previewQuery(){const p=new URLSearchParams(location.search);return p.has('preview')?'?preview=1':'';}
 function friendlyMatch(path){const entries=friendlyEntries();return entries.find(x=>x.path===path)||entries.find(x=>x.aliases.includes(path));}
 function targetKey(hash){const [path,...query]=String(hash||'').split('?');const params=new URLSearchParams(query.join('?'));params.sort();return path+'?'+params.toString();}
 function matchTarget(hash){const key=targetKey(hash);return friendlyEntries().find(x=>targetKey(x.href)===key);}
 function friendlyHref(item){const match=friendlyEntries().find(x=>x.item===item);return match?match.path+previewQuery():safeURL(item.href);}
 function legacyURL(hash){return '/'+previewQuery()+hash;}
 function resolveLocation(){
  // Links de conta, checkout e produto mantêm as rotas hash existentes.
  if(location.hash){
   const hash=location.hash,match=hash.startsWith('#/')?matchTarget(hash):null;
   if(match){history.replaceState(history.state,'',match.path+previewQuery());return match.href.slice(1);}
   if(hash.startsWith('#/')&&location.pathname!=='/')history.replaceState(history.state,'',legacyURL(hash));
   return hash.slice(1)||'/';
  }
  if(location.pathname==='/')return '/';
  const path=location.pathname.replace(/\/+$/,'')||'/',match=friendlyMatch(path);
  if(!match)return '/info/404';
  if(location.pathname!==match.path)history.replaceState(history.state,'',match.path+location.search);
  const [target,...baseQuery]=match.href.slice(1).split('?'),params=new URLSearchParams(baseQuery.join('?'));
  // Permite filtros adicionais compartilháveis, sem substituir a categoria do slug.
  if(target==='/catalogo')for(const [k,v] of new URLSearchParams(location.search))if(['tamanho','cor','preco','estoque','ofertas','q','ordem'].includes(k)&&!params.has(k))params.set(k,v);
  return target+(params.size?'?'+params.toString():'');
 }
 let lastRouteURL='';
 function onLocationChange(){if(cfg&&lastRouteURL!==location.href)route().catch(e=>notify(e.message));}
 function navigateURL(url){
  if(url!==location.pathname+location.search+location.hash)history.pushState(null,'',url);
  route().catch(e=>notify(e.message));
 }
 // Links reais continuam copiáveis e funcionam em nova aba; cliques normais usam History API.
 document.addEventListener('click',ev=>{
  if(!cfg||ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
  const a=ev.target.closest('a[href]');if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
  const raw=a.getAttribute('href');if(!raw||a.classList.contains('skip'))return;
  if(raw.startsWith('#/')||raw.startsWith('/#/')||/^\/\?preview=1#\//.test(raw)){
   const hash=raw.slice(raw.indexOf('#'));
   const match=matchTarget(hash);
   if(match||location.pathname!=='/') {ev.preventDefault();navigateURL(match?match.path+previewQuery():legacyURL(hash));}
   return;
  }
  let u;try{u=new URL(raw,location.origin);}catch{return;}
  if(u.origin!==location.origin||u.hash||!friendlyMatch(u.pathname.replace(/\/+$/,'')||'/'))return;
  if(previewQuery()&&!u.searchParams.has('preview'))u.searchParams.set('preview','1');
  ev.preventDefault();navigateURL(u.pathname+u.search);
 });
 // Converte links antigos equivalentes em endereços reais, inclusive nas vitrines.
 function refreshFriendlyLinks(root=document){
  root.querySelectorAll('a[href^="#/"]').forEach(a=>{
   const raw=a.getAttribute('href'),match=matchTarget(raw);
   if(match)a.setAttribute('href',match.path+previewQuery());
   else if(location.pathname!=='/')a.setAttribute('href',legacyURL(raw));
  });
 }
 const productContext=()=>({api,esc,skuBase,money,notify,safeURL,open,mutate,renderCart,card,refresh:refreshFriendlyLinks,shelves:initProductShelves,collections:()=>collections,products:()=>products,enabled:()=>cfg?.localCheckout===true});
 // Link pelo código, usado na planilha de estoque.
async function bySku(raw){main.innerHTML='<section class="section" role="status">Procurando o produto…</section>';let sku='';try{sku=decodeURIComponent(raw);const r=await api('/api/shop/sku/'+encodeURIComponent(sku));location.replace('#/produto/'+r.product+(r.sku?'?sku='+encodeURIComponent(r.sku):''));return true;}catch{main.innerHTML=`<section class="section"><h1>Produto não encontrado</h1><p>Não achamos o código ${esc(sku)} na loja. Ele pode ter saído do catálogo ou ainda não foi cadastrado no site.</p><a class="button" href="#/catalogo">Ver produtos</a></section>`;return false;}}
async function route(){receiptRequest++;closeMega();close();const [path,...query]=resolveLocation().split('?');lastRouteURL=location.href;activeFilters=new URLSearchParams(query.join('?'));if(path==='/')home();else if(path.startsWith('/conta'))await window.CustomerArea.mount(main,path,activeFilters);else if(path==='/catalogo')catalog();else if(path.startsWith('/sku/')){if(await bySku(path.slice(5)))return;}else if(cfg.localCheckout&&(path.startsWith('/produto/')||path==='/favoritos'))await window.MaquinistaProduct.mount(main,path,productContext());else if(path.startsWith('/produto/'))await product(path.split('/')[2]);else if(path.startsWith('/info/'))info(path.split('/')[2]);else if(path==='/checkout/retorno')checkoutReturn();else if(cfg.localCheckout&&(path==='/checkout'||path.startsWith('/pedido/')))await window.MaquinistaCheckout.mount(main,path,{api,esc,money,notify,safeURL,refresh:refreshFriendlyLinks,go:h=>navigateURL(legacyURL(h)),setCount:n=>{document.querySelector('#cart-count').textContent=n;}});else info('404');refreshFriendlyLinks(main);window.MaquinistaProduct.setup(productContext());if(cfg.localCheckout)window.MaquinistaProduct.hearts();document.title=(main.querySelector('h1')?.textContent.replace(/\n/g,' ')||cfg.brand.name)+' | '+cfg.brand.name;window.scrollTo(0,0);}
 // Checkout: modo publicado no CMS. O servidor deve validar a sessão e a política.
 const checkoutMode=()=>['direct','optional','required'].includes(cfg?.checkoutSettings?.mode)?cfg.checkoutSettings.mode:'direct';
 const checkoutIcon=(kind)=>`<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${kind==='user'?'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'}</svg>`;
 async function checkoutSession(){
  // Contrato a implementar no servidor: true somente para sessão autenticada validada.
  const state=await api('/api/shop/checkout/session');
  if(typeof state.authenticated!=='boolean')throw Error('Não foi possível verificar sua conta. Tente novamente.');
  return state.authenticated;
 }
 function checkoutIdentification(mode){
  open('Finalize sua compra',`<section class="checkout-identification" style="background:#080808;color:#fff;padding:24px;display:grid;gap:16px;"><span class="checkout-status-icon" style="color:var(--red,#E10600)">${checkoutIcon('user')}</span><span class="eyebrow" style="color:#fff;margin:0">COMPRA SEGURA</span><h2 style="font-size:clamp(24px,5vw,36px);color:#fff;margin:0">Finalize sua compra.</h2><p style="color:#ccc">${mode==='required'?'Entre ou crie sua conta para continuar.':'Entre na sua conta e aproveite uma experiência de compra completa.'}</p><button class="button full" type="button" data-action="checkout-login">Entrar na minha conta</button><button class="button outline full" type="button" data-action="checkout-signup">Criar minha conta</button><div style="border-top:1px solid #333;padding-top:16px"><strong>Benefícios de ter uma conta</strong><ul style="color:#ccc;padding-left:20px;margin:8px 0"><li>Acompanhe seus pedidos</li><li>Salve seus endereços</li><li>Acesse seus favoritos</li></ul></div>${mode==='optional'?'<button class="text-button" type="button" data-action="checkout-guest">Continuar sem cadastro</button>':''}<button class="text-button" type="button" data-action="cart">Voltar à sacola</button></section>`);
 }
 async function redirectCheckout(){
  const result=await api('/api/shop/checkout','POST',{}),url=safeURL(result.url);
  if(!url.startsWith('https:'))throw Error('Checkout inválido.');
  location.assign(url);
 }
 async function beginCheckout(){
  // Não iniciar transações a partir de uma pré-visualização administrativa.
  if(previewQuery())throw Error('Abra a loja publicada para finalizar uma compra.');
  if(cfg.localCheckout){close();navigateURL(legacyURL('#/checkout'));return;}
  const mode=checkoutMode();
  if(mode==='direct'){await redirectCheckout();return;}
  if(await checkoutSession()){await redirectCheckout();return;}
  checkoutIdentification(mode);
 }
 async function continueGuestCheckout(){
  if(previewQuery())throw Error('Abra a loja publicada para finalizar uma compra.');
  if(checkoutMode()!=='optional')throw Error('A identificação é necessária para continuar.');
  await redirectCheckout();
 }
 function checkoutAccount(signup){
  // A área do cliente deverá interpretar estes parâmetros na próxima etapa.
  navigateURL(legacyURL('#/conta?checkout=1&modo='+(signup?'cadastro':'entrar')));
 }
 // Evento de retomada explícita; a área do cliente será integrada separadamente.
 document.addEventListener('maquinista:resume-checkout',()=>mutate(beginCheckout));
 // O retorno e os parâmetros da URL nunca comprovam pagamento. Apenas a API
 // do próprio servidor pode devolver os dados de um pedido vinculado à sessão.
 let receiptRequest=0;
 const receiptStatus=(value,kind)=>{
  const payment={captured:'Registrado como pago',not_paid:'Não pago',awaiting:'Aguardando pagamento',pending:'Aguardando pagamento',requires_action:'Aguardando atualização',refunded:'Reembolsado',partially_refunded:'Reembolsado parcialmente',not_required:'Pagamento não necessário',failed:'Falha no pagamento',canceled:'Pagamento cancelado'};
  const delivery={not_fulfilled:'Aguardando preparação',partially_fulfilled:'Preparado parcialmente',fulfilled:'Preparado',shipped:'Enviado',partially_shipped:'Enviado parcialmente',returned:'Devolvido',partially_returned:'Devolvido parcialmente',canceled:'Cancelado'};
  const order={pending:'Em andamento',completed:'Concluído',archived:'Arquivado',canceled:'Cancelado'};
  const labels=kind==='payment'?payment:kind==='delivery'?delivery:order;
  return typeof value==='string'&&Object.hasOwn(labels,value)?labels[value]:'Consulte o atendimento';
 };
 function receiptAmount(value,currency){
  if(!Number.isSafeInteger(value)||value<0||typeof currency!=='string'||!/^[A-Z]{3}$/i.test(currency))return 'Valor indisponível';
  try{const fmt=new Intl.NumberFormat('pt-BR',{style:'currency',currency:currency.toUpperCase()});return fmt.format(value/10**fmt.resolvedOptions().maximumFractionDigits);}catch{return 'Valor indisponível';}
 }
 function receiptMarkup(state,reference,result){
  const o=state==='found'?result?.order:null;
  const found=!!o&&typeof o==='object'&&typeof o.id==='string'&&/^order_[a-zA-Z0-9_-]{1,150}$/.test(o.id);
  const paid=found&&o.payment_status==='captured'&&o.status!=='canceled';
  const title=found?(o.status==='canceled'?'Pedido cancelado':paid?'Obrigado pela compra!':'Seu pedido foi localizado.'):state==='loading'?'Consultando seu pedido…':'Retorno do checkout';
  const description=found?'Confira abaixo as informações registradas do pedido.':state==='loading'?'Estamos consultando a confirmação da sua compra.':'Consulte a confirmação enviada ao e-mail informado na compra. O retorno à loja não comprova a conclusão do pedido nem do pagamento.';
  const row=(label,value)=>`<div class="checkout-receipt-row" style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid #333"><span style="color:#ccc">${esc(label)}</span><strong>${esc(value)}</strong></div>`;
  const details=found?`<div class="checkout-receipt-details" style="width:100%;text-align:left;border:1px solid #444;padding:16px">${row('Pedido',o.display_id==null?'Número indisponível':'#'+String(o.display_id).replace(/^#/,''))}${row('Status do pedido',receiptStatus(o.status,'order'))}${row('Pagamento',receiptStatus(o.payment_status,'payment'))}${row('Entrega',receiptStatus(o.fulfillment_status,'delivery'))}${row('Total',receiptAmount(o.total,o.currency_code))}${Array.isArray(o.items)&&o.items.length?`<h2 style="font-size:20px;margin:18px 0 8px;color:white">Itens do pedido</h2>${o.items.slice(0,100).map(i=>row(String(i?.title||'Produto')+' × '+(Number.isSafeInteger(i?.quantity)?i.quantity:'—'),receiptAmount(i?.total,o.currency_code))).join('')}`:''}<p class="fine" style="color:#bbb;margin-top:12px">Status informado pela plataforma. Pedidos de teste podem apresentar status de pagamento registrado sem movimentação financeira.</p></div>`:`<div role="status" style="border:1px solid #444;padding:16px;width:100%;text-align:left"><strong>${state==='loading'?'Verificação em andamento':'Confirmação ainda indisponível'}</strong><p style="color:#ccc;margin-top:6px">${state==='loading'?'A consulta está em andamento.':state==='error'?'Não foi possível consultar agora. Tente novamente ou fale com o atendimento.':'Não foi possível vincular um pedido a esta sessão. Isso não significa que a compra foi recusada.'}</p></div>`;
  const accountHref=found&&result.authenticated===true?'#/conta/pedidos/'+encodeURIComponent(o.id):'#/conta/pedidos';
  const retry=reference&&state!=='loading'?'<button class="button outline full" type="button" data-action="receipt-refresh" style="justify-content:center">Atualizar status</button>':'';
  return `<section class="section checkout-return" aria-labelledby="checkout-return-title" style="max-width:820px;margin:auto;padding:clamp(32px,6vw,84px) 16px"><div class="checkout-return-panel" style="background:#080808;color:#fff;border-top:3px solid var(--red,#E10600);padding:clamp(24px,5vw,56px);text-align:center;display:grid;gap:20px;justify-items:center;overflow-wrap:anywhere"><span class="checkout-status-icon" style="color:var(--red,#E10600);width:68px;height:68px;display:grid;place-items:center;border:2px solid currentColor;border-radius:50%">${found&&o.status!=='canceled'?'<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>':checkoutIcon('pending')}</span><span class="eyebrow" style="color:#ccc;margin:0">COMPRA SEGURA</span><h1 id="checkout-return-title" style="font-size:clamp(28px,5vw,46px);color:#fff">${title}</h1><p style="color:#ccc">${description}</p>${details}<div style="width:min(100%,440px);display:grid;gap:10px"><a class="button full" href="${esc(accountHref)}" style="justify-content:center">${found&&result.authenticated===true?'Acompanhar meu pedido':'Acessar meus pedidos'}</a>${retry}<a class="button outline full" href="#/catalogo" style="justify-content:center">Continuar comprando</a><a class="text-link" href="#/info/contato">Preciso de ajuda</a></div></div></section>`;
 }
 async function checkoutReturn(){
  const raw=activeFilters.get('ref'),reference=typeof raw==='string'&&/^[a-f0-9]{64}$/.test(raw)&&!previewQuery()?raw:'';
  const request=++receiptRequest,at=location.href;
  const current=()=>request===receiptRequest&&location.href===at;
  const render=(state,result)=>{if(!current())return;main.innerHTML=receiptMarkup(state,reference,result);refreshFriendlyLinks(main);document.title=(main.querySelector('h1')?.textContent||'Retorno do checkout')+' | '+cfg.brand.name;};
  if(!reference){render('unverified');return;}
  render('loading');
  try{const result=await api('/api/shop/checkout/receipt?ref='+encodeURIComponent(reference));render(result?.state==='found'?'found':'unverified',result);}catch{render('error');}
 }
 function open(title,html){if(!drawer.open)previousFocus=document.activeElement;document.querySelector('#drawer-title').textContent=title;body.innerHTML=html;refreshFriendlyLinks(body);if(!drawer.open)drawer.showModal();}
 function close(){if(drawer.open){drawer.close();previousFocus?.focus();}}
 function notify(message){const status=document.querySelector('#status');status.textContent=message;status.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>status.classList.remove('show'),5000);}
 function renderCart(c){cart=c.items;document.querySelector('#cart-count').textContent=cart.reduce((s,i)=>s+i.quantity,0);open('Sua sacola',`${cart.length?cart.map(i=>`<article class="cart-item">${i.thumbnail?`<img src="${esc(safeURL(i.thumbnail,true))}" alt="${esc(i.title)}">`:''}<div><h3>${esc(i.title)}</h3><p>${esc(i.description||'')}</p><p>${money(i.unit_price,c.currency||'BRL',c.decimalDigits)}</p><div class="cart-controls"><button data-line="${esc(i.id)}" data-quantity="${i.quantity-1}" ${c.locked||i.quantity<=1?'disabled':''} aria-label="Diminuir quantidade">−</button><span>${i.quantity}</span><button data-line="${esc(i.id)}" data-quantity="${i.quantity+1}" ${c.locked?'disabled':''} aria-label="Aumentar quantidade">+</button><button class="remove" data-remove="${esc(i.id)}" ${c.locked?'disabled':''}>Remover</button></div></div></article>`).join('')+`<div class="cart-total"><span>Subtotal</span><strong>${money(c.subtotal,c.currency||'BRL',c.decimalDigits)}</strong></div><p class="fine">Frete calculado na próxima etapa.</p><button class="button full" data-action="checkout" ${c.locked?'disabled':''}>${c.locked?'Checkout em processamento':'Finalizar compra'} <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></button>${c.locked?'<p>Uma nova sacola não cancela um pedido ou pagamento já iniciado.</p><button data-action="reset-cart">Iniciar nova sacola</button>':''}`:'<div class="empty"><h3>Sua sacola está esperando.</h3><p>Explore o catálogo e encontre seu próximo essencial.</p></div>'}<button class="button outline full" data-action="close">Continuar explorando <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></button>`);}
 async function cartView(){open('Sua sacola','<p role="status">Consultando sacola…</p>');try{renderCart(await api('/api/shop/cart'));}catch(e){body.innerHTML=`<p role="alert">${esc(e.message)}</p><button class="button" data-action="cart">Tentar novamente</button>`;}}
 async function mutate(fn){if(busy)return;busy=true;document.body.classList.add('is-busy');try{await fn();}catch(e){notify(e.message);}finally{busy=false;document.body.classList.remove('is-busy');}}
 document.addEventListener('click',async event=>{const el=event.target.closest('button');if(!el)return;const a=el.dataset.action;
  if(a==='close')close();if(a==='menu')open('Explore a loja',`<nav class="drawer-menu mobile-navigation" aria-label="Menu mobile">${navigationMarkup(true)}</nav>`);
  if(a==='cart')await cartView();if(a==='reset-cart')await mutate(async()=>renderCart(await api('/api/shop/cart/reset','POST',{})));if(a==='account'){if(location.hash==='#/conta')await route();else location.hash='/conta';}
  if(a==='search'){open('O que você procura?','<form id="search-form" class="drawer-search"><input type="search" name="q" placeholder="Busque produtos…" aria-label="Buscar produtos"><button class="button">Buscar</button></form>');body.querySelector('input').focus();}
  if(a==='filters')open('Filtros',`<div class="filters">${filterFields()}<button class="button full" data-action="apply-filters">Ver resultados</button></div>`);if(a==='apply-filters'){location.hash='/catalogo?'+activeFilters.toString();catalog();close();}
  if(a==='retry')await mutate(async()=>{await loadCatalog();await route();});
  if(el.dataset.image)main.querySelector('.gallery-main img').src=el.dataset.image;
  if(a==='zoom'){const img=main.querySelector('.gallery-main img');open(currentProduct.title,`<img class="zoom-image" src="${esc(img.src)}" alt="${esc(currentProduct.title)}">`);}
  if(el.dataset.line)await mutate(async()=>renderCart(await api('/api/shop/cart/items','PATCH',{lineId:el.dataset.line,quantity:Number(el.dataset.quantity)})));
  if(el.dataset.remove)await mutate(async()=>renderCart(await api('/api/shop/cart/items','DELETE',{lineId:el.dataset.remove})));
  if(a==='receipt-refresh'&&location.hash.split('?')[0]==='#/checkout/retorno')await checkoutReturn();
  if(a==='checkout')await mutate(beginCheckout);
  if(a==='checkout-guest')await mutate(continueGuestCheckout);
  if(a==='checkout-login'||a==='checkout-signup')checkoutAccount(a==='checkout-signup');
 });
 document.addEventListener('change',event=>{const el=event.target;if(el.name==='variant')chooseVariant(el.value);if(!el.closest('.filters')&&el.name!=='ordem')return;const value=el.type==='checkbox'?(el.checked?'1':''):el.value;if(value)activeFilters.set(el.name,value);else activeFilters.delete(el.name);if(!drawer.open)location.hash='/catalogo?'+activeFilters.toString();});
 document.addEventListener('submit',event=>{event.preventDefault();const f=event.target,d=new FormData(f);if(f.id==='search-form'){close();location.hash='/catalogo?q='+encodeURIComponent(d.get('q').trim());}if(f.id==='buy-form')mutate(async()=>{const values=[...d].filter(([k])=>k.startsWith('custom:')).map(([k,value])=>({custom_field_id:k.slice(7),value}));renderCart(await api('/api/shop/cart/items','POST',{variant_id:d.get('variant'),quantity:Number(d.get('quantity')),custom_field_values:values}));notify('Produto adicionado à sacola.');});});
 drawer.addEventListener('click',e=>{if(e.target===drawer){const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});drawer.addEventListener('close',()=>previousFocus?.focus());document.addEventListener('click',e=>{if(e.target.closest('#drawer a'))close();if(e.target.closest('.skip')){e.preventDefault();main.focus();main.scrollIntoView();}});
 // Mega Menu: configuração publicada pelo CMS, compartilhada entre desktop e mobile.
 function navigationItems(){
  if(Array.isArray(cfg.navigation))return cfg.navigation.filter(m=>m&&m.active===true&&String(m.label||'').trim());
  return [{label:'Novidades',href:'#/catalogo'},...collections.slice(0,3).map(c=>({label:c.title,href:'#/catalogo?categoria='+encodeURIComponent(c.title)})),{label:'Sale',href:'#/catalogo?ofertas=1'},{label:'Sobre nós',href:'#/info/sobre'},{label:'Contato',href:'#/info/contato'}];
 }
 function navigationChildren(m){return m.type==='mega'&&Array.isArray(m.children)?m.children.filter(c=>c&&c.active===true&&String(c.label||'').trim()&&safeURL(c.href)):[];}
 function navigationMarkup(mobile=false){
  return navigationItems().map((m,i)=>{
   const href=friendlyHref(m), children=navigationChildren(m),label=esc(m.label),image=safeURL(m.image,true);
   if(!children.length)return href?`<a class="nav-direct" href="${esc(href)}">${label}</a>`:'';
   const id=(mobile?'mobile':'desktop')+'-mega-'+i;
   const links=children.map(c=>`<a href="${esc(friendlyHref(c))}">${esc(c.label)}</a>`).join('');
   const all=href?`<a class="mega-all" href="${esc(href)}">${esc(m.cta||'Ver tudo')} <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-0.12em;flex-shrink:0"><path d="M7 17 17 7M9 7h8v8"/></svg></a>`:'';
   if(mobile)return `<details class="mobile-mega"><summary>${label}<span aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" focusable="false" style="display:block"><path d="m5 9 7 7 7-7"/></svg></span></summary><div class="mobile-mega-links">${links}${all}</div></details>`;
   const promo=image?`<div class="mega-promo">${href?`<a href="${esc(href)}">`:''}<img src="${esc(image)}" alt="${esc(m.alt||m.label)}" loading="lazy">${href?'</a>':''}</div>`:'';
   return `<div class="mega-item"><button type="button" class="mega-toggle" aria-expanded="false" aria-controls="${id}">${label}<span aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" focusable="false" style="display:block"><path d="m5 9 7 7 7-7"/></svg></span></button><div class="mega-panel" id="${id}" hidden><div class="mega-panel-inner"><div class="mega-intro"><span class="eyebrow">${esc(m.eyebrow||m.label)}</span><h2>${label}</h2>${m.description?`<p>${esc(m.description)}</p>`:''}${all}</div><div class="mega-links">${links}</div>${promo}</div></div></div>`;
  }).join('');
 }
 function closeMega(except=null){document.querySelectorAll('.mega-item').forEach(item=>{if(item===except)return;item.querySelector('.mega-toggle')?.setAttribute('aria-expanded','false');const panel=item.querySelector('.mega-panel');if(panel)panel.hidden=true;});}
 function showMega(item){closeMega(item);item.querySelector('.mega-toggle').setAttribute('aria-expanded','true');item.querySelector('.mega-panel').hidden=false;}
 function setupNavigation(){
  const nav=document.querySelector('.desktop-nav');nav.innerHTML=navigationMarkup();nav.setAttribute('aria-label','Menu principal');
  nav.querySelectorAll('.mega-item').forEach(item=>{
   const toggle=item.querySelector('.mega-toggle');
   item.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse')showMega(item);});
   item.addEventListener('pointerleave',ev=>{if(ev.pointerType==='mouse'&&!item.contains(document.activeElement))closeMega();});
   toggle.addEventListener('click',ev=>{if(toggle.getAttribute('aria-expanded')==='true'){if(ev.detail===0||!window.matchMedia('(hover:hover)').matches)closeMega();}else showMega(item);});
   item.addEventListener('focusout',ev=>{if(!item.contains(ev.relatedTarget)&&!item.matches(':hover'))closeMega();});
  });
 }
 document.addEventListener('click',ev=>{if(!ev.target.closest('.mega-item')||ev.target.closest('.mega-panel a'))closeMega();});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){const toggle=document.querySelector('.mega-toggle[aria-expanded="true"]');if(toggle){closeMega();toggle.focus();}}});
 function applyLogo(){document.querySelectorAll('.logo img,.campaign-logo').forEach(img=>{img.src=safeURL(cfg.brand.logo,true);img.alt=cfg.brand.name;img.style.filter=cfg.brand.invertLogo?'brightness(0) invert(1)':'none';});}
 function shell(){document.querySelectorAll('[data-setting]').forEach(el=>el.textContent=cfg[el.dataset.setting]||'');applyLogo();document.querySelector('.topbar span:last-child').textContent=cfg.brand.name+' / STREETWEAR';window.MaquinistaWhats.render(cfg);window.MaquinistaFooter.render({cfg,collections,products,esc,safeURL,api,notify});applyLogo();if(cfg.brand.favicon){const link=document.createElement('link');link.rel='icon';link.href=safeURL(cfg.brand.favicon,true);document.head.append(link);}setupNavigation();refreshFriendlyLinks(document.querySelector('.header')||document);refreshFriendlyLinks(document.querySelector('footer'));}
 async function boot(){try{const preview=new URLSearchParams(location.search).has('preview');const data=await api('/api/content'+(preview?'?preview=1':''));cfg=data.content;cfg.localCheckout=data.localCheckout===true;cfg.pix=data.pix===true;if(preview){const notice=document.querySelector('.demo-notice');notice.hidden=false;notice.textContent='PRÉ-VISUALIZAÇÃO DO RASCUNHO • alterações ainda não publicadas';}main.innerHTML='<section class="section" role="status">Carregando catálogo…</section>';const session=await api('/api/shop/session');shopCSRF=session.csrf;await loadCatalog();shell();window.addEventListener('hashchange',onLocationChange);window.addEventListener('popstate',onLocationChange);await route();if(location.hash.split('?')[0]!=='#/checkout/retorno')api('/api/shop/cart').then(c=>document.querySelector('#cart-count').textContent=(c.items||[]).reduce((s,i)=>s+i.quantity,0)).catch(()=>{});}catch(e){main.innerHTML=`<section class="section"><h1>Não foi possível carregar a loja</h1><p>${esc(e.message)}</p><a class="button" href="/">Tentar novamente</a></section>`;}}
 boot();

})();