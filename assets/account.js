// Conta do cliente: cadastro, entrada, pedidos e dados. Também aparece dentro do checkout.
(()=>{'use strict';
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const draw=d=>`<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
 const money=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v/100),day=v=>new Date(v).toLocaleDateString('pt-BR');
 const steps={awaiting_payment:'Aguardando pagamento',paid:'Pagamento confirmado',shipped:'Enviado',ready:'Pronto para retirada',delivered:'Entregue',canceled:'Cancelado'};
 let turn=0;
 async function api(path,method='GET',data){
  let csrf='';if(method!=='GET'){const s=await fetch('/api/shop/session',{credentials:'same-origin'});csrf=(await s.json()).csrf||'';}
  let r,d;try{r=await fetch('/api/customer/'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},...(data?{body:JSON.stringify(data)}:{})});d=await r.json();}catch{throw Error('Sem conexão com a loja. Tente de novo.');}
  if(!r.ok)throw Object.assign(Error(d.error||'Não foi possível continuar.'),{status:r.status,code:d.code});return d;
 }
 const field=(name,label,attrs,hint='')=>`<label class="ac-field"><span>${label}</span><input name="${name}" ${attrs}>${hint?`<small>${hint}</small>`:''}</label>`;
 const secret=(name,label,auto,hint='')=>`<div class="ac-field"><label for="ac-${name}">${label}</label><div class="ac-secret"><input id="ac-${name}" name="${name}" type="password" autocomplete="${auto}" ${auto==='new-password'?'minlength="8"':''} maxlength="200" required><button type="button" data-ac-eye aria-label="Mostrar senha">Mostrar</button></div>${hint?`<small>${hint}</small>`:''}</div>`;
 const mail='type="email" autocomplete="email" maxlength="254" required',phone='type="tel" autocomplete="tel-national" inputmode="tel" maxlength="20" placeholder="(31) 90000-0000" required';
 const form=(kind,inner,button)=>`<form class="ac-form" data-ac="${kind}"><p class="ac-msg" role="alert"></p>${inner}<button class="button" type="submit">${button}</button></form>`;
 const bodies={
  signup:()=>form('signup',field('name','Nome e sobrenome','autocomplete="name" maxlength="120" required')+field('email','E-mail',mail)+field('phone','Telefone com DDD',phone)+secret('password','Crie uma senha','new-password','Pelo menos 8 caracteres.')+'<p class="ac-legal">Usamos seus dados para cuidar da conta e dos pedidos. <a href="#/info/privacidade">Privacidade</a></p>','Criar conta'),
  login:()=>form('login',field('email','E-mail',mail)+secret('password','Senha','current-password'),'Entrar')+'<button type="button" class="ac-link" data-ac-show="recover">Esqueci minha senha</button>',
  recover:()=>form('recover','<p>Digite seu e-mail. Vamos enviar um link para você criar uma nova senha.</p>'+field('email','E-mail',mail),'Enviar link')+'<button type="button" class="ac-link" data-ac-show="login">Voltar para entrar</button>'
 };
 // Quadro de entrada. "done" roda depois que a pessoa entra ou cria a conta.
 function panel(box,done,start='signup'){
  box.classList.add('ac-panel');let typed='';
  const show=kind=>{
   box.innerHTML=`${kind==='recover'?'<h2>Nova senha</h2>':`<div class="ac-tabs" role="group" aria-label="Conta"><button type="button" data-ac-show="signup" aria-pressed="${kind==='signup'}">Criar conta</button><button type="button" data-ac-show="login" aria-pressed="${kind==='login'}">Já tenho conta</button></div>`}${bodies[kind]()}`;
   const mailbox=box.querySelector('[name=email]');mailbox.value=typed;
  };
  box.onclick=ev=>{const b=ev.target.closest('[data-ac-show]');if(!b)return;typed=box.querySelector('[name=email]')?.value||'';show(b.dataset.acShow);box.querySelector('input').focus();};
  box.onsubmit=ev=>{
   ev.preventDefault();ev.stopPropagation();const f=ev.target,kind=f.dataset.ac;
   run(f,async()=>{const d=Object.fromEntries(new FormData(f)),r=await api(kind,'POST',d);if(kind==='recover'){f.querySelector('.ac-msg').className='ac-msg ok';f.querySelector('.ac-msg').textContent=r.message;return;}await done(r.user);},err=>{if(err.code==='email_exists'){typed=f.email.value;show('login');say(box.querySelector('form'),'Você já tem conta com este e-mail. Digite a senha para entrar.');box.querySelector('[name=password]').focus();return true;}});
  };
  show(start);
 }
 function say(f,text,ok=false){const m=f.querySelector('.ac-msg');m.className='ac-msg'+(ok?' ok':'');m.textContent=text;}
 async function run(f,fn,onError){const b=f.querySelector('[type=submit]');if(b.disabled)return;b.disabled=true;say(f,'');try{await fn();}catch(err){if(!onError?.(err)){say(f,err.message);f.querySelector('.ac-msg').scrollIntoView({block:'nearest'});}}finally{b.disabled=false;}}
 document.addEventListener('click',ev=>{const b=ev.target.closest?.('[data-ac-eye]');if(!b)return;const i=b.previousElementSibling,on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'Ocultar':'Mostrar';b.setAttribute('aria-label',on?'Ocultar senha':'Mostrar senha');});
 const links=()=>`<div class="conta-blocos"><a href="#/favoritos">${draw('M12 20s-8-4.700-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.300 12 20 12 20z')}<strong>Favoritos</strong><span>As peças que você curtiu</span></a><button type="button" data-action="cart">${draw('M5 8h14l1 13H4L5 8zM8 8V7a4 4 0 0 1 8 0v1')}<strong>Sacola</strong><span>Veja o que você já separou</span></button><a href="#/info/contato">${draw('M21 11.500a8.500 8.500 0 0 1-12.500 7.500L3 21l2-5.500A8.500 8.500 0 1 1 21 11.500z')}<strong>Falar com a loja</strong><span>Dúvida de pedido, tamanho ou troca</span></a></div>`;
 const page=(title,inner)=>`<section class="section customer-area ac"><a class="text-link" href="#/catalogo">← Continuar comprando</a><h1>${title}</h1>${inner}</section>`;
 async function mount(main,path,query){
  const mine=++turn,part=path.split('/')[2]||'',still=()=>mine===turn&&main.querySelector('.ac,[data-ac-wait]');
  if(part==='nova-senha'){
   const code=query.get('codigo')||'';history.replaceState(null,'',location.pathname+location.search+'#/conta/nova-senha');
   main.innerHTML=page('Nova senha',`<div class="ac-panel">${form('reset',secret('password','Crie uma nova senha','new-password','Pelo menos 8 caracteres.'),'Salvar nova senha')}</div>`);
   const f=main.querySelector('form');f.onsubmit=ev=>{ev.preventDefault();ev.stopPropagation();run(f,async()=>{await api('reset','POST',{code,password:f.password.value});main.innerHTML=page('Senha trocada','<p>Agora entre com a senha nova.</p><div id="ac-box"></div>');panel(main.querySelector('#ac-box'),()=>mount(main,'/conta',query),'login');});};return;
  }
  main.innerHTML='<section class="section" data-ac-wait role="status">Abrindo sua conta…</section>';
  let user,items=[];try{user=(await api('me')).user;items=(await api('orders')).items;}catch(err){
   if(!still())return;if(err.status!==401){main.innerHTML=page('Minha conta',`<p role="alert">${e(err.message)}</p><a class="button" href="#/">Voltar ao início</a>`);return;}
   main.innerHTML=page('Minha conta',`<div class="ac-two"><div><h2>Para comprar, crie sua conta</h2><p>É rápido: nome, e-mail, telefone e uma senha. Depois é só entrar para comprar e acompanhar seus pedidos.</p></div><div id="ac-box"></div></div>${links()}`);
   panel(main.querySelector('#ac-box'),()=>mount(main,'/conta',query),part==='entrar'?'login':'signup');return;
  }
  if(!still())return;
  main.innerHTML=page(`Olá, ${e(user.name.split(' ')[0])}`,`<h2>Seus pedidos</h2>${items.length?`<ul class="conta-pedidos">${items.map(o=>`<li>${o.token?`<a href="#/pedido/${e(o.token)}">`:'<div>'}<span>Pedido #${o.number} · ${money(o.total)}</span><small>${day(o.created)} · ${e(steps[o.status]||o.status)}</small>${o.token?'</a>':'</div>'}</li>`).join('')}</ul>`:'<p>Você ainda não fez nenhum pedido.</p><a class="button" href="#/catalogo">Ver produtos</a>'}${links()}
  <div class="ac-two ac-data"><div><h2>Seus dados</h2>${form('profile',field('name','Nome e sobrenome',`value="${e(user.name)}" autocomplete="name" maxlength="120" required`)+field('phone','Telefone com DDD',`value="${e(user.phone)}" ${phone}`)+`<p class="ac-legal">E-mail da conta: ${e(user.email)}</p>`,'Salvar')}</div><div><h2>Trocar a senha</h2>${form('password',secret('current','Senha atual','current-password')+secret('password','Nova senha','new-password','Pelo menos 8 caracteres.'),'Trocar senha')}</div></div>
  <div class="ac-exit"><button type="button" class="button outline" data-ac-out>Sair da conta</button><details><summary>Apagar minha conta</summary><p>Seus dados de acesso são apagados. Os pedidos já feitos continuam com a loja.</p>${form('delete',`<div class="ac-field"><label for="ac-del">Digite sua senha para confirmar</label><input id="ac-del" name="current" type="password" autocomplete="current-password" required></div>`,'Apagar conta')}</details></div>`);
  main.querySelector('[data-ac-out]').onclick=async ev=>{ev.target.disabled=true;try{await api('logout','POST',{});}catch{/* a página recarrega o estado real */}mount(main,'/conta/entrar',query);};
  main.querySelectorAll('.ac form').forEach(f=>{f.onsubmit=ev=>{ev.preventDefault();ev.stopPropagation();const kind=f.dataset.ac;run(f,async()=>{await api(kind,kind==='profile'?'PUT':'POST',Object.fromEntries(new FormData(f)));if(kind==='delete')return mount(main,'/conta',query);if(kind==='password')f.reset();say(f,kind==='password'?'Senha trocada.':'Dados salvos.',true);});};});
 }
 window.MaquinistaAccount={mount,panel};
})();
