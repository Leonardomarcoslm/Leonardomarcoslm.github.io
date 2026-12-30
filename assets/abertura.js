// Abertura em vídeo: só na página inicial, uma vez por dia, com botão Pular.
// Para rever durante os testes, abra a loja com ?abertura=1 no endereço.
(function () {
  const ESPERA = 2500;      // ms até desistir do vídeo e usar só a logo
  const SEM_VIDEO = 1200;   // duração da barra quando o vídeo não abre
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
  let fechada = false, semVideo = 0;

  function fechar() {
    if (fechada) return;
    fechada = true;
    try { localStorage.setItem(CHAVE, hoje); } catch {}
    video.pause();
    el.classList.add('fim');
    document.documentElement.classList.remove('com-abertura');
    setTimeout(() => el.remove(), 700);
  }
  function usarLogo() { if (!fechada && !semVideo && !video.classList.contains('on')) { video.pause(); semVideo = performance.now(); } }
  function andar(agora) {
    if (fechada) return;
    const p = Math.min(1, Math.max(0, semVideo ? (agora - semVideo) / SEM_VIDEO : video.duration ? video.currentTime / video.duration : 0));
    barra.style.transform = 'scaleX(' + p + ')';
    pct.textContent = Math.round(p * 100) + '%';
    if (p >= 1 || video.ended) return void setTimeout(fechar, 150);
    requestAnimationFrame(andar);
  }
  video.addEventListener('playing', () => { if (!semVideo) video.classList.add('on'); });
  video.addEventListener('error', usarLogo);
  el.querySelector('button').addEventListener('click', fechar);
  addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  video.muted = true;
  video.src = matchMedia('(max-aspect-ratio: 3/4)').matches ? '/assets/abertura-celular.mp4' : '/assets/abertura-desktop.mp4';
  video.play().catch(usarLogo);
  setTimeout(usarLogo, ESPERA);
  requestAnimationFrame(andar);
})();
