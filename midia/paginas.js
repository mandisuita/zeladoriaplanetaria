const areas = new Map([
  ['historia', 'Nossa história'], ['fundamentos', 'Fundamentos'], ['ciclo', 'O Ciclo'],
  ['niveis', 'Níveis de ensino'], ['anos', 'Atividades por ano'], ['territorios', 'Territórios'],
  ['atividades', 'Banco de atividades'], ['ferramentas', 'Ferramentas'], ['lab', 'Laboratório'],
  ['ecosurf', 'ECOSURF'], ['avaliar', 'Avaliar o guia'], ['experiencias', 'Missões e simulações'],
  ['referencias', 'Referências'], ['escolas-azuis', 'Escolas Azuis'],
  ['imbituba', 'Imbituba'], ['mapa-mares-em-acao', 'Marés em Ação'],
  ['monitoramento-territorial', 'Monitoramento Territorial'], ['cultura-oceanica', 'Cultura Oceânica']
]);
const atalhos = {
  ferramentas: [['ef-c', 'Contador de campo'], ['ef-a', 'Análise da turma'], ['ef-f', 'Fichas e materiais'], ['ef-o', 'Avaliar atividade']],
  lab: [['lb-rede', 'Plataformas de Ciência Cidadã'], ['escolas-azuis', 'Escolas Azuis'], ['missao', 'Missão'], ['simulador-chuva', 'Simulador de chuva'], ['ef-c', 'Contador de campo']],
  ecosurf: [['ecosurf-videos', 'Vídeos'], ['eco-painel', 'Observatório'], ['eco-geral', 'Base geral'], ['eco-mapa', 'Mapa de monitoramento'], ['eco-contador', 'Contador de resíduos'], ['eco-educativo', 'Laboratório educativo']],
  experiencias: [['missao', 'Missão Imbituba'], ['simulador-chuva', 'Simulador de chuva'], ['mapa-mares-em-acao', 'Marés em Ação'], ['monitoramento-territorial', 'Monitoramento Territorial']],
  territorios: [['atlas-biomas', 'Atlas dos biomas'], ['atlas-guia', 'Fauna e flora'], ['cadernos-explorar', 'Cadernos de investigação'], ['guia-imbituba', 'Guia de Imbituba']]
};
const areaAtual = new URLSearchParams(location.search).get('pagina');
const destino = location.hash.slice(1);
const main = document.getElementById('topo');

function areaDe(id) {
  if (areas.has(id)) return id;
  if (/^(ano|atividade)-/.test(id)) return 'atividades';
  if (/^(especie|territorio)-/.test(id)) return 'territorios';
  if (id === 'missao-ibiraquera') return 'experiencias';
  for (let el = document.getElementById(id); el; el = el.parentElement) {
    if (areas.has(el.id)) return el.id;
  }
}

function urlDaPagina(area, id = area) {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('pagina', area);
  if (id !== area) url.hash = id;
  return url.href;
}

function configurarLink(link, area, id) {
  link.href = urlDaPagina(area, id);
  link.target = '_blank';
  link.rel = 'noopener';
}

function atualizarLink(link) {
  const id = link.getAttribute('href')?.slice(1);
  if (!id || link.matches('.skip') || (id === 'atlas-guia' && areaAtual === 'territorios')) return;
  if (id === 'topo' || id === 'explorar') {
    const url = new URL(location.href);
    url.search = '';
    url.hash = id === 'explorar' ? 'explorar' : '';
    link.href = url.href;
    return;
  }
  const area = areaDe(id);
  if (area) configurarLink(link, area, id);
}

function criarMenu(titulo, itens) {
  const nav = document.createElement('nav');
  nav.className = 'pagina-atalhos';
  nav.setAttribute('aria-label', titulo);
  for (const [id, nome] of itens) {
    const area = areaDe(id);
    if (!area) continue;
    const link = document.createElement('a');
    link.textContent = nome;
    configurarLink(link, area, id);
    nav.append(link);
  }
  return nav;
}

document.querySelectorAll('a[href^="#"]').forEach(atualizarLink);
for (const [area, itens] of Object.entries(atalhos)) {
  const secao = document.getElementById(area);
  const cabecalho = secao?.querySelector('.sh');
  if (cabecalho) cabecalho.after(criarMenu('Acessos de ' + areas.get(area), itens));
}

if (areas.has(areaAtual)) {
  const secao = document.getElementById(areaAtual);
  main.prepend(secao);
  main.classList.add('pagina-interna');
  secao.classList.remove('portal-collapsed');
  secao.classList.add('pagina-conteudo');
  const nav = criarMenu('Espaços do Maretório', [
    ['anos', 'Por ano'], ['territorios', 'Territórios'], ['ferramentas', 'Ferramentas'],
    ['lab', 'Laboratório'], ['ecosurf', 'ECOSURF'], ['experiencias', 'Missões e simulações'],
    ['mapa-mares-em-acao', 'Marés em Ação'], ['monitoramento-territorial', 'Monitoramento Territorial'], ['cultura-oceanica', 'Cultura Oceânica']
  ]);
  const inicio = document.createElement('a');
  const urlInicial = new URL(location.href);
  urlInicial.search = '';
  urlInicial.hash = '';
  inicio.href = urlInicial.href;
  inicio.textContent = 'Início';
  nav.prepend(inicio);
  nav.classList.add('pagina-navegacao');
  main.prepend(nav);
  document.title = areas.get(areaAtual) + ' | Maretório Digital';
  const aba = areaAtual === 'ferramentas' ? /^ef-([cafo])$/.exec(destino) : /^eco-(painel|geral|mapa|contador|educativo)$/.exec(destino);
  if (aba) {
    const seletor = areaAtual === 'ferramentas' ? 'data-ef' : 'data-eco-tab';
    document.querySelector('[' + seletor + '="' + aba[1] + '"]')?.click();
  }
  const alvo = /^territorio-[a-z]+$/.test(destino) ? 'atlas-guia' : destino;
  if (alvo) requestAnimationFrame(() => document.getElementById(alvo)?.scrollIntoView());
}

const observer = new MutationObserver(mudancas => {
  for (const mudanca of mudancas) {
    for (const no of mudanca.addedNodes) {
      if (no.nodeType !== 1) continue;
      if (no.matches('a[href^="#"]')) atualizarLink(no);
      no.querySelectorAll('a[href^="#"]').forEach(atualizarLink);
    }
  }
});
observer.observe(main, { childList: true, subtree: true });
document.addEventListener('click', evento => {
  if (evento.defaultPrevented || !evento.isTrusted) return;
  const link = evento.target.closest?.('a[href^="#"]');
  if (link) atualizarLink(link);
  const botao = evento.target.closest?.('[data-y], #eco-abrir-contador');
  if (!botao || botao.disabled) return;
  evento.preventDefault();
  evento.stopPropagation();
  if (botao.dataset.y) window.open(urlDaPagina('atividades', 'ano-' + botao.dataset.y), '_blank', 'noopener');
  else window.open(urlDaPagina('ferramentas', 'ef-c'), '_blank', 'noopener');
}, true);
