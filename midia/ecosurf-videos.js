const galeria = document.getElementById('ecosurf-videos');
const player = galeria.querySelector('iframe');
const externo = galeria.querySelector('[data-video-externo]');
const titulo = galeria.querySelector('[data-video-titulo]');
const botoes = [...galeria.querySelectorAll('[data-video-id]')];

for (const botao of botoes) {
  botao.addEventListener('click', () => {
    const id = botao.dataset.videoId;
    const nome = botao.getAttribute('aria-label');
    for (const item of botoes) {
      item.setAttribute('aria-pressed', String(item === botao));
    }
    titulo.textContent = nome;
    player.title = nome;
    player.src = 'https://www.youtube-nocookie.com/embed/' + id;
    player.hidden = false;
    externo.href = 'https://www.youtube.com/watch?v=' + id;
    externo.hidden = false;
    titulo.focus({ preventScroll: true });
    titulo.scrollIntoView({ block: 'start' });
  });
}
