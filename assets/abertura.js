// Abertura em vídeo: só na página inicial, uma vez por dia, com botão Pular.
// Para rever durante os testes, abra a loja com ?abertura=1 no endereço.
(function () {
  const ESPERA = 2500;      // ms até desistir do vídeo e usar só a logo
  const SEM_VIDEO = 1200;   // duração da barra quando só há a logo
  const COM_FOTOS = 3400;   // duração da reserva animada, com três fotos do vídeo
  const CHAVE = 'abertura-vista', hoje = new Date().toDateString();
  const forcar = new URLSearchParams(location.search).has('abertura');
  const inicio = location.pathname === '/' && ['', '#', '#/'].includes(location.hash);
  let vista = false;
  try { vista = localStorage.getItem(CHAVE) === hoje; } catch {}
  if (window.top !== window || !inicio) return;
  if (!forcar && (vista || matchMedia('(prefers-reduced-motion: reduce)').matches)) return;

  const el = document.createElement('div');
  el.id = 'abertura';
  el.innerHTML = '<video muted playsinline preload="auto"></video><img src="/assets/logo-abertura.png" alt="Loja do Maquinista">' +
    '<button type="button">Pular</button><div class="barra"><p><span>Carregando a loja</span><span>0%</span></p><div class="trilho"><div></div></div></div>';
  document.body.prepend(el);
  document.documentElement.classList.add('com-abertura');
  const video = el.querySelector('video'), barra = el.querySelector('.trilho div'), pct = el.querySelector('p span+span');
  let fechada = false, semVideo = 0, duracao = SEM_VIDEO;
  const lado = matchMedia('(max-aspect-ratio: 3/4)').matches ? 'celular' : 'desktop';
  // Reserva sem vídeo: o iPhone em Modo Pouca Energia não deixa vídeo começar sozinho.
  const fotos = document.createElement('div');
  fotos.className = 'fotos';
  const prontas = Promise.all([1, 2, 3].map(n => { const i = new Image(); i.alt = ''; i.src = '/assets/abertura-' + lado + '-' + n + '.jpg'; fotos.append(i); return i.decode(); }));

  function fechar() {
    if (fechada) return;
    fechada = true;
    try { localStorage.setItem(CHAVE, hoje); } catch {}
    video.pause();
    el.classList.add('fim');
    document.documentElement.classList.remove('com-abertura');
    setTimeout(() => el.remove(), 700);
  }
  let trocando = false;
  function usarLogo() {
    if (fechada || trocando || video.classList.contains('on')) return;
    trocando = true;
    video.pause();
    const comecar = () => { if (!fechada && !semVideo) semVideo = performance.now(); };
    prontas.then(() => { if (fechada || semVideo) return; duracao = COM_FOTOS; el.insertBefore(fotos, el.querySelector('button')); el.classList.add('com-fotos'); comecar(); }).catch(comecar);
    setTimeout(comecar, ESPERA);
  }
  function andar(agora) {
    if (fechada) return;
    const p = Math.min(1, Math.max(0, semVideo ? (agora - semVideo) / duracao : video.duration ? video.currentTime / video.duration : 0));
    barra.style.transform = 'scaleX(' + p + ')';
    pct.textContent = Math.round(p * 100) + '%';
    if (p >= 1 || video.ended) return void setTimeout(fechar, 150);
    requestAnimationFrame(andar);
  }
  video.addEventListener('playing', () => { if (!semVideo && !trocando) video.classList.add('on'); });
  video.addEventListener('error', usarLogo);
  el.querySelector('button').addEventListener('click', fechar);
  addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  video.muted = true;
  video.src = '/assets/abertura-' + lado + '.mp4';
  video.play().catch(usarLogo);
  setTimeout(usarLogo, ESPERA);
  requestAnimationFrame(andar);
})();
