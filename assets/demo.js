// Vitrine de demonstração: responde no navegador o que na loja real vem do servidor.
(()=>{'use strict';
 const real=window.fetch.bind(window),AVISO='Esta é uma demonstração da loja: a compra ainda não funciona por aqui.';
 const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 const ler=async nome=>{const r=await real('/demo/'+nome+'.json',{cache:'no-cache'});if(!r.ok)throw Error();return r.json();};
 const guardada=()=>{try{const v=JSON.parse(sessionStorage.getItem('demo-sacola'));return Array.isArray(v)?v:[];}catch{return memoria;}};let memoria=[];
 const salvar=v=>{memoria=v;try{sessionStorage.setItem('demo-sacola',JSON.stringify(v));}catch{/* só nesta página */}};
 const sacola=()=>{const items=guardada(),total=items.reduce((s,i)=>s+i.unit_price*i.quantity,0);return {items,subtotal:total,total,currency:'BRL',decimalDigits:2};};
 let produtos;
 async function responder(p,metodo,dados){
  if(p==='/api/content')return json(200,await ler('content'));
  if(p==='/api/shop/catalog')return json(200,await ler('catalog'));
  if(p==='/api/shop/session')return json(200,{csrf:'demo',configured:true});
  if(p.startsWith('/api/shop/products/')){produtos??=await ler('products');const product=produtos[decodeURIComponent(p.slice(19))];return product?json(200,{product}):json(404,{error:'Produto não encontrado.'});}
  if(p.startsWith('/api/shop/sku/')){const r=(await ler('skus'))[decodeURIComponent(p.slice(14)).toUpperCase()];return r?json(200,r):json(404,{error:'Produto não encontrado.'});}
  if(p==='/api/customer/status')return json(200,{configured:true,local:true,mode:'required'});
  if(p==='/api/customer/me')return json(401,{error:'Entre na sua conta.'});
  if(p.startsWith('/api/customer/'))return json(503,{error:'Esta é uma demonstração: o cadastro só funciona na loja completa. Nada do que você digitou foi salvo.'});
  if(p==='/api/shop/checkout-summary')return json(200,{...sacola(),account:null,login_required:true,quote:{options:[]}});
  if(p==='/api/shop/cart')return json(200,sacola());
  if(p==='/api/shop/cart/reset'){salvar([]);return json(200,sacola());}
  if(p==='/api/shop/cart/items'){
   const itens=guardada();
   if(metodo==='POST'){
    produtos??=await ler('products');let produto=Object.values(produtos).find(x=>x.variants.some(v=>v.id===dados.variant_id)),v=produto?.variants.find(x=>x.id===dados.variant_id);
    if(!v)for(const k of Object.values(produtos))for(const x of k.kit?.pieces||[])if(x.sold_alone&&!v){v=x.variants.find(o=>o.id===dados.variant_id);if(v){produto={title:x.title,thumbnail:x.thumbnail};v={...v,prices:[{amount:v.price}]};}}
    if(!v)return json(404,{error:'Produto não encontrado.'});
    const opcoes=(produto.kit?.pieces||[]).map((x,i)=>[x,x.variants.find(o=>o.id===dados.parts?.[i])]);if(opcoes.some(([,o])=>!o))return json(400,{error:'Escolha o tamanho de cada peça do kit.'});
    const chave=[v.id,...opcoes.map(([,o])=>o.id)].join('_'),ja=itens.find(i=>i.id===chave),preco=v.prices?.[0];
    if(ja)ja.quantity=Math.min(10,ja.quantity+dados.quantity);else itens.push({id:chave,title:produto.title,description:opcoes.length?opcoes.map(([x,o])=>o.title?`${x.title}: ${o.title}`:x.title).join(' · '):v.title||'',thumbnail:produto.thumbnail||produto.images?.[0]?.url||'',unit_price:preco?.sale_amount??preco?.amount??0,quantity:dados.quantity});
   }else{const i=itens.findIndex(x=>x.id===dados.lineId);if(i<0)return json(404,{error:'Item não encontrado.'});if(metodo==='DELETE')itens.splice(i,1);else itens[i].quantity=Math.max(1,Math.min(10,dados.quantity));}
   salvar(itens);return json(200,sacola());
  }
  if(p.startsWith('/api/shop/shipping-quote')||p.startsWith('/api/shop/cep'))return json(503,{error:'O frete é calculado na loja completa. Esta é uma demonstração.'});
  return json(503,{error:AVISO});
 }
 window.fetch=async(alvo,op={})=>{
  const u=new URL(typeof alvo==='string'?alvo:alvo.url||String(alvo),location.origin);
  if(u.origin!==location.origin||!u.pathname.startsWith('/api/'))return real(alvo,op);
  let dados={};try{dados=JSON.parse(op.body||'{}');}catch{/* sem corpo */}
  try{return await responder(u.pathname,(op.method||'GET').toUpperCase(),dados);}catch{return json(500,{error:'Não foi possível carregar a demonstração.'});}
 };
 document.addEventListener('DOMContentLoaded',()=>{const n=document.querySelector('.demo-notice');n.hidden=false;n.textContent='DEMONSTRAÇÃO • preços ilustrativos, compras desativadas';});
})();
