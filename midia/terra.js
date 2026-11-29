const terra = document.getElementById('terra-capa');
const controle = document.getElementById('terra-controle');
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');

async function girar() {
  if (!terra.hasAttribute('src')) terra.src = './midia/terra-nasa.mp4';
  try { await terra.play(); } catch { /* A imagem de satélite continua disponível no pôster. */ }
}

controle.addEventListener('click', () => {
  if (terra.paused) girar();
  else terra.pause();
});
terra.addEventListener('play', () => { controle.textContent = 'Pausar rotação'; });
terra.addEventListener('pause', () => { controle.textContent = 'Girar a Terra'; });
movimentoReduzido.addEventListener('change', () => {
  if (movimentoReduzido.matches) terra.pause();
});
if (!movimentoReduzido.matches && !new URLSearchParams(location.search).has('pagina')) girar();
